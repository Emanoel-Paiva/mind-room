/* =========================================================
   Mind Room — organizador de projetos
   Tudo fica salvo no localStorage do navegador.
   ========================================================= */

const STORAGE_KEY = "mindroom.projects.v1";
const SELECTED_KEY = "mindroom.selected";
const SESSIONS_KEY = "mindroom.sessions";

const STATUS = {
  andamento: { label: "Em andamento", color: "#15a6f0" },
  ideia:     { label: "Ideia",        color: "#a78bfa" },
  pausado:   { label: "Pausado",      color: "#f59e0b" },
  concluido: { label: "Concluído",    color: "#22c55e" },
};

const TASK_STATUS = {
  todo:  { label: "A fazer",   color: "#8f9aab" },
  doing: { label: "Fazendo",   color: "#15a6f0" },
  block: { label: "Bloqueada", color: "#f59e0b" },
  done:  { label: "Concluída", color: "#22c55e" },
  note:  { label: "Lembrete",  color: "#e879f9" },  // anotação: não conta como tarefa
};

const FILTERS = [
  { key: "all", label: "Tudo" },
  { key: "andamento", label: "Em andamento" },
  { key: "ideia", label: "Ideias" },
  { key: "pausado", label: "Pausados" },
  { key: "concluido", label: "Concluídos" },
];

const COLORS = ["#15a6f0", "#2b6be9", "#6d5dfc", "#a855f7", "#db2777", "#ef4444", "#f97316", "#eab308", "#16a34a", "#0d9488", "#475569"];

const ICONS = {
  play:  '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7L8 5Z"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><path d="M6 5h4v14H6V5Zm8 0h4v14h-4V5Z"/></svg>',
  edit:  '<svg viewBox="0 0 24 24"><path d="M3 17.2V21h3.8l11-11-3.8-3.8-11 11ZM20.7 7a1 1 0 0 0 0-1.4l-2.3-2.3a1 1 0 0 0-1.4 0l-1.8 1.8 3.8 3.8L20.7 7Z"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M9 3h6l1 1h4v2H4V4h4l1-1Zm-3 5h12l-1 13H7L6 8Z"/></svg>',
  close: '<svg viewBox="0 0 24 24"><path d="m6.4 5 5.6 5.6L17.6 5 19 6.4 13.4 12l5.6 5.6-1.4 1.4-5.6-5.6L6.4 19 5 17.6 10.6 12 5 6.4 6.4 5Z"/></svg>',
  plus:  '<svg viewBox="0 0 24 24"><path d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6V5Z"/></svg>',
  note:  '<svg viewBox="0 0 24 24"><path d="M12 22a2.5 2.5 0 0 0 2.4-2h-4.8a2.5 2.5 0 0 0 2.4 2Zm7-6V11a7 7 0 0 0-5.5-6.8V3a1.5 1.5 0 0 0-3 0v1.2A7 7 0 0 0 5 11v5l-2 2v1h18v-1l-2-2Z"/></svg>',
  task:  '<svg viewBox="0 0 24 24"><path d="M9 2h6v2h3a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h3V2Zm0 8v2h6v-2H9Zm0 4v2h6v-2H9Z"/></svg>',
  people:'<svg viewBox="0 0 24 24"><path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm7 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM1 20c0-3.3 3.6-6 8-6s8 2.7 8 6H1Zm17 0c0-1.6-.6-3-1.7-4.2 3 .3 5.7 2 5.7 4.2h-4Z"/></svg>',
  send:  '<svg viewBox="0 0 24 24"><path d="M2 21 23 12 2 3v7l15 2-15 2v7Z"/></svg>',
};

/* ---------- Estado ---------- */
let projects = loadProjects();
const state = {
  selectedId: localStorage.getItem(SELECTED_KEY),
  sidebarFilter: "all",
  mainFilter: "all",
  search: "",
  editingId: null,
  formColor: COLORS[0],
  formIcon: "",
  view: "home",          // "home" = panorama | "project" = página do projeto
  tab: "mural",          // "mural" | "tarefas"
  composerOpen: false,
  draft: emptyDraft(),
  editingDesc: null,     // id da tarefa cuja descrição está sendo editada
  editingProjDesc: false, // editando a descrição do projeto no painel da direita
  linkFilter: "all",      // filtro da aba Links
  linkFormOpen: false,    // formulário "Adicionar link" aberto
};
if (!projects.find(p => p.id === state.selectedId)) state.selectedId = projects[0]?.id || null;

/* ---------- Utilitários ---------- */
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

function esc(str) {
  return String(str ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const clamp = v => Math.max(0, Math.min(255, v));
  const r = clamp((n >> 16) + amount), g = clamp(((n >> 8) & 255) + amount), b = clamp((n & 255) + amount);
  return "#" + ((r << 16) | (g << 8) | b).toString(16).padStart(6, "0");
}

function hexToRgba(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

// Lembretes ficam no mural, mas não entram em contagem, progresso nem prazo
const isNote = t => t.status === "note";
function realTasks(p) { return p.tasks.filter(t => !isNote(t)); }

function progress(p) {
  const tasks = realTasks(p);
  if (!tasks.length) return p.status === "concluido" ? 100 : 0;
  return Math.round((doneCount(p) / tasks.length) * 100);
}

function doneCount(p) { return p.tasks.filter(t => t.status === "done").length; }

function emptyDraft() { return { title: "", description: "", due: "", status: "todo" }; }

function fmtDay(date) { return new Date(date).toLocaleDateString("pt-BR", { day: "numeric", month: "short" }); }
function fmtDue(due) { return fmtDay(new Date(due + "T00:00")); }
function daysUntil(due) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((new Date(due + "T00:00") - today) / 86400000);
}

function formatMinutes(min) {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60), m = min % 60;
  return m ? `${h}h ${m}min` : `${h}h`;
}

function formatDate(ts) {
  return new Date(ts).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
}

function cover(p, size) {
  return `<div class="cover ${size}" style="--c:${p.color};--c2:${shade(p.color, -70)}">${iconHTML(p.emoji, p.name)}</div>`;
}

// Ícone do projeto: ilustrado ("i:<id>"), emoji, ou a inicial do nome
function iconHTML(value, name = "") {
  if (value && value.startsWith("i:") && ICON_MAP[value.slice(2)]) {
    return `<span class="ico">${iconSvg(value.slice(2))}</span>`;
  }
  const text = value || name.trim().charAt(0).toUpperCase() || "?";
  return `<span>${esc(text)}</span>`;
}

function statusDot(p) {
  return `<span class="dot" style="background:${STATUS[p.status].color}"></span>`;
}

function byRecent(list) { return [...list].sort((a, b) => b.updatedAt - a.updatedAt); }

function matches(p, filter) {
  const okFilter = filter === "all" || p.status === filter;
  const okSearch = !state.search || (p.name + " " + p.description).toLowerCase().includes(state.search);
  return okFilter && okSearch;
}

function getProject(id) { return projects.find(p => p.id === id); }
function selected() { return getProject(state.selectedId); }
// Sempre "mais novo" que a versão anterior, mesmo se o relógio de outro aparelho estiver adiantado
function touch(p) { p.updatedAt = Math.max(Date.now(), (p.updatedAt || 0) + 1); }

/* ---------- Persistência ---------- */
// Garante que todo projeto tem os campos que o app espera
function migrate(p) {
  p.links = p.links || [];
  p.tasks = (p.tasks || []).map(t => ({
    id: t.id || uid(),
    title: t.title || "",
    description: t.description || "",
    status: t.status || "todo",
    due: t.due || "",
    createdAt: t.createdAt || p.createdAt || Date.now(),
  }));
  return p;
}

