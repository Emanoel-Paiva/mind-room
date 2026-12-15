/* =========================================================
   Links do projeto
   - Cada link pode estar anexado a uma tarefa (taskId) ou solto no projeto.
   - Fica tudo junto do projeto, em project.links: { id, title, url, taskId, createdAt }
   ========================================================= */

const LINK_ICONS = {
  link: '<svg viewBox="0 0 24 24"><path d="M10.6 13.4a1 1 0 0 1 0-1.4l3.4-3.4a1 1 0 1 1 1.4 1.4L12 13.4a1 1 0 0 1-1.4 0ZM8.5 18.4a3 3 0 0 1-4.2-4.2l3-3 1.4 1.4-3 3a1 1 0 1 0 1.4 1.4l3-3 1.4 1.4-3 3Zm7-4.6-1.4-1.4 3-3a1 1 0 1 0-1.4-1.4l-3 3-1.4-1.4 3-3a3 3 0 1 1 4.2 4.2l-3 3Z"/></svg>',
  clip: '<svg viewBox="0 0 24 24"><path d="M16.5 6.5v10a4.5 4.5 0 0 1-9 0V5a3 3 0 0 1 6 0v10.5a1.5 1.5 0 0 1-3 0V6.5H9v9a3 3 0 0 0 6 0V5a4.5 4.5 0 0 0-9 0v11.5a6 6 0 0 0 12 0v-10h-1.5Z"/></svg>',
  out:  '<svg viewBox="0 0 24 24"><path d="M14 3h7v7h-2V6.4l-9.3 9.3-1.4-1.4L17.6 5H14V3ZM5 5h6v2H5v12h12v-6h2v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z"/></svg>',
  task: '<svg viewBox="0 0 24 24"><path d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4L9 16.2Z"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6V5Z"/></svg>',
};

function hostOf(url) {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch (e) { return url; }
}

