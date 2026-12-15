/* =========================================================
   Anotações gerais (painel da direita, no Início)
   - Links e lembretes que não são de nenhum projeto: título + anexo.
   - O anexo pode ser um texto ou um link (se for só um endereço, vira link).
   - Fica num documento só ({ id: "__notes", items }), que sincroniza com a conta
     do mesmo jeito que as metas diárias.
   ========================================================= */

const NOTES_ID = "__notes";
const NOTES_KEY = "mindroom.notes";

function emptyNotes() { return { id: NOTES_ID, items: [], updatedAt: 0 }; }

function migrateNotes(d) {
  d = d && typeof d === "object" ? d : emptyNotes();
  return {
    id: NOTES_ID,
    items: (d.items || []).filter(n => n && n.id).map(n => ({
      id: n.id, title: n.title || "", body: n.body || "", createdAt: n.createdAt || Date.now(),
    })),
    updatedAt: d.updatedAt || 0,
  };
}

let notesDoc = (() => {
  if (cloudMode()) return emptyNotes();   // vem da conta ao abrir
  try { return migrateNotes(JSON.parse(localStorage.getItem(NOTES_KEY))); } catch (e) { return emptyNotes(); }
})();

const Notes = (() => {
  // form: null | "new" | id da anotação sendo editada. draft guarda o que já foi digitado.
  const ui = { form: null, draft: { title: "", body: "" } };

  // O anexo é só um endereço? Então é um link.
  function linkOf(body) {
    const b = body.trim();
    return b && !/\s/.test(b) ? normalizeUrl(b) : null;
  }

  // Texto com endereços clicáveis
  function linkify(text) {
    return esc(text).replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)\]'"])/g,
      u => `<a href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>`);
  }

  function persist() {
    notesDoc.updatedAt = Math.max(Date.now(), (notesDoc.updatedAt || 0) + 1);
    if (!cloudMode()) localStorage.setItem(NOTES_KEY, JSON.stringify(notesDoc));
    Sync.changed();
  }

  /* ---------- Desenho ---------- */
  function formHTML(isNew) {
    const d = ui.draft;
    return `
      <form class="note-form" id="noteForm">
        <input type="text" name="title" value="${esc(d.title)}" placeholder="Título" maxlength="120" autocomplete="off" required>
        <textarea name="body" rows="4" maxlength="4000" placeholder="Texto ou link (ex.: https://...)">${esc(d.body)}</textarea>
        <div class="note-form-actions">
          <span class="note-hint">Ctrl+Enter salva · Esc cancela</span>
          <button type="button" class="btn-ghost sm" data-ncancel>Cancelar</button>
          <button type="submit" class="btn-primary sm">${isNew ? "Adicionar" : "Salvar"}</button>
        </div>
      </form>`;
  }

  const tools = n => `
    <span class="note-tools">
      <button type="button" class="icon-btn" data-nedit="${n.id}" title="Editar">${ICONS.edit}</button>
      <button type="button" class="icon-btn danger" data-ndel="${n.id}" title="Excluir">${ICONS.trash}</button>
    </span>`;

  function cardHTML(n) {
    if (ui.form === n.id) return formHTML(false);
    const url = linkOf(n.body);
    if (url) {
      return `
        <div class="note-card is-link" data-note="${n.id}">
          <a class="note-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer" title="${esc(url)}">
            ${linkBadge({ url }, true)}
            <span class="note-link-info">
              <span class="note-title">${esc(n.title)}</span>
              <span class="note-host">${esc(hostOf(url))}</span>
            </span>
          </a>
          ${tools(n)}
        </div>`;
    }
    return `
      <div class="note-card" data-note="${n.id}">
        <div class="note-head"><span class="note-title">${esc(n.title)}</span>${tools(n)}</div>
        ${n.body.trim() ? `<div class="note-body">${linkify(n.body)}</div>` : ""}
        <div class="note-date">${fmtDay(n.createdAt)}</div>
      </div>`;
  }

  function render() {
    const el = document.getElementById("details");
    const items = [...notesDoc.items].sort((a, b) => b.createdAt - a.createdAt);
    el.innerHTML = `
      <div class="details-inner notes-panel">
        <div class="details-head">
          <h3>Anotações gerais</h3>
          <div class="details-actions">
            <button class="icon-btn" data-nadd title="Nova anotação">${ICONS.plus}</button>
          </div>
        </div>
        <p class="notes-sub">Links e lembretes que não são de nenhum projeto.</p>
        ${ui.form === "new" ? formHTML(true) : ""}
        <div class="notes-list">
          ${items.length ? items.map(cardHTML).join("") : ui.form === "new" ? "" : `
            <button type="button" class="notes-empty" data-nadd>
              ${ICONS.plus}<span>Adicione um link ou um lembrete.<br>Só precisa de um título e do texto ou link.</span>
            </button>`}
        </div>
      </div>`;
    const form = el.querySelector("#noteForm");
    if (form) {
      const f = ui.draft.title ? form.elements.body : form.elements.title;
      f.focus();
      f.setSelectionRange(f.value.length, f.value.length);
    }
  }

  /* ---------- Ações ---------- */
  function openForm(id) {
    closeConfirm();
    const n = notesDoc.items.find(n => n.id === id);
    ui.form = n ? id : "new";
    ui.draft = n ? { title: n.title, body: n.body } : { title: "", body: "" };
    render();
  }

  function closeForm() { ui.form = null; ui.draft = { title: "", body: "" }; render(); }

  function submit(form) {
    const title = form.elements.title.value.trim();
    const body = form.elements.body.value.replace(/\s+$/, "");
    if (!title) { form.elements.title.focus(); return; }
    if (ui.form === "new") {
      notesDoc.items.push({ id: uid(), title, body, createdAt: Date.now() });
      toast(linkOf(body) ? "Link adicionado" : "Anotação adicionada");
    } else {
      const n = notesDoc.items.find(n => n.id === ui.form);
      if (n) { n.title = title; n.body = body; toast("Anotação atualizada"); }
    }
    persist();
    closeForm();
  }

  function remove(id, anchor) {
    const n = notesDoc.items.find(n => n.id === id);
    if (!n) return;
    if (popConfirm?.anchor === anchor) { closeConfirm(); return; }
    askConfirm(anchor, "Excluir anotação?", n.title, () => {
      notesDoc.items = notesDoc.items.filter(x => x.id !== id);
      if (ui.form === id) ui.form = null;
      persist();
      render();
      toast("Anotação excluída");
    });
  }

  // Botão direito numa anotação: Abrir (se for link) / Editar / Excluir
  function openMenu(item, x, y) {
    closeCtxMenu();
    closeConfirm();
    const n = notesDoc.items.find(n => n.id === item.dataset.note);
    if (!n) return;
    const url = linkOf(n.body);
    const el = document.createElement("div");
    el.className = "ctx-menu";
    el.innerHTML = `
      ${url ? `<button type="button" data-ctx="open">${LINK_ICONS.out}<span>Abrir link</span></button>` : ""}
      <button type="button" data-ctx="edit">${ICONS.edit}<span>Editar</span></button>
      <button type="button" data-ctx="delete" class="danger">${ICONS.trash}<span>Excluir</span></button>`;
    document.body.appendChild(el);
    el.style.left = `${Math.min(x, window.innerWidth - el.offsetWidth - 8)}px`;
    el.style.top = `${Math.min(y, window.innerHeight - el.offsetHeight - 8)}px`;
    item.classList.add("ctx-open");
    ctxMenu = { el, item };
    el.querySelector('[data-ctx="open"]')?.addEventListener("click", () => { closeCtxMenu(); window.open(url, "_blank", "noopener"); });
    el.querySelector('[data-ctx="edit"]').onclick = () => { closeCtxMenu(); openForm(n.id); };
    el.querySelector('[data-ctx="delete"]').onclick = () => { closeCtxMenu(); remove(n.id, item); };
  }

  function init() {
    const el = document.getElementById("details");
    el.addEventListener("click", e => {
      if (!el.querySelector(".notes-panel")) return;
      const t = e.target;
      if (t.closest("[data-nadd]")) { ui.form === "new" ? closeForm() : openForm(null); return; }
      if (t.closest("[data-ncancel]")) { closeForm(); return; }
      const ed = t.closest("[data-nedit]");
      if (ed) { openForm(ed.dataset.nedit); return; }
      const del = t.closest("[data-ndel]");
      if (del) remove(del.dataset.ndel, del);
    });
    el.addEventListener("submit", e => {
      if (e.target.id !== "noteForm") return;
      e.preventDefault();
      submit(e.target);
    });
    el.addEventListener("input", e => {
      if (e.target.form?.id === "noteForm") ui.draft[e.target.name] = e.target.value;
    });
    el.addEventListener("keydown", e => {
      const form = e.target.form;
      if (form?.id !== "noteForm") return;
      if (e.key === "Escape") { e.preventDefault(); closeForm(); }
      else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); submit(form); }
      else if (e.key === "Enter" && e.target.name === "title") { e.preventDefault(); form.elements.body.focus(); }
    });
  }

  return {
    init, render, openMenu,
    busy: () => !!ui.form,
    // Usado pela sincronização
    replace(data) { notesDoc = migrateNotes(data); },
  };
})();