function loadProjects() {
  if (cloudMode()) return [];     // com o Supabase, os projetos vêm da sua conta ao abrir
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw).filter(p => p && p.id !== DAILY_ID && p.id !== NOTES_ID).map(migrate);
  } catch (e) { console.warn("Dados inválidos, recriando exemplos.", e); }
  return seedProjects().map(migrate);
}

function save() {
  // Sem Supabase, guarda no navegador. Com Supabase, vai só pra sua conta.
  if (!cloudMode()) localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
  if (state.selectedId) localStorage.setItem(SELECTED_KEY, state.selectedId);
  else localStorage.removeItem(SELECTED_KEY);
  Sync.changed();   // sobe pra sua conta no Supabase (se estiver configurado)
}

function seedProjects() {
  const now = Date.now();
  const day = 86400000;
  const iso = offset => new Date(now + offset * day).toISOString().slice(0, 10);
  const task = (title, status = "todo", due = "", ago = 1, description = "") =>
    ({ id: uid(), title, description, status, due, createdAt: now - ago * day });
  return [
    {
      id: uid(), name: "Site do portfólio", emoji: "i:laptop", color: "#15a6f0", status: "andamento",
      description: "Meu portfólio pessoal com projetos, contato e blog.",
      tasks: [
        task("Definir paleta e fontes", "done", "", 8),
        task("Montar página inicial", "done", "", 6),
        task("Página de projetos", "doing", iso(2), 3, "Grid com os projetos, filtro por categoria e link pro GitHub."),
        task("Publicar online", "todo", iso(6), 1),
      ],
      focusMinutes: 95, createdAt: now - 86400000 * 9, updatedAt: now - 3600000,
    },
    {
      id: uid(), name: "Estudar JavaScript", emoji: "i:book", color: "#6d5dfc", status: "andamento",
      description: "Trilha de estudos: DOM, eventos, fetch e localStorage.",
      tasks: [
        task("Variáveis e funções", "done", "", 5),
        task("Manipular o DOM", "doing", iso(1), 3),
        task("Eventos", "todo", iso(4), 2),
        task("Projeto prático", "block", "", 1, "Esperar terminar a parte de eventos."),
      ],
      focusMinutes: 40, createdAt: now - 86400000 * 5, updatedAt: now - 7200000,
    },
    {
      id: uid(), name: "App de finanças", emoji: "i:money", color: "#16a34a", status: "ideia",
      description: "Controle de gastos simples, com gráficos por categoria.",
      tasks: [], focusMinutes: 0, createdAt: now - 86400000 * 2, updatedAt: now - 86400000,
    },
  ];
}

/* ---------- Render: filtros ---------- */
function renderChips(el, active, attr) {
  el.innerHTML = FILTERS.map(f =>
    `<button class="chip ${f.key === active ? "active" : ""}" data-${attr}="${f.key}">${f.label}</button>`
  ).join("");
}

/* ---------- Render: sidebar ---------- */
function renderSidebar() {
  renderChips(document.getElementById("sidebarFilters"), state.sidebarFilter, "sfilter");
  const list = byRecent(projects).filter(p => matches(p, state.sidebarFilter));
  const ul = document.getElementById("projectList");

  if (!list.length) {
    ul.innerHTML = `<li class="empty-list">${projects.length ? "Nenhum projeto encontrado." : "Você ainda não tem projetos.<br>Clique em <b>+</b> para criar o primeiro."}</li>`;
    return;
  }

  ul.innerHTML = list.map(p => {
    const running = timer.running && timer.mode === "foco" && timer.projectId === p.id;
    return `
      <li class="project-item ${p.id === state.selectedId ? "selected" : ""}" data-open="${p.id}">
        ${cover(p, "xs")}
        <div class="pi-text">
          <div class="pi-name">${esc(p.name)}</div>
          <div class="pi-sub">
            ${running ? '<span class="pi-running">● Focando agora</span>' : `${statusDot(p)} ${STATUS[p.status].label} • ${progress(p)}%`}
          </div>
        </div>
      </li>`;
  }).join("");
}

/* ---------- Render: tela principal ---------- */
function playButton(p, extraClass = "") {
  const on = timer.running && timer.projectId === p.id;
  return `<button class="fab ${on ? "on" : ""} ${extraClass}" data-play="${p.id}" title="${on ? "Pausar foco" : "Focar neste projeto"}">${on ? ICONS.pause : ICONS.play}</button>`;
}

function projectCard(p) {
  const pct = progress(p);
  const done = doneCount(p);
  const total = realTasks(p).length;
  return `
    <div class="card" data-open="${p.id}">
      <div class="card-cover">${cover(p, "md")}${playButton(p)}</div>
      <div class="card-name">${esc(p.name)}</div>
      <div class="card-sub">${statusDot(p)} ${total ? `${done}/${total} tarefas` : STATUS[p.status].label}</div>
      <div class="mini-bar"><div style="width:${pct}%"></div></div>
    </div>`;
}

function renderMain() {
  const sel = selected();
  const inProject = state.view === "project" && !!sel;
  document.getElementById("homeView").hidden = inProject;
  document.getElementById("projectView").hidden = !inProject;
  // Cor do topo acompanha o projeto selecionado (só no panorama)
  document.getElementById("main").style.setProperty("--hero", hexToRgba(sel ? sel.color : "#15a6f0", inProject ? 0 : 0.28));
  if (inProject) {
    if (state.editingDesc && !sel.tasks.some(t => t.id === state.editingDesc)) state.editingDesc = null;
    renderProjectView(sel);
        return;
  }

  renderChips(document.getElementById("mainFilters"), state.mainFilter, "mfilter");

  renderGreeting();

  // Estatísticas
  const total = projects.length;
  const active = projects.filter(p => p.status === "andamento");
  const doneProjects = projects.filter(p => p.status === "concluido").length;
  const pending = projects.reduce((s, p) => s + realTasks(p).length - doneCount(p), 0);
  const focus = projects.reduce((s, p) => s + (p.focusMinutes || 0), 0);
  document.getElementById("stats").innerHTML = `
    <div class="stat"><div class="stat-value">${total}</div><div class="stat-label">Projetos</div></div>
    <div class="stat accent"><div class="stat-value">${active.length}</div><div class="stat-label">Em andamento</div></div>
    <div class="stat"><div class="stat-value">${doneProjects}</div><div class="stat-label">Concluídos</div></div>
    <div class="stat"><div class="stat-value">${pending}</div><div class="stat-label">Tarefas pendentes</div></div>
    <div class="stat"><div class="stat-value">${formatMinutes(focus)}</div><div class="stat-label">Tempo de foco</div></div>`;

  const filtered = byRecent(projects).filter(p => matches(p, state.mainFilter));

  // Acesso rápido (8 mais recentes)
  document.getElementById("quickGrid").innerHTML = filtered.slice(0, 8).map(p => `
    <div class="quick-tile" data-open="${p.id}">
      ${cover(p, "sm")}
      <div class="qt-name">${esc(p.name)}</div>
      ${playButton(p)}
    </div>`).join("");

  // Em andamento
  const showActive = state.mainFilter === "all" || state.mainFilter === "andamento";
  const activeList = byRecent(active).filter(p => matches(p, "andamento"));
  document.getElementById("activeSection").style.display = showActive ? "" : "none";
  document.getElementById("activeCount").textContent = `${activeList.length} projeto${activeList.length === 1 ? "" : "s"}`;
  document.getElementById("activeRow").innerHTML = activeList.length
    ? activeList.map(projectCard).join("")
    : `<div class="empty-state">Nenhum projeto em andamento agora.</div>`;

  // Todos
  const label = FILTERS.find(f => f.key === state.mainFilter).label;
  document.getElementById("allTitle").textContent = state.mainFilter === "all" ? "Todos os projetos" : label;
  document.getElementById("allRow").innerHTML = filtered.length
    ? filtered.map(projectCard).join("")
    : `<div class="empty-state">
         ${projects.length ? "Nada por aqui com esse filtro." : "Comece criando seu primeiro projeto."}
         <br><button class="btn-primary" data-action="new">${ICONS.plus} Novo projeto</button>
       </div>`;

}