function normalizeUrl(raw) {
  const u = (raw || "").trim();
  if (!u) return null;
  if (/^(https?:|mailto:)/i.test(u)) return u;
  if (/^[\w-]+(\.[\w-]+)+([/?#].*)?$/.test(u)) return "https://" + u;   // ex.: google.com/algo
  return null;
}

// Cor fixa por site (mesmo site = mesma cor), sem buscar nada na internet
function hostColor(host) {
  let h = 0;
  for (const c of host) h = (h * 31 + c.charCodeAt(0)) % 360;
  return `hsl(${h} 70% 60%)`;
}

function linkBadge(l, big = false) {
  const host = hostOf(l.url);
  const letter = (host.match(/[a-z0-9]/i)?.[0] || "?").toUpperCase();
  const color = hostColor(host);
  return `<span class="${big ? "link-badge big" : "link-badge"}" style="color:${color};background:${color.replace("60%)", "60% / .14)")}">${letter}</span>`;
}

function taskLinks(taskId) {
  return (selected()?.links || []).filter(l => l.taskId === taskId);
}

/* ---------- HTML ---------- */
// Links anexados na tarefa (aparecem embaixo da descrição). editable = mostra o "x"
function attachmentsHTML(links, editable = false) {
  if (!links.length) return "";
  return `<div class="att-list">${links.map(l => `
    <div class="att" data-link="${l.id}">
      <a class="att-link" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer" title="${esc(l.url)}\nClique com o botão direito pra editar">
        ${linkBadge(l)}
        <span class="att-text">
          <span class="att-name">${esc(l.title)}</span>
          <span class="att-host">${esc(hostOf(l.url))}</span>
        </span>
      </a>
      ${editable ? `<button type="button" class="att-x" data-dellink="${l.id}" title="Remover link">×</button>` : ""}
    </div>`).join("")}</div>`;
}

function linkCardHTML(l, p) {
  const task = l.taskId ? p.tasks.find(t => t.id === l.taskId) : null;
  return `
    <div class="link-card" data-link="${l.id}">
      <a class="link-main" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer" title="${esc(l.url)}\nClique com o botão direito pra editar">
        ${linkBadge(l, true)}
        <span class="link-info">
          <span class="link-title">${esc(l.title)}</span>
          <span class="link-host">${esc(hostOf(l.url))} · ${fmtDay(l.createdAt)}</span>
        </span>
        <span class="link-open">${LINK_ICONS.out}</span>
      </a>
      ${task ? `<button class="link-task" data-gotask="${task.id}" title="Ver a tarefa">${LINK_ICONS.task}${esc(task.title)}</button>` : ""}
      <button class="icon-btn danger link-del" data-dellink="${l.id}" title="Excluir link">${ICONS.trash}</button>
    </div>`;
}

const LINK_FILTERS = [["all", "Todos"], ["task", "Nas tarefas"], ["loose", "Do projeto"]];

function linkFormHTML(p) {
  return `
    <form class="link-form" id="linkForm">
      <input type="text" id="linkUrl" placeholder="Cole o link (https://...)" required autocomplete="off">
      <input type="text" id="linkTitle" placeholder="Título (opcional)" autocomplete="off">
      <select id="linkTask" title="Anexar em qual tarefa?">
        <option value="">Sem tarefa (do projeto)</option>
        ${p.tasks.map(t => `<option value="${t.id}">${esc(t.title)}</option>`).join("")}
      </select>
      <button type="button" class="btn-ghost" data-lcmd="hide-form">Cancelar</button>
      <button type="submit" class="btn-primary">Adicionar</button>
    </form>`;
}

function linksTabHTML(p) {
  const all = [...p.links].sort((a, b) => b.createdAt - a.createdAt);
  const inTask = l => !!l.taskId && p.tasks.some(t => t.id === l.taskId);
  const pass = l => state.linkFilter === "all" || (state.linkFilter === "task" ? inTask(l) : !inTask(l));
  const count = k => k === "all" ? all.length : all.filter(l => (k === "task") === inTask(l)).length;

  // Agrupa: uma seção por tarefa (na ordem das tarefas) e no fim os links soltos
  const groups = [];
  for (const t of p.tasks) {
    const ls = all.filter(l => l.taskId === t.id && pass(l));
    if (ls.length) groups.push({ title: t.title, task: t, links: ls });
  }
  const loose = all.filter(l => !inTask(l) && pass(l));
  if (loose.length) groups.push({ title: "Do projeto", task: null, links: loose });

  return `
    <div class="cr-board links-tab">
      <div class="cr-board-head">
        <h2>Links</h2>
        <button class="btn-primary" data-lcmd="show-form">${LINK_ICONS.plus} Adicionar link</button>
      </div>

      ${state.linkFormOpen ? linkFormHTML(p) : ""}

      <div class="chips links-chips">
        ${LINK_FILTERS.map(([k, l]) => `<button class="chip ${state.linkFilter === k ? "active" : ""}" data-lfilter="${k}">${l} <span class="chip-count">${count(k)}</span></button>`).join("")}
      </div>

      ${groups.length
        ? groups.map(g => `
            <section class="link-group">
              <h3 class="link-group-title">${g.task ? LINK_ICONS.task : LINK_ICONS.link}<span>${esc(g.title)}</span><em>${g.links.length}</em></h3>
              <div class="link-grid">${g.links.map(l => linkCardHTML(l, p)).join("")}</div>
            </section>`).join("")
        : `<div class="links-empty" data-lcmd="show-form">
             ${LINK_ICONS.link}
             <b>${all.length ? "Nada nesse filtro" : "Nenhum link ainda"}</b>
             <span>Anexe links nas tarefas (clique na descrição → "Anexar link") ou adicione aqui.</span>
           </div>`}
    </div>`;
}

/* ---------- Ações ---------- */
function addLink(rawUrl, title, taskId = null) {
  const p = selected();
  const url = normalizeUrl(rawUrl);
  if (!p) return false;
  if (!url) { toast("Esse link não parece válido"); return false; }
  p.links.push({ id: uid(), title: (title || "").trim() || hostOf(url), url, taskId: taskId || null, createdAt: Date.now() });
  touch(p);
  save();
  toast(taskId ? "Link anexado na tarefa" : "Link adicionado");
  return true;
}

/* ---------- Clique direito no link: Abrir / Editar / Excluir ---------- */
function openLinkMenu(item, x, y) {
  closeCtxMenu();
  closeConfirm();
  const l = selected()?.links.find(l => l.id === item.dataset.link);
  if (!l) return;
  const el = document.createElement("div");
  el.className = "ctx-menu";
  el.innerHTML = `
    <button type="button" data-lctx="open">${LINK_ICONS.out}<span>Abrir link</span></button>
    <button type="button" data-lctx="edit">${ICONS.edit}<span>Editar link</span></button>
    <button type="button" data-lctx="delete" class="danger">${ICONS.trash}<span>Excluir link</span></button>`;
  document.body.appendChild(el);
  const w = el.offsetWidth, h = el.offsetHeight;
  el.style.left = `${Math.min(x, window.innerWidth - w - 8)}px`;
  el.style.top = `${Math.min(y, window.innerHeight - h - 8)}px`;
  item.classList.add("ctx-open");
  ctxMenu = { el, item };

  el.querySelector('[data-lctx="open"]').onclick = () => { closeCtxMenu(); window.open(l.url, "_blank", "noopener,noreferrer"); };
  el.querySelector('[data-lctx="edit"]').onclick = () => { closeCtxMenu(); editLink(l.id, item); };
  el.querySelector('[data-lctx="delete"]').onclick = () => { closeCtxMenu(); deleteLink(l.id, item); };
}

// Janelinha pra trocar o endereço e o nome do link
function editLink(id, anchor) {
  const l = selected()?.links.find(l => l.id === id);
  if (!l) return;
  closeConfirm();
  const pop = document.createElement("form");
  pop.className = "confirm-pop link-edit-pop";
  pop.innerHTML = `
    <div class="confirm-title">Editar link</div>
    <label>Link<input type="text" name="url" value="${esc(l.url)}" autocomplete="off" required></label>
    <label>Nome<input type="text" name="title" value="${esc(l.title)}" autocomplete="off" placeholder="${esc(hostOf(l.url))}"></label>
    <div class="confirm-actions">
      <button type="button" class="confirm-no">Cancelar</button>
      <button type="submit" class="confirm-save">Salvar</button>
    </div>`;
  placePop(pop, anchor, "left");
  anchor.classList.add("confirming");
  popConfirm = { pop, anchor };

  pop.querySelector(".confirm-no").onclick = closeConfirm;
  pop.addEventListener("submit", e => {
    e.preventDefault();
    const url = normalizeUrl(pop.elements.url.value);
    if (!url) { toast("Esse link não parece válido"); pop.elements.url.focus(); return; }
    const p = selected();
    const link = p?.links.find(l => l.id === id);
    if (!link) { closeConfirm(); return; }
    link.url = url;
    link.title = pop.elements.title.value.trim() || hostOf(url);
    touch(p);
    save();
    closeConfirm();
    refreshLinksUI();
    toast("Link atualizado");
  });
  const t = pop.elements.title;
  t.focus();
  t.select();
}

function deleteLink(id, anchor) {
  const l = selected()?.links.find(l => l.id === id);
  if (!l) return;
  if (popConfirm?.anchor === anchor) { closeConfirm(); return; }
  askConfirm(anchor, "Excluir link?", l.title, () => removeLink(id));
}

function removeLink(id) {
  const p = selected();
  if (!p) return;
  p.links = p.links.filter(l => l.id !== id);
  touch(p);
  save();
  refreshLinksUI();
}

// Atualiza a tela depois de mexer em links, sem perder o texto que está sendo editado
function refreshLinksUI() {
  const id = state.editingDesc;
  const slot = id && document.querySelector(`.task-body[data-body="${id}"] .att-slot`);
  if (slot) {
    slot.innerHTML = attachmentsHTML(taskLinks(id), true);
    // atualiza o contador da aba Links
    const tab = document.querySelector('[data-tab="links"]');
    if (tab) tab.innerHTML = linksTabLabel(selected());
  } else renderMain();
  renderSidebar();
  renderDetails();
}

function linksTabLabel(p) {
  return `Links${p.links.length ? ` <span class="tab-count">${p.links.length}</span>` : ""}`;
}
