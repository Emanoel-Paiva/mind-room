/* =========================================================
   Metas diárias: coisas pra fazer todo dia, com um check por dia.
   - Fica tudo num "documento" só ({ id: "__daily", goals, log }), que sincroniza
     com a sua conta junto com os projetos (mesma tabela, id especial).
   - log guarda, por dia ("2026-12-15"), os ids das metas feitas naquele dia.
     Virou o dia, tudo aparece desmarcado de novo; o histórico continua lá.
   ========================================================= */

// Com o Supabase configurado, tudo fica só na sua conta (o navegador não guarda os dados)
function cloudMode() { return typeof SUPABASE_URL === "string" && !!SUPABASE_URL && !!SUPABASE_KEY; }

const DAILY_ID = "__daily";
const DAILY_KEY = "mindroom.daily";

function emptyDaily() { return { id: DAILY_ID, goals: [], log: {}, updatedAt: 0 }; }

function migrateDaily(d) {
  d = d && typeof d === "object" ? d : emptyDaily();
  return {
    id: DAILY_ID,
    goals: (d.goals || []).filter(g => g && g.id).map(g => ({ id: g.id, title: g.title || "", createdAt: g.createdAt || Date.now() })),
    log: d.log && typeof d.log === "object" ? d.log : {},
    updatedAt: d.updatedAt || 0,
  };
}

let daily = (() => {
  if (cloudMode()) return emptyDaily();   // vem da conta ao abrir
  try { return migrateDaily(JSON.parse(localStorage.getItem(DAILY_KEY))); } catch (e) { return emptyDaily(); }
})();