/* ---------- Cumprimento: muda com a hora e usa o seu nome ---------- */
const NAME_KEY = "mindroom.name";

function greetingWord(h = new Date().getHours()) {
  return h < 5 ? "Boa madrugada" : h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
}

function renderGreeting() {
  const el = document.getElementById("greeting");
  const name = localStorage.getItem(NAME_KEY);
  el.innerHTML = name
    ? `${greetingWord()}, <button type="button" class="greet-name" id="greetName" title="Mudar seu nome">${esc(name)}</button>`
    : `${greetingWord()} <button type="button" class="greet-set" id="greetName">+ Como quer ser chamado?</button>`;
}
// Passou das 5h, 12h ou 18h com a tela aberta: troca o cumprimento
setInterval(() => { if (!popConfirm) renderGreeting(); }, 60000);

function editName(anchor) {
  if (popConfirm?.anchor === anchor) { closeConfirm(); return; }
  closeConfirm();
  const pop = document.createElement("form");
  pop.className = "confirm-pop link-edit-pop";
  pop.innerHTML = `
    <div class="confirm-title">Como quer ser chamado?</div>
    <label>Seu nome<input type="text" name="who" value="${esc(localStorage.getItem(NAME_KEY) || "")}" maxlength="40" autocomplete="off" placeholder="Ex.: Ana"></label>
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
    const name = pop.elements.who.value.trim().replace(/\s+/g, " ");
    closeConfirm();
    setName(name);
    toast(name ? `Prazer, ${name}!` : "Nome removido");
  });
  pop.elements.who.focus();
  pop.elements.who.select();
}

function setName(name) {
  if (name) localStorage.setItem(NAME_KEY, name);
  else localStorage.removeItem(NAME_KEY);
  renderGreeting();
  Sync.saveName(name);   // guarda na sua conta, pra aparecer nos outros aparelhos
}

document.getElementById("greeting").addEventListener("click", e => {
  const btn = e.target.closest("#greetName");
  if (btn) editName(btn);
});

/* ---------- Render: página do projeto (estilo sala de aula) ---------- */
function statusSelect(t) {
  return `<select class="status-select" data-status="${t.id}" style="--st:${TASK_STATUS[t.status].color}" title="Mudar status">
    ${Object.entries(TASK_STATUS).map(([k, s]) => `<option value="${k}" ${k === t.status ? "selected" : ""}>${s.label}</option>`).join("")}
  </select>`;
}

function statusList(p) {
  return `<ul class="status-list">
    ${Object.entries(TASK_STATUS).map(([k, s]) =>
      `<li><span class="dot" style="background:${s.color}"></span>${s.label}<b>${p.tasks.filter(t => t.status === k).length}</b></li>`).join("")}
  </ul>`;
}

function dueLabel(t) {
  if (!t.due) return "";
  if (isNote(t)) return `<span class="due">Data: ${fmtDue(t.due)}</span>`;
  const d = daysUntil(t.due);
  const open = t.status !== "done";
  const late = d < 0 && open;
  const extra = late ? " · atrasada" : d === 0 && open ? " · hoje" : d === 1 && open ? " · amanhã" : "";
  return `<span class="due ${late ? "late" : ""}">Entrega: ${fmtDue(t.due)}${extra}</span>`;
}

// Corpo da tarefa: descrição (clique pra editar) + anexos
function taskBodyHTML(t) {
  if (state.editingDesc === t.id) return editorHTML(t);
  const body = t.description && !htmlIsEmpty(descToHtml(t.description))
    ? `<div class="cr-post-body rte-content editable" data-editdesc="${t.id}" title="Clique para editar">${descToHtml(t.description)}</div>`
    : `<p class="cr-post-body editable empty" data-editdesc="${t.id}">Adicionar descrição...</p>`;
  return `<div class="task-body" data-body="${t.id}">${body}${attachmentsHTML(taskLinks(t.id))}</div>`;
}

function taskAvatar(t, p, size = "") {
  const c = isNote(t) ? TASK_STATUS.note.color : p.color;
  return `<div class="cr-avatar ${size}" style="background:${hexToRgba(c, 0.18)};color:${c}" title="${isNote(t) ? "Lembrete" : "Tarefa"}">${isNote(t) ? ICONS.note : ICONS.task}</div>`;
}

function taskPost(t, p) {
  return `
    <article class="cr-post ${t.status === "done" ? "is-done" : ""} ${isNote(t) ? "is-note" : ""}">
      <div class="cr-post-head">
        ${taskAvatar(t, p)}
        <div class="cr-post-meta">
          <div class="cr-post-title">${esc(t.title)}</div>
          <div class="cr-post-date">${fmtDay(t.createdAt)} ${dueLabel(t)}</div>
        </div>
        ${statusSelect(t)}
        <button class="icon-btn danger" data-deltask="${t.id}" title="Excluir tarefa">${ICONS.trash}</button>
      </div>
      ${taskBodyHTML(t)}
    </article>`;
}

function composerHTML() {
  if (!state.composerOpen) {
    return `<button class="cr-new" data-action="compose">${ICONS.edit} Nova tarefa</button>`;
  }
  const d = state.draft;
  return `
    <form class="cr-composer" id="taskComposer">
      <input type="text" data-draft="title" value="${esc(d.title)}" placeholder="Título da tarefa" maxlength="120" required autocomplete="off">
      <textarea data-draft="description" rows="3" maxlength="1000" placeholder="Detalhes (opcional)">${esc(d.description)}</textarea>
      <div class="cr-composer-row">
        <label>Entrega <input type="date" data-draft="due" value="${esc(d.due)}"></label>
        <label>Status
          <select data-draft="status">
            ${Object.entries(TASK_STATUS).map(([k, s]) => `<option value="${k}" ${k === d.status ? "selected" : ""}>${s.label}</option>`).join("")}
          </select>
        </label>
        <div class="grow"></div>
        <button type="button" class="btn-ghost" data-action="cancel-compose">Cancelar</button>
        <button type="submit" class="btn-primary">Publicar</button>
      </div>
    </form>`;
}

function renderProjectView(p) {
  const el = document.getElementById("projectView");

  const nav = `
    <nav class="cr-nav">
      <button class="cr-crumb" data-action="home">Início</button>
      <span class="muted">›</span>
      <span class="cr-crumb-current">${esc(p.name)}</span>
      <div class="cr-tablist">
        <button class="cr-tab ${state.tab === "mural" ? "active" : ""}" data-tab="mural">Mural</button>
        <button class="cr-tab ${state.tab === "tarefas" ? "active" : ""}" data-tab="tarefas">Tarefas</button>
        <button class="cr-tab ${state.tab === "links" ? "active" : ""}" data-tab="links">${linksTabLabel(p)}</button>
      </div>
    </nav>`;

  // Aba "Links": links anexados nas tarefas + links soltos do projeto
  if (state.tab === "links") {
    el.innerHTML = nav + linksTabHTML(p);
    return;
  }

  // Aba "Tarefas": lista agrupada por status
  if (state.tab === "tarefas") {
    el.innerHTML = nav + `
      <div class="cr-board">
        <div class="cr-board-head">
          <h2>Tarefas</h2>
          <button class="btn-primary" data-tab="mural" data-compose="1">${ICONS.plus} Nova tarefa</button>
        </div>
        ${Object.entries(TASK_STATUS).map(([k, s]) => {
          const list = p.tasks.filter(t => t.status === k).sort((a, b) => (a.due || "9").localeCompare(b.due || "9"));
          return `
            <div class="cr-group">
              <h3><span class="dot" style="background:${s.color}"></span>${s.label}<span class="muted">${list.length}</span></h3>
              ${list.length ? list.map(t => `
                <div class="cr-row">
                  ${taskAvatar(t, p, "sm")}
                  <div class="cr-row-title">${esc(t.title)}</div>
                  ${dueLabel(t)}
                  ${statusSelect(t)}
                </div>`).join("") : `<div class="cr-row-empty">${k === "note" ? "Nenhum lembrete." : "Nenhuma tarefa aqui."}</div>`}
            </div>`;
        }).join("")}
      </div>`;
    return;
  }

  // Aba "Mural": banner + feed de tarefas (o progresso fica no painel da direita)
  const posts = [...p.tasks].sort((a, b) => b.createdAt - a.createdAt);

  el.innerHTML = nav + `
    <div class="cr-banner" style="--c:${p.color};--c2:${shade(p.color, -80)}">
      <div class="cr-banner-text">
        <h1>${esc(p.name)}</h1>
        <p>${esc(p.description || STATUS[p.status].label)}</p>
      </div>
      <div class="cr-art">${iconHTML(p.emoji, p.name)}</div>
      <button class="cr-info" data-action="edit" title="Editar projeto">${ICONS.edit}</button>
    </div>

    <div class="cr-layout">
      <section class="cr-stream">
        ${composerHTML()}
        ${posts.length
          ? posts.map(t => taskPost(t, p)).join("")
          : `<div class="empty-state">Nenhuma tarefa ainda. Clique em <b>Nova tarefa</b> para publicar a primeira.</div>`}
      </section>
    </div>`;
}

/* ---------- Render: painel de detalhes ---------- */
function renderDetails() {
  // No Início, o painel da direita vira as anotações gerais
  if (state.view !== "project") { Notes.render(); return; }

  const el = document.getElementById("details");
  const p = selected();

  if (!p) {
    el.innerHTML = `
      <div class="details-empty">
        <div class="skeleton" style="aspect-ratio:1"></div>
        <div class="skeleton" style="height:22px;width:70%"></div>
        <div class="skeleton" style="height:14px;width:45%"></div>
        <p>Selecione um projeto no menu ao lado para ver os detalhes e as tarefas.</p>
      </div>`;
    return;
  }

  const pct = progress(p);
  const done = doneCount(p);

  el.innerHTML = `
    <div class="details-inner">
      <div class="details-head">
        <h3>${esc(p.name)}</h3>
        <div class="details-actions">
          <button class="icon-btn" data-action="edit" title="Editar">${ICONS.edit}</button>
          <button class="icon-btn danger" data-action="delete" title="Excluir">${ICONS.trash}</button>
        </div>
      </div>

      ${cover(p, "lg")}

      <h2>${esc(p.name)}</h2>
      <span class="status-pill">${statusDot(p)} ${STATUS[p.status].label}</span>

      <div class="box">
        <div class="box-title">Descrição</div>
        ${state.editingProjDesc
          ? `<textarea class="proj-desc-edit" id="projDescEdit" maxlength="300" placeholder="Sobre o que é esse projeto?">${esc(p.description)}</textarea>
             <div class="cr-desc-hint" style="margin:6px 0 0">Enter pra salvar · Shift+Enter quebra linha · Esc cancela</div>`
          : `<p class="proj-desc ${p.description ? "" : "empty"}" data-editprojdesc title="Clique para editar">${p.description ? esc(p.description) : "Adicionar uma descrição..."}</p>`}
      </div>

      <div class="box">
        <div class="box-title">Progresso <span class="muted">${pct}%</span></div>
        <div class="big-bar"><div style="width:${pct}%"></div></div>
        ${statusList(p)}
        ${state.view === "project" ? "" : `<button class="btn-outline" data-open="${p.id}" style="margin-top:14px">Abrir projeto</button>`}
      </div>

      <div class="box">
        <div class="meta">
          <div><b>${done}/${realTasks(p).length}</b><span>tarefas feitas</span></div>
          <div><b>${formatMinutes(p.focusMinutes || 0)}</b><span>tempo de foco</span></div>
          <div><b>${formatDate(p.createdAt)}</b><span>criado em</span></div>
          <div><b>${formatDate(p.updatedAt)}</b><span>última mexida</span></div>
        </div>
      </div>
    </div>`;
}

/* ---------- Render: player ---------- */
function renderPlayer() {
  const p = getProject(timer.projectId) || selected();
  const mode = timer.mode === "foco" ? "Foco" : "Pausa";
  const el = document.getElementById("playerProject");
  el.innerHTML = `<b>${mode}</b> · ${p ? esc(p.name) : "sem projeto"}`;
  el.title = p ? p.name : "";
  updateTimerUI();
}

function render() {
  renderSidebar();
  renderMain();
  renderDetails();
  renderPlayer();
}

/* ---------- Ações de projeto ---------- */
// Abre a página do projeto
function selectProject(id) {
  if (id !== state.selectedId || state.view !== "project") {
    state.tab = "mural";
    state.composerOpen = false;
  }
  state.selectedId = id;
  state.view = "project";
  save();
  render();
  document.getElementById("main").scrollTo({ top: 0 });
}

function openModal(editId = null) {
  state.editingId = editId;
  const p = editId ? getProject(editId) : null;
  document.getElementById("modalTitle").textContent = p ? "Editar projeto" : "Novo projeto";
  document.getElementById("fName").value = p?.name || "";
  document.getElementById("fDesc").value = p?.description || "";
  state.formIcon = p ? (p.emoji || "") : "i:" + ICON_SET[Math.floor(Math.random() * ICON_SET.length)].id;
  closePicker();
  document.getElementById("fStatus").innerHTML = Object.entries(STATUS)
    .map(([k, s]) => `<option value="${k}" ${(p?.status || "andamento") === k ? "selected" : ""}>${s.label}</option>`).join("");
  state.formColor = p?.color || COLORS[Math.floor(Math.random() * COLORS.length)];
  renderSwatches();
  updateCoverPreview();
  document.getElementById("modal").hidden = false;
  setTimeout(() => document.getElementById("fName").focus(), 50);
}

function closeModal() {
  closePicker();
  document.getElementById("modal").hidden = true;
  state.editingId = null;
}

/* ---------- Seletor de ícone (estilo painel do Windows) ---------- */
const picker = { tab: "icons", query: "" };

function openPicker() {
  picker.query = "";
  picker.tab = state.formIcon && !state.formIcon.startsWith("i:") ? "emoji" : "icons";
  document.getElementById("pickerSearch").value = "";
  document.getElementById("iconPicker").hidden = false;
  renderPicker();
  setTimeout(() => document.getElementById("pickerSearch").focus(), 30);
}

function closePicker() {
  document.getElementById("iconPicker").hidden = true;
}

function pickerOpen() { return !document.getElementById("iconPicker").hidden; }

function renderPicker() {
  document.querySelectorAll("[data-ptab]").forEach(b => b.classList.toggle("active", b.dataset.ptab === picker.tab));
  const body = document.getElementById("pickerBody");
  const q = picker.query.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const norm = s => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const tile = (value, inner, title) =>
    `<button type="button" class="picker-tile ${value === state.formIcon ? "selected" : ""}" data-icon="${esc(value)}" title="${esc(title)}">${inner}</button>`;

  if (picker.tab === "letter") {
    const name = document.getElementById("fName").value.trim();
    body.innerHTML = `
      <div class="picker-section">Sem ícone</div>
      <p class="picker-note">Usa a inicial do nome do projeto na capa.</p>
      <div class="picker-grid">${tile("", `<span class="picker-letter">${esc(name.charAt(0).toUpperCase() || "A")}</span>`, "Inicial do nome")}</div>`;
    return;
  }

  if (picker.tab === "emoji") {
    const list = EMOJI_SET.filter(([e, k]) => !q || norm(k).includes(q));
    body.innerHTML = `<div class="picker-section">Emoji</div>` + (list.length
      ? `<div class="picker-grid">${list.map(([e, k]) => tile(e, `<span class="picker-emoji">${e}</span>`, k)).join("")}</div>`
      : `<p class="picker-note">Nenhum emoji encontrado.</p>`);
    return;
  }

  // Ícones ilustrados, agrupados por categoria
  const list = ICON_SET.filter(i => !q || norm(i.name + " " + i.tags + " " + i.cat).includes(q));
  if (!list.length) { body.innerHTML = `<p class="picker-note">Nenhum ícone encontrado.</p>`; return; }
  const cats = [...new Set(list.map(i => i.cat))];
  body.innerHTML = cats.map(cat => `
    <div class="picker-section">${cat}</div>
    <div class="picker-grid">
      ${list.filter(i => i.cat === cat).map(i => tile("i:" + i.id, `<span class="ico">${iconSvg(i.id)}</span>`, i.name)).join("")}
    </div>`).join("");
}

function renderSwatches() {
  document.getElementById("swatches").innerHTML = COLORS.map(c =>
    `<button type="button" class="swatch ${c === state.formColor ? "active" : ""}" data-color="${c}" style="background:${c}" title="${c}"></button>`
  ).join("");
}

function updateCoverPreview() {
  const prev = document.getElementById("coverPreview");
  const name = document.getElementById("fName").value.trim();
  prev.style.setProperty("--c", state.formColor);
  prev.style.setProperty("--c2", shade(state.formColor, -70));
  document.getElementById("coverIcon").innerHTML = iconHTML(state.formIcon, name);
}

function submitProject(e) {
  e.preventDefault();
  const name = document.getElementById("fName").value.trim();
  if (!name) return;
  const data = {
    name,
    description: document.getElementById("fDesc").value.trim(),
    emoji: state.formIcon,   // "i:<id>" = ícone ilustrado, senão emoji; vazio = inicial do nome
    status: document.getElementById("fStatus").value,
    color: state.formColor,
  };

  if (state.editingId) {
    const p = getProject(state.editingId);
    Object.assign(p, data);
    touch(p);
    toast("Projeto atualizado");
  } else {
    const p = { id: uid(), ...data, tasks: [], links: [], focusMinutes: 0, createdAt: Date.now(), updatedAt: Date.now() };
    projects.push(p);
    state.selectedId = p.id;
    state.view = "project";
    state.tab = "mural";
    toast("Projeto criado");
  }
  save();
  closeModal();
  render();
}

function deleteProject(anchor) {
  const p = selected();
  if (!p) return;
  if (popConfirm?.anchor === anchor) { closeConfirm(); return; }
  askConfirm(anchor, "Excluir projeto?", `"${p.name}" e todas as tarefas. Não dá pra desfazer.`, () => removeProject(p));
}

function removeProject(p) {
  if (timer.projectId === p.id) stopTimer(true);
  projects = projects.filter(x => x.id !== p.id);
  Sync.deleted(p.id);   // só o que você exclui aqui é excluído na sua conta
  if (state.selectedId === p.id) {
    state.view = "home";
    state.selectedId = byRecent(projects)[0]?.id || null;
  }
  save();
  render();
  toast("Projeto excluído");
}

function addTask(e) {
  e.preventDefault();
  const p = selected();
  const d = state.draft;
  if (!p || !d.title.trim()) return;
  p.tasks.push({
    id: uid(),
    title: d.title.trim(),
    description: d.description.trim(),
    status: d.status,
    due: d.due,
    createdAt: Date.now(),
  });
  state.draft = emptyDraft();
  state.composerOpen = false;
  touch(p);
  save();
  render();
  toast("Tarefa publicada");
}

function setTaskStatus(id, status) {
  const p = selected();
  const t = p?.tasks.find(t => t.id === id);
  if (!t || !TASK_STATUS[status]) return;
  t.status = status;
  touch(p);
  if (status === "done") toast(realTasks(p).every(t => t.status === "done") ? "Todas as tarefas concluídas! 🎉" : "Tarefa concluída ✔");
  if (status === "note") toast("Virou lembrete (não conta como tarefa)");
  save();
  render();
}

// Abre o editor só naquela tarefa (sem redesenhar a página inteira)
function startEditDesc(id) {
  if (state.editingDesc && state.editingDesc !== id) finishEditDesc(true);
  const t = selected()?.tasks.find(t => t.id === id);
  if (!t) return;
  state.editingDesc = id;
  const wrap = document.querySelector(`.task-body[data-body="${id}"]`);
  if (wrap) wrap.outerHTML = taskBodyHTML(t); else renderMain();
  
  const ed = document.querySelector(`.rte[data-desc="${id}"]`);
  if (!ed) return;
  ed.focus();
  try {
    document.execCommand("styleWithCSS", false, false);
    document.execCommand("defaultParagraphSeparator", false, "div");
  } catch (e) {}
  const r = document.createRange();
  r.selectNodeContents(ed);
  r.collapse(false);
  const s = getSelection();
  s.removeAllRanges();
  s.addRange(r);
}

function finishEditDesc(save_) {
  const id = state.editingDesc;
  if (!id) return;
  state.editingDesc = null;
  const wrap = document.querySelector(`.task-body[data-body="${id}"]`);
  const ed = wrap?.querySelector(".rte");
  const p = selected();
  const t = p?.tasks.find(t => t.id === id);
  if (!t || !wrap || !ed) { renderMain(); return; }

  if (save_) {
    const html = sanitizeHtml(ed.innerHTML);
    const clean = htmlIsEmpty(html) ? "" : html;
    if (clean !== t.description) {
      t.description = clean;
      touch(p);
      save();
      renderSidebar();
      renderDetails();
    }
  }
  wrap.outerHTML = taskBodyHTML(t);
  }

// Descrição do projeto (bloco no painel da direita)
function startEditProjDesc() {
  state.editingProjDesc = true;
  renderDetails();
  const ta = document.getElementById("projDescEdit");
  autoGrow(ta);
  ta.focus();
  ta.setSelectionRange(ta.value.length, ta.value.length);
}

function finishEditProjDesc(save_) {
  if (!state.editingProjDesc) return;
  state.editingProjDesc = false;
  const ta = document.getElementById("projDescEdit");
  const p = selected();
  if (save_ && p && ta && ta.value.trim() !== p.description) {
    p.description = ta.value.trim();
    touch(p);
    save();
    render();          // atualiza também o banner do projeto
  } else {
    renderDetails();
  }
}

function autoGrow(ta) {
  ta.style.height = "auto";
  ta.style.height = ta.scrollHeight + "px";
}

/* ---------- Popup de confirmação (aparece colado ao botão) ---------- */
let popConfirm = null;

function askConfirm(anchor, title, detail, onYes) {
  closeConfirm();
  const pop = document.createElement("div");
  pop.className = "confirm-pop";
  pop.innerHTML = `
    <div class="confirm-title">${esc(title)}</div>
    ${detail ? `<div class="confirm-detail">${esc(detail)}</div>` : ""}
    <div class="confirm-actions">
      <button type="button" class="confirm-no">Cancelar</button>
      <button type="button" class="confirm-yes">Excluir</button>
    </div>`;
  placePop(pop, anchor);

  pop.querySelector(".confirm-no").onclick = closeConfirm;
  pop.querySelector(".confirm-yes").onclick = () => { closeConfirm(); onYes(); };
  pop.querySelector(".confirm-yes").focus();
  anchor.classList.add("confirming");
  popConfirm = { pop, anchor };
}

// Posiciona o popup abaixo do elemento (ou acima, se não couber), alinhado pela direita ou pela esquerda
function placePop(pop, anchor, align = "right") {
  document.body.appendChild(pop);
  const r = anchor.getBoundingClientRect();
  const w = pop.offsetWidth, h = pop.offsetHeight;
  const below = r.bottom + 8 + h < window.innerHeight;
  pop.style.top = `${below ? r.bottom + 8 : r.top - h - 8}px`;
  const x = align === "left" ? r.left : r.right - w;
  pop.style.left = `${Math.max(8, Math.min(x, window.innerWidth - w - 8))}px`;
  pop.classList.add(below ? "below" : "above");
  pop.style.setProperty("--arrow-x", `${Math.min(w - 16, Math.max(16, r.left + r.width / 2 - parseFloat(pop.style.left)))}px`);
}

function closeConfirm() {
  if (!popConfirm) return;
  popConfirm.pop.remove();
  popConfirm.anchor.classList.remove("confirming");
  popConfirm = null;
}

// Fecha ao clicar fora, rolar a página ou apertar Esc
document.addEventListener("mousedown", e => {
  if (popConfirm && !popConfirm.pop.contains(e.target) && !popConfirm.anchor.contains(e.target)) closeConfirm();
});
document.addEventListener("scroll", closeConfirm, true);
window.addEventListener("resize", closeConfirm);

/* ---------- Menu do botão direito no projeto (Editar / Excluir) ---------- */
let ctxMenu = null;

function closeCtxMenu() {
  if (!ctxMenu) return;
  ctxMenu.el.remove();
  ctxMenu.item.classList.remove("ctx-open");
  ctxMenu = null;
}

function openCtxMenu(item, x, y) {
  closeCtxMenu();
  closeConfirm();
  const p = projects.find(p => p.id === item.dataset.open);
  if (!p) return;
  const el = document.createElement("div");
  el.className = "ctx-menu";
  el.innerHTML = `
    <button type="button" data-ctx="edit">${ICONS.edit}<span>Editar projeto</span></button>
    <button type="button" data-ctx="delete" class="danger">${ICONS.trash}<span>Excluir projeto</span></button>`;
  document.body.appendChild(el);
  const w = el.offsetWidth, h = el.offsetHeight;
  el.style.left = `${Math.min(x, window.innerWidth - w - 8)}px`;
  el.style.top = `${Math.min(y, window.innerHeight - h - 8)}px`;
  item.classList.add("ctx-open");
  ctxMenu = { el, item };

  el.querySelector('[data-ctx="edit"]').onclick = () => { closeCtxMenu(); openModal(p.id); };
  el.querySelector('[data-ctx="delete"]').onclick = () => {
    closeCtxMenu();
    askConfirm(item, "Excluir projeto?", `"${p.name}" e todas as tarefas. Não dá pra desfazer.`, () => removeProject(p));
  };
}

function openNewMenu(x, y) {
  closeCtxMenu();
  closeConfirm();
  const el = document.createElement("div");
  el.className = "ctx-menu";
  el.innerHTML = `<button type="button" data-ctx="new">${ICONS.plus}<span>Novo projeto</span></button>`;
  document.body.appendChild(el);
  el.style.left = `${Math.min(x, window.innerWidth - el.offsetWidth - 8)}px`;
  el.style.top = `${Math.min(y, window.innerHeight - el.offsetHeight - 8)}px`;
  const list = document.getElementById("projectList");
  ctxMenu = { el, item: list };      // (o item só serve pro destaque; a lista não ganha fundo)
  el.querySelector('[data-ctx="new"]').onclick = () => { closeCtxMenu(); openModal(); };
}

document.addEventListener("contextmenu", e => {
  const note = e.target.closest("[data-note]");
  if (note && !e.target.closest(".note-body a")) {
    e.preventDefault();
    Notes.openMenu(note, e.clientX, e.clientY);
    return;
  }
  const goal = e.target.closest("[data-goal]");
  if (goal && !goal.classList.contains("editing")) {
    e.preventDefault();
    Daily.openMenu(goal, e.clientX, e.clientY);
    return;
  }
  const link = e.target.closest("[data-link]");
  if (link && !e.target.closest(".att-x, .link-del, .link-task")) {
    e.preventDefault();
    openLinkMenu(link, e.clientX, e.clientY);
    return;
  }
  const item = e.target.closest("[data-open]");
  // Área vazia do menu lateral: "Novo projeto"
  if (!item && e.target.closest(".sidebar") && !e.target.closest("button, input")) {
    e.preventDefault();
    openNewMenu(e.clientX, e.clientY);
    return;
  }
  if (!item || e.target.closest("button:not([data-open])")) { closeCtxMenu(); return; }
  e.preventDefault();                       // no lugar do menu do navegador
  openCtxMenu(item, e.clientX, e.clientY);
});
document.addEventListener("mousedown", e => { if (ctxMenu && !ctxMenu.el.contains(e.target)) closeCtxMenu(); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && ctxMenu) { e.stopPropagation(); closeCtxMenu(); } }, true);
document.addEventListener("scroll", closeCtxMenu, true);
window.addEventListener("resize", closeCtxMenu);
window.addEventListener("blur", closeCtxMenu);

function deleteTask(id, anchor) {
  const p = selected();
  const t = p?.tasks.find(t => t.id === id);
  if (!t) return;
  if (popConfirm?.anchor === anchor) { closeConfirm(); return; }  // clicar de novo na lixeira fecha
  askConfirm(anchor, "Excluir tarefa?", t.title, () => removeTask(id));
}

// Da aba Links: vai pro Mural e mostra a tarefa do link
function goToTask(id) {
  state.tab = "mural";
  renderMain();
  const post = document.querySelector(`.task-body[data-body="${id}"]`)?.closest(".cr-post");
  if (!post) return;
  post.scrollIntoView({ behavior: "smooth", block: "center" });
  post.classList.add("flash");
  setTimeout(() => post.classList.remove("flash"), 1600);
}

function removeTask(id) {
  const p = selected();
  if (!p) return;
  p.tasks = p.tasks.filter(t => t.id !== id);
  p.links.forEach(l => { if (l.taskId === id) l.taskId = null; });  // os links continuam na aba Links
  touch(p);
  save();
  render();
}

/* ---------- Timer de foco (estilo pomodoro) ---------- */
const DURATIONS = { foco: 25 * 60, pausa: 5 * 60 };
const timer = { mode: "foco", remaining: DURATIONS.foco, running: false, interval: null, projectId: null, secs: 0 };

function todaySessions() {
  try {
    const s = JSON.parse(localStorage.getItem(SESSIONS_KEY));
    if (s && s.date === new Date().toDateString()) return s.count;
  } catch (e) {}
  return 0;
}

function addSession() {
  localStorage.setItem(SESSIONS_KEY, JSON.stringify({ date: new Date().toDateString(), count: todaySessions() + 1 }));
}

function togglePlay(projectId) {
  const id = projectId || timer.projectId || state.selectedId;
  if (!id) { toast("Crie ou selecione um projeto primeiro"); return; }

  // Clicou em outro projeto enquanto rodava: troca o projeto do foco
  if (timer.running && id !== timer.projectId) {
    timer.projectId = id;
    state.selectedId = id;
    save();
    render();
    return;
  }

  if (timer.running) {
    stopTimer(false);
  } else {
    timer.projectId = id;
    if (id !== state.selectedId) { state.selectedId = id; save(); }
    timer.running = true;
    timer.interval = setInterval(tick, 1000);
  }
  render();
}

function stopTimer(reset) {
  clearInterval(timer.interval);
  timer.running = false;
  if (reset) {
    timer.remaining = DURATIONS[timer.mode];
    timer.secs = 0;
  }
}

function tick() {
  timer.remaining--;

  if (timer.mode === "foco") {
    timer.secs++;
    if (timer.secs >= 60) {
      timer.secs = 0;
      const p = getProject(timer.projectId);
      if (p) {
        p.focusMinutes = (p.focusMinutes || 0) + 1;
        save();
        if (state.view === "home") renderMain(); // não redesenha a página do projeto pra não atrapalhar o que você digita
        if (!state.editingProjDesc) renderDetails();
      }
    }
  }

  if (timer.remaining <= 0) {
    beep();
    if (timer.mode === "foco") { addSession(); toast("Sessão de foco concluída! Hora de uma pausa ☕"); }
    else toast("Pausa terminada. Bora voltar! 💪");
    stopTimer(false);
    switchMode();
    render();
    return;
  }
  updateTimerUI();
}

function switchMode() {
  if (timer.running) stopTimer(false);
  timer.mode = timer.mode === "foco" ? "pausa" : "foco";
  timer.remaining = DURATIONS[timer.mode];
  timer.secs = 0;
  render();
}

function fmt(sec) { return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`; }

function updateTimerUI() {
  const total = DURATIONS[timer.mode];
  const elapsed = total - timer.remaining;
  document.getElementById("timeLeft").textContent = fmt(timer.remaining);
  document.getElementById("timeBar").style.width = `${(elapsed / total) * 100}%`;
  document.getElementById("playIcon").innerHTML = timer.running ? '<path d="M6 5h4v14H6V5Zm8 0h4v14h-4V5Z"/>' : '<path d="M8 5v14l11-7L8 5Z"/>';
  document.getElementById("playBtn").classList.toggle("running", timer.running);
  const player = document.getElementById("player");
  player.classList.toggle("running", timer.running);
  player.classList.toggle("pausa", timer.mode === "pausa");
  const n = todaySessions();
  player.title = `${n} ${n === 1 ? "sessão" : "sessões"} de foco hoje`;
  document.title = timer.running ? `${fmt(timer.remaining)} · ${timer.mode === "foco" ? "Foco" : "Pausa"} — Mind Room` : "Mind Room — Meus Projetos";
}

function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.25].forEach(delay => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.15, ctx.currentTime + delay);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + 0.2);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + delay);
      o.stop(ctx.currentTime + delay + 0.2);
    });
  } catch (e) {}
}

/* ---------- Toast ---------- */
let toastTimeout;
function toast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => el.classList.remove("show"), 2200);
}