const Daily = (() => {
  const ui = { adding: false, editing: null, day: dayKey() };
  const DAY = 86400000;
  const WEEK = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
  const CHECK = '<svg viewBox="0 0 24 24"><path d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4L9 16.2Z"/></svg>';

  function dayKey(d = new Date()) {
    const p = n => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }
  const daysAgo = n => { const d = new Date(); d.setHours(12, 0, 0, 0); return new Date(d - n * DAY); };
  const isDone = (g, key) => (daily.log[key] || []).includes(g.id);

  // Quantos dias seguidos (contando hoje, se já fez; senão a partir de ontem)
  function streak(g) {
    let n = 0, i = isDone(g, dayKey()) ? 0 : 1;
    while (isDone(g, dayKey(daysAgo(i)))) { n++; i++; }
    return n;
  }

  function persist() {
    daily.updatedAt = Math.max(Date.now(), (daily.updatedAt || 0) + 1);
    // Guarda só ~1 ano de histórico
    const cut = dayKey(daysAgo(400));
    Object.keys(daily.log).forEach(k => { if (k < cut || !daily.log[k].length) delete daily.log[k]; });
    if (!cloudMode()) localStorage.setItem(DAILY_KEY, JSON.stringify(daily));
    Sync.changed();
  }

  /* ---------- Desenho ---------- */
  function weekHTML(g) {
    const created = dayKey(new Date(g.createdAt));
    return `<span class="daily-week" aria-hidden="true">${[6, 5, 4, 3, 2, 1, 0].map(i => {
      const d = daysAgo(i), key = dayKey(d);
      const cls = key < created ? "pre" : isDone(g, key) ? "on" : "off";
      const what = cls === "pre" ? "meta ainda não existia" : cls === "on" ? "feito" : "não feito";
      return `<i class="${cls} ${i === 0 ? "today" : ""}" title="${WEEK[d.getDay()]} ${d.getDate()}: ${what}"></i>`;
    }).join("")}</span>`;
  }

  function goalHTML(g, today) {
    const done = isDone(g, today);
    const s = streak(g);
    if (ui.editing === g.id) {
      return `
        <li class="daily-item editing" data-goal="${g.id}">
          <span class="daily-check ${done ? "on" : ""}">${CHECK}</span>
          <input class="daily-input" id="dailyEdit" value="${esc(g.title)}" maxlength="160" autocomplete="off">
          <button class="btn-primary sm" data-gsave="${g.id}">Salvar</button>
        </li>`;
    }
    return `
      <li class="daily-item ${done ? "done" : ""}" data-goal="${g.id}" data-gcheck="${g.id}" title="${done ? "Desmarcar" : "Marcar como feito hoje"}">
        <button type="button" class="daily-check ${done ? "on" : ""}" role="checkbox" aria-checked="${done}" aria-label="${esc(g.title)}">${CHECK}</button>
        <span class="daily-title">${esc(g.title)}</span>
        ${s >= 2 ? `<span class="daily-streak" title="${s} dias seguidos">🔥 ${s}</span>` : ""}
        ${weekHTML(g)}
        <span class="daily-tools">
          <button type="button" class="icon-btn" data-gedit="${g.id}" title="Editar">${ICONS.edit}</button>
          <button type="button" class="icon-btn danger" data-gdel="${g.id}" title="Excluir">${ICONS.trash}</button>
        </span>
      </li>`;
  }

  function render() {
    const el = document.getElementById("dailySection");
    if (!el) return;
    const today = dayKey();
    ui.day = today;
    const total = daily.goals.length;
    const doneN = daily.goals.filter(g => isDone(g, today)).length;
    const pct = total ? Math.round(doneN / total * 100) : 0;
    const dateLabel = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "short" });

    const addForm = ui.adding
      ? `<form class="daily-add-form" id="dailyAddForm">
           <input class="daily-input" id="dailyAddInput" placeholder="Ex.: Meia horinha de inglês" maxlength="160" autocomplete="off" required>
           <button type="button" class="btn-ghost" data-gcancel>Cancelar</button>
           <button type="submit" class="btn-primary">Adicionar</button>
         </form>`
      : `<button type="button" class="daily-add" data-gadd>${ICONS.plus} Nova meta diária</button>`;

    el.innerHTML = `
      <div class="section-head">
        <h2>Metas diárias</h2>
        <span class="muted daily-date">${dateLabel}</span>
      </div>
      <div class="daily-card ${total && doneN === total ? "all-done" : ""}">
        ${total ? `
          <div class="daily-progress">
            <span><b>${doneN}/${total}</b> feitas hoje${doneN === total ? " — tudo certo por hoje! 🎉" : ""}</span>
            <div class="mini-bar"><div style="width:${pct}%"></div></div>
          </div>
          <ul class="daily-list">${daily.goals.map(g => goalHTML(g, today)).join("")}</ul>`
        : `<p class="daily-empty">Defina o que você quer fazer <b>todo dia</b>. A cada dia elas aparecem desmarcadas pra você marcar o que fez.</p>`}
        ${addForm}
      </div>`;

    if (ui.adding) document.getElementById("dailyAddInput").focus();
    if (ui.editing) { const i = document.getElementById("dailyEdit"); i?.focus(); i?.setSelectionRange(i.value.length, i.value.length); }
  }

  /* ---------- Ações ---------- */
  function toggle(id) {
    const g = daily.goals.find(g => g.id === id);
    if (!g) return;
    const key = dayKey();
    const list = daily.log[key] || [];
    const nowDone = !list.includes(id);
    daily.log[key] = nowDone ? [...list, id] : list.filter(x => x !== id);
    persist();
    render();
    if (nowDone && daily.goals.every(g => isDone(g, key))) toast("Todas as metas de hoje feitas! 🎉");
  }

  function add(title) {
    title = title.trim();
    if (!title) return false;
    daily.goals.push({ id: uid(), title, createdAt: Date.now() });
    persist();
    return true;
  }

  function saveEdit() {
    const id = ui.editing;
    const input = document.getElementById("dailyEdit");
    ui.editing = null;
    const g = daily.goals.find(g => g.id === id);
    const title = input?.value.trim();
    if (g && title && title !== g.title) { g.title = title; persist(); toast("Meta atualizada"); }
    render();
  }

  function startEdit(id) {
    closeConfirm();
    ui.adding = false;
    ui.editing = id;
    render();
  }

  function remove(id, anchor) {
    const g = daily.goals.find(g => g.id === id);
    if (!g) return;
    if (popConfirm?.anchor === anchor) { closeConfirm(); return; }
    askConfirm(anchor, "Excluir meta diária?", `"${g.title}" e o histórico dela.`, () => {
      daily.goals = daily.goals.filter(x => x.id !== id);
      Object.keys(daily.log).forEach(k => (daily.log[k] = daily.log[k].filter(x => x !== id)));
      persist();
      render();
      toast("Meta excluída");
    });
  }

  // Botão direito numa meta: Editar / Excluir
  function openMenu(item, x, y) {
    closeCtxMenu();
    closeConfirm();
    const id = item.dataset.goal;
    const el = document.createElement("div");
    el.className = "ctx-menu";
    el.innerHTML = `
      <button type="button" data-ctx="edit">${ICONS.edit}<span>Editar meta</span></button>
      <button type="button" data-ctx="delete" class="danger">${ICONS.trash}<span>Excluir meta</span></button>`;
    document.body.appendChild(el);
    el.style.left = `${Math.min(x, window.innerWidth - el.offsetWidth - 8)}px`;
    el.style.top = `${Math.min(y, window.innerHeight - el.offsetHeight - 8)}px`;
    item.classList.add("ctx-open");
    ctxMenu = { el, item };
    el.querySelector('[data-ctx="edit"]').onclick = () => { closeCtxMenu(); startEdit(id); };
    el.querySelector('[data-ctx="delete"]').onclick = () => { closeCtxMenu(); remove(id, item); };
  }

  function init() {
    const el = document.getElementById("dailySection");
    el.addEventListener("click", e => {
      const t = e.target;
      if (t.closest("[data-gadd]")) { ui.adding = true; ui.editing = null; render(); return; }
      if (t.closest("[data-gcancel]")) { ui.adding = false; render(); return; }
      const edit = t.closest("[data-gedit]");
      if (edit) { startEdit(edit.dataset.gedit); return; }
      const del = t.closest("[data-gdel]");
      if (del) { remove(del.dataset.gdel, del); return; }
      if (t.closest("[data-gsave]")) { saveEdit(); return; }
      const row = t.closest("[data-gcheck]");
      if (row) toggle(row.dataset.gcheck);
    });
    el.addEventListener("submit", e => {
      e.preventDefault();
      const input = document.getElementById("dailyAddInput");
      if (add(input.value)) { render(); toast("Meta diária criada"); }   // continua aberto pra adicionar outra
    });
    el.addEventListener("keydown", e => {
      if (e.target.id === "dailyEdit") {
        if (e.key === "Enter") { e.preventDefault(); saveEdit(); }
        if (e.key === "Escape") { e.preventDefault(); ui.editing = null; render(); }
      }
      if (e.target.id === "dailyAddInput" && e.key === "Escape") { e.preventDefault(); ui.adding = false; render(); }
    });
    el.addEventListener("focusout", e => {
      // Clicar fora do campo de edição salva
      if (e.target.id === "dailyEdit" && !el.contains(e.relatedTarget)) setTimeout(() => { if (ui.editing) saveEdit(); }, 0);
    });
    // Virou o dia: redesenha pra tudo aparecer desmarcado
    setInterval(() => { if (dayKey() !== ui.day && !busy()) render(); }, 60000);
    window.addEventListener("focus", () => { if (dayKey() !== ui.day && !busy()) render(); });
    render();
  }

  const busy = () => ui.adding || !!ui.editing;

  return {
    init, render, openMenu, busy,
    // Usado pela sincronização
    replace(data) { daily = migrateDaily(data); },
  };
})();