/* ---------- Eventos ---------- */
document.addEventListener("click", e => {
  const t = e.target;

  const play = t.closest("[data-play]");
  if (play) { e.stopPropagation(); togglePlay(play.dataset.play); return; }

  const sf = t.closest("[data-sfilter]");
  if (sf) { state.sidebarFilter = sf.dataset.sfilter; renderSidebar(); return; }

  const mf = t.closest("[data-mfilter]");
  if (mf) { state.mainFilter = mf.dataset.mfilter; renderMain(); return; }

  const del = t.closest("[data-deltask]");
  if (del) { deleteTask(del.dataset.deltask, del); return; }

  const sw = t.closest("[data-color]");
  if (sw) { state.formColor = sw.dataset.color; renderSwatches(); updateCoverPreview(); return; }

  const tab = t.closest("[data-tab]");
  if (tab) {
    state.tab = tab.dataset.tab;
    if (tab.dataset.compose) state.composerOpen = true;
    renderMain();
    if (tab.dataset.compose) document.querySelector('[data-draft="title"]')?.focus();
    return;
  }

  // Barra de ferramentas do editor de descrição
  const cmd = t.closest("[data-cmd]");
  if (cmd) {
    const wrap = cmd.closest(".task-body.editing");
    if (wrap) rteCommand(cmd.dataset.cmd, wrap);
    return;
  }

  const dell = t.closest("[data-dellink]");
  if (dell) { deleteLink(dell.dataset.dellink, dell); return; }

  // Aba Links
  const lcmd = t.closest("[data-lcmd]");
  if (lcmd) {
    const c = lcmd.dataset.lcmd;
    if (c === "show-form") { state.linkFormOpen = true; renderMain(); document.getElementById("linkUrl")?.focus(); }
    if (c === "hide-form") { state.linkFormOpen = false; renderMain(); }
    return;
  }

  const lf = t.closest("[data-lfilter]");
  if (lf) { state.linkFilter = lf.dataset.lfilter; renderMain(); return; }

  const gt = t.closest("[data-gotask]");
  if (gt) { goToTask(gt.dataset.gotask); return; }

  if (t.closest("a[href]")) return;   // links e anexos abrem normalmente (sem entrar em edição)

  const ed = t.closest("[data-editdesc]");
  if (ed) { startEditDesc(ed.dataset.editdesc); return; }

  if (t.closest("[data-editprojdesc]")) { startEditProjDesc(); return; }

  const action = t.closest("[data-action]");
  if (action) {
    const a = action.dataset.action;
    if (a === "new") openModal();
    if (a === "edit") openModal(state.selectedId);
    if (a === "delete") deleteProject(action);
    if (a === "home") goHome();
    if (a === "compose") {
      state.composerOpen = true;
      renderMain();
      document.querySelector('[data-draft="title"]')?.focus();
    }
    if (a === "cancel-compose") {
      state.composerOpen = false;
      state.draft = emptyDraft();
      renderMain();
    }
    return;
  }

  const open = t.closest("[data-open]");
  if (open) selectProject(open.dataset.open);
});

document.addEventListener("change", e => {
  if (e.target.matches("[data-status]")) setTaskStatus(e.target.dataset.status, e.target.value);
});

// Colar dentro do editor
document.addEventListener("paste", e => {
  const ed = e.target.closest?.(".rte");
  if (ed) rtePaste(e, ed);
});

// Arquivo solto na página: não deixa o navegador sair do Mind Room pra abrir o arquivo
document.addEventListener("dragover", e => {
  if (!e.dataTransfer?.types.includes("Files")) return;
  e.preventDefault();
  e.dataTransfer.dropEffect = "none";
});
document.addEventListener("drop", e => {
  if (!e.dataTransfer?.files.length) return;
  e.preventDefault();
  toast("O Mind Room guarda só links, não arquivos");
});
// Botões da barra do editor não tiram o foco do texto (mantém a seleção)
document.addEventListener("mousedown", e => {
  if (e.target.closest(".rte-btn")) e.preventDefault();
});

// Guarda o rascunho da nova tarefa (não se perde se a tela redesenhar)
document.addEventListener("input", e => {
  const field = e.target.dataset.draft;
  if (field) state.draft[field] = e.target.value;
  if (e.target.id === "projDescEdit") autoGrow(e.target);
});

// Atalhos de edição
//  - descrição do projeto: Enter salva, Shift+Enter quebra linha, Esc cancela
//  - descrição da tarefa (editor rico): Enter quebra linha, Ctrl+Enter salva, Esc cancela
document.addEventListener("keydown", e => {
  if (e.target.id === "projDescEdit") {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); finishEditProjDesc(true); }
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); finishEditProjDesc(false); }
    return;
  }
  const linkbar = e.target.closest?.(".rte-linkbar");
  if (linkbar) {
    const wrap = linkbar.closest(".task-body.editing");
    if (e.key === "Enter") { e.preventDefault(); insertLink(wrap); }
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); hideLinkbar(wrap); }
    return;
  }
  const attachbar = e.target.closest?.(".rte-attachbar");
  if (attachbar) {
    const wrap = attachbar.closest(".task-body.editing");
    if (e.key === "Enter") { e.preventDefault(); attachLink(wrap); }
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); hideAttachbar(wrap); }
    return;
  }
  if (!e.target.closest?.(".rte")) return;
  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); finishEditDesc(true); }
  if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); finishEditDesc(false); }
}, true);
document.addEventListener("mousedown", e => {
  if (state.editingDesc && !e.target.closest(".task-body.editing, .confirm-pop")) finishEditDesc(true);
  if (state.editingProjDesc && e.target.id !== "projDescEdit") finishEditProjDesc(true);
});
document.addEventListener("focusout", e => {
  if (e.target.id === "projDescEdit" && state.editingProjDesc) finishEditProjDesc(true);
});

document.addEventListener("submit", e => {
  if (e.target.id === "taskComposer") addTask(e);
  if (e.target.id === "linkForm") {
    e.preventDefault();
    const ok = addLink(document.getElementById("linkUrl").value, document.getElementById("linkTitle").value, document.getElementById("linkTask").value);
    if (ok) { state.linkFormOpen = false; refreshLinksUI(); }
  }
});

document.getElementById("newProjectBtn").addEventListener("click", () => openModal());
document.getElementById("sidebarAddBtn").addEventListener("click", () => openModal());
document.getElementById("closeModal").addEventListener("click", closeModal);
document.getElementById("cancelModal").addEventListener("click", closeModal);
document.getElementById("modal").addEventListener("click", e => { if (e.target.id === "modal") closeModal(); });
document.getElementById("projectForm").addEventListener("submit", submitProject);
document.getElementById("fName").addEventListener("input", updateCoverPreview);

// Seletor de ícone
document.getElementById("coverPreview").addEventListener("click", () => pickerOpen() ? closePicker() : openPicker());
document.getElementById("closePicker").addEventListener("click", closePicker);
document.getElementById("iconPicker").addEventListener("click", e => {
  const tab = e.target.closest("[data-ptab]");
  if (tab) { picker.tab = tab.dataset.ptab; renderPicker(); return; }
  const tile = e.target.closest("[data-icon]");
  if (tile) {
    state.formIcon = tile.dataset.icon;
    updateCoverPreview();
    closePicker();
  }
});
document.getElementById("pickerSearch").addEventListener("input", e => {
  picker.query = e.target.value.trim();
  if (picker.tab === "letter") picker.tab = "icons";
  renderPicker();
});
document.getElementById("pickerSearch").addEventListener("keydown", e => {
  if (e.key === "Enter") {             // Enter escolhe o primeiro resultado (e não envia o formulário)
    e.preventDefault();
    document.querySelector("#pickerBody [data-icon]")?.click();
  }
});
// Clicar fora do painel fecha ele
document.getElementById("projectForm").addEventListener("mousedown", e => {
  if (pickerOpen() && !e.target.closest("#iconPicker, #coverPreview")) closePicker();
});

function goHome() {
  state.view = "home";
  state.mainFilter = "all";
  state.search = "";
  document.getElementById("searchInput").value = "";
  render();
  document.getElementById("main").scrollTo({ top: 0, behavior: "smooth" });
}
document.getElementById("homeBtn").addEventListener("click", goHome);
// Logo e nome no canto superior esquerdo também levam pro Início
document.getElementById("brandHome").addEventListener("click", goHome);

document.getElementById("searchInput").addEventListener("input", e => {
  state.search = e.target.value.trim().toLowerCase();
  renderSidebar();
  renderMain();
});

document.getElementById("playBtn").addEventListener("click", () => togglePlay());
document.getElementById("resetBtn").addEventListener("click", () => { stopTimer(true); render(); });
document.getElementById("modeBtn").addEventListener("click", switchMode);

document.addEventListener("keydown", e => {
  if (e.key === "Escape" && popConfirm) { closeConfirm(); return; }
  if (!document.getElementById("authScreen").hidden) return;   // tela de login aberta: sem atalhos
  const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || document.activeElement.isContentEditable;
  if (e.key === "Escape" && !document.getElementById("modal").hidden) {
    if (pickerOpen()) { closePicker(); document.getElementById("coverPreview").focus(); }
    else closeModal();
    return;
  }
  if (typing) return;
  // Esc dentro de um projeto volta pro Início
  if (e.key === "Escape" && state.view !== "home") { e.preventDefault(); goHome(); return; }
  if (e.code === "Space") { e.preventDefault(); togglePlay(); }
  if (e.key.toLowerCase() === "n" && !e.ctrlKey && !e.metaKey) { e.preventDefault(); openModal(); }
  if (e.key === "/") { e.preventDefault(); document.getElementById("searchInput").focus(); }
});

/* ---------- Início ---------- */
save();
render();
Daily.init();
Notes.init();
Sync.init();

/* ---------- Atualização automática ----------
   O navegador guarda os arquivos do site por alguns minutos. A versão publicada
   fica em version.txt (sempre igual ao ?v= do index.html). Se ela mudou, a
   página recarrega sozinha, mas só quando você não está editando nem focando. */
const APP_VERSION = new URL(document.currentScript.src).searchParams.get("v");

async function checkUpdate() {
  if (location.protocol === "file:") return;
  try {
    const r = await fetch("version.txt?t=" + Date.now(), { cache: "no-store" });
    if (!r.ok) return;
    const latest = (await r.text()).trim();
    if (!latest || latest === APP_VERSION) return;
    if (sessionStorage.getItem("mindroom.reloadedFor") === latest) return;  // evita loop
    const busy = state.editingDesc || state.editingProjDesc || state.composerOpen || state.linkFormOpen ||
      !document.getElementById("modal").hidden || popConfirm || timer.running;
    if (busy) return;  // tenta de novo na próxima checagem
    sessionStorage.setItem("mindroom.reloadedFor", latest);
    location.reload();
  } catch { /* sem internet: tenta depois */ }
}
checkUpdate();
window.addEventListener("focus", checkUpdate);
setInterval(checkUpdate, 5 * 60 * 1000);
