/* =========================================================
   Login e sincronização com o Supabase
   - Cada projeto vira uma linha na tabela "projects" (só o dono enxerga, por causa do RLS).
   - O navegador guarda uma cópia (localStorage), então o app abre rápido e funciona sem internet.
   - Mudanças sobem sozinhas ~1,5 s depois de salvar; o que mudou em outro aparelho
     desce ao abrir, ao voltar pra aba e a cada 30 s.
   - Conflito (mesmo projeto mexido em dois aparelhos): vale o que foi mexido por último.
   ========================================================= */

const Sync = (() => {
  const LIB_URL = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
  const K = {
    pushed: "mindroom.sync.pushed",   // { idDoProjeto: "assinatura" } do que já está no servidor
    user: "mindroom.sync.user",       // id da conta que usou este navegador por último
    email: "mindroom.sync.email",
    backup: "mindroom.backup-local",  // cópia do que havia aqui antes do primeiro login
    name: "mindroom.name.pending",    // nome mudado sem internet, ainda não foi pra conta
  };
  const configured = typeof SUPABASE_URL === "string" && !!SUPABASE_URL && !!SUPABASE_KEY;

  let sb = null, user = null;
  let status = "local", message = "";
  let timer = null, busy = false, again = false, firstSync = false, renderLater = false;
  let pushed = readJSON(K.pushed, {});

  function readJSON(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch (e) { return fallback; }
  }
  function savePushed() { localStorage.setItem(K.pushed, JSON.stringify(pushed)); }

  // "Assinatura" de um projeto: muda sempre que qualquer coisa nele muda
  function sig(obj) {
    const s = JSON.stringify(obj);
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    return h.toString(36) + "." + s.length;
  }
  const isDirty = p => sig(p) !== pushed[p.id];
  // Documentos especiais (linhas com id fixo na mesma tabela dos projetos)
  const SPECIAL = [
    { id: DAILY_ID, key: DAILY_KEY, get: () => daily, migrate: migrateDaily, set: d => Daily.replace(d) },
    { id: NOTES_ID, key: NOTES_KEY, get: () => notesDoc, migrate: migrateNotes, set: d => Notes.replace(d) },
  ];
  const SPECIAL_IDS = SPECIAL.map(s => s.id);
  // Tudo que sincroniza: os projetos + os documentos especiais
  // (cada um só entra depois de existir aqui ou no servidor, pra nunca sobrescrever com "vazio")
  const docs = () => [...projects, ...SPECIAL.map(s => s.get()).filter(d => d.updatedAt || pushed[d.id])];
  const hasPending = () =>
    docs().some(isDirty) || Object.keys(pushed).some(id => !docs().some(p => p.id === id));

  /* ---------- Cópia de segurança deste aparelho ---------- */
  // Projetos de exemplo (os que aparecem num navegador novo) não contam como "seus"
  const EXAMPLES = ["Site do portfólio", "Estudar JavaScript", "App de finanças"];
  const isExample = p => EXAMPLES.includes(p?.name);

  // Guarda (sem apagar a cópia anterior) os projetos que estão neste aparelho
  function backupLocal() {
    const old = readJSON(K.backup, []);
    const byId = new Map((Array.isArray(old) ? old : []).filter(p => p?.id).map(p => [p.id, p]));
    projects.forEach(p => {
      const prev = byId.get(p.id);
      if (!prev || (p.updatedAt || 0) >= (prev.updatedAt || 0)) byId.set(p.id, JSON.parse(JSON.stringify(p)));
    });
    localStorage.setItem(K.backup, JSON.stringify([...byId.values()]));
  }

  // Projetos da cópia que não estão na tela agora
  function missingFromBackup() {
    const b = readJSON(K.backup, []);
    return (Array.isArray(b) ? b : []).filter(p => p?.id && p.name && !isExample(p) &&
      !SPECIAL_IDS.includes(p.id) && !projects.some(x => x.id === p.id));
  }

  function restoreBackup(anchor) {
    const list = missingFromBackup();
    if (!list.length) return;
    closeConfirm();
    const pop = document.createElement("div");
    pop.className = "confirm-pop restore-pop";
    pop.innerHTML = `
      <div class="confirm-title">Recuperar ${list.length} projeto${list.length === 1 ? "" : "s"} deste aparelho?</div>
      <div class="confirm-detail">Eles voltam pra lista e sobem pra sua conta. Nada do que já está aqui é apagado.</div>
      <ul class="restore-list">${list.map(p => `<li>${esc(p.name)} <span>${(p.tasks || []).length} tarefa${(p.tasks || []).length === 1 ? "" : "s"}</span></li>`).join("")}</ul>
      <div class="confirm-actions">
        <button type="button" class="confirm-no">Cancelar</button>
        <button type="button" class="confirm-save">Recuperar</button>
      </div>`;
    placePop(pop, anchor);
    anchor.classList.add("confirming");
    popConfirm = { pop, anchor };
    pop.querySelector(".confirm-no").onclick = closeConfirm;
    pop.querySelector(".confirm-save").onclick = () => {
      closeConfirm();
      const back = missingFromBackup().map(p => { p = migrate(p); touch(p); return p; });
      projects.push(...back);
      save();
      render();
      toast(`${back.length} projeto${back.length === 1 ? " recuperado" : "s recuperados"}`);
    };
  }

  function setStatus(s, msg = "") { status = s; message = msg; renderAccount(); }

  /* ---------- Biblioteca do Supabase (baixada só quando precisa) ---------- */
  let libPromise = null;
  function loadLib() {
    if (window.supabase?.createClient) return Promise.resolve();
    if (!libPromise) {
      libPromise = new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = LIB_URL;
        s.onload = resolve;
        s.onerror = () => { libPromise = null; s.remove(); reject(new Error("offline")); };
        document.head.appendChild(s);
      });
    }
    return libPromise;
  }

  /* ---------- Login ---------- */
  function showAuth(msg = "") {
    const el = document.getElementById("authScreen");
    el.hidden = false;
    document.getElementById("authMsg").textContent = msg;
    document.getElementById("authMsg").className = "auth-msg" + (msg ? " show" : "");
    const email = document.getElementById("authEmail");
    if (!email.value) email.value = localStorage.getItem(K.email) || "";
    (email.value ? document.getElementById("authPass") : email).focus();
  }
  function hideAuth() { document.getElementById("authScreen").hidden = true; }

  function authError(err) {
    const m = (err?.message || "").toLowerCase();
    if (m.includes("invalid login")) return "E-mail ou senha errados.";
    if (m.includes("email not confirmed")) return "Esse e-mail ainda não foi confirmado.";
    if (m.includes("rate limit") || m.includes("too many")) return "Muitas tentativas. Espere um pouco e tente de novo.";
    if (m.includes("fetch") || m.includes("network") || m === "offline") return "Sem internet. Confira a conexão e tente de novo.";
    return "Não deu pra entrar: " + (err?.message || "erro desconhecido");
  }

  async function signIn(email, password) {
    const btn = document.getElementById("authSubmit");
    btn.disabled = true;
    btn.textContent = "Entrando...";
    try {
      await loadLib();
      if (!sb) createClient();
      const { data, error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
      document.getElementById("authPass").value = "";
      await afterLogin(data.user);
    } catch (e) {
      showAuth(authError(e));
    } finally {
      btn.disabled = false;
      btn.textContent = "Entrar";
    }
  }

  async function afterLogin(u) {
    if (user && user.id === u.id) { hideAuth(); return; }
    user = u;
    localStorage.setItem(K.email, u.email || "");
    if (localStorage.getItem(K.user) !== u.id) {
      firstSync = true;          // primeira vez desta conta neste navegador
      pushed = {};
    }
    hideAuth();
    renderAccount();
    await sync();
    pullName();
  }

  /* ---------- Seu nome (fica nos dados da conta, não na tabela) ---------- */
  async function saveName(name) {
    if (!user || !sb) return;
    localStorage.setItem(K.name, "1");
    try {
      const { error } = await sb.auth.updateUser({ data: { name: name || null } });
      if (error) throw error;
      localStorage.removeItem(K.name);
    } catch (e) { console.warn("Nome:", e); }   // tenta de novo na próxima sincronização
  }

  async function pullName() {
    if (!user || !sb) return;
    if (localStorage.getItem(K.name)) return saveName(localStorage.getItem(NAME_KEY) || "");
    try {
      const { data, error } = await sb.auth.getUser();
      if (error || !data?.user) return;
      const remote = data.user.user_metadata?.name || "";
      const local = localStorage.getItem(NAME_KEY) || "";
      if (remote && remote !== local) { localStorage.setItem(NAME_KEY, remote); renderGreeting(); }
      else if (!remote && local) saveName(local);     // nome definido antes de entrar: sobe pra conta
    } catch (e) {}
  }

  function createClient() {
    sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: "mindroom.auth" },
    });
    sb.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") { user = null; renderAccount(); showAuth(); }
      else if (session?.user && event === "SIGNED_IN" && !user) afterLogin(session.user);
    });
  }

  async function signOut(anchor) {
    if (popConfirm?.anchor === anchor) { closeConfirm(); return; }
    await sync().catch(() => {});
    const doIt = async () => {
      setStatus("syncing");
      try { await sb?.auth.signOut(); } catch (e) {}
      // Tira os projetos deste navegador (eles continuam guardados na sua conta)
      // (a cópia de segurança deste aparelho fica, pra dar pra recuperar depois)
      [STORAGE_KEY, SELECTED_KEY, ...SPECIAL.map(s => s.key), NAME_KEY, K.name, K.pushed, K.user, K.email].forEach(k => localStorage.removeItem(k));
      location.reload();
    };
    if (hasPending()) {
      askConfirm(anchor, "Sair mesmo assim?", "Tem mudança que ainda não foi pro servidor (sem internet?). Ela vai se perder.", doIt);
    } else doIt();
  }

  /* ---------- Sincronização ---------- */
  function schedule(ms = 1500) {
    if (!user) return;
    clearTimeout(timer);
    timer = setTimeout(() => sync().catch(() => {}), ms);
  }

  async function sync() {
    if (!user || !sb) return;
    if (busy) { again = true; return; }
    busy = true;
    setStatus("syncing");
    try {
      const { data: rows, error } = await sb.from("projects").select("id, data, updated_at, deleted");
      if (error) throw error;
      const changed = merge(rows || []);
      await push();
      localStorage.setItem(K.user, user.id);
      firstSync = false;
      if (changed) applyLocal();
      setStatus("ok");
    } catch (e) {
      console.warn("Sync:", e);
      if (!navigator.onLine || /fetch|network/i.test(e?.message || "")) setStatus("offline");
      else if (/jwt|token|auth/i.test(e?.message || "")) { setStatus("error", "Sua sessão expirou. Entre de novo."); showAuth("Sua sessão expirou. Entre de novo."); }
      else setStatus("error", e?.message || "Erro desconhecido");
    } finally {
      busy = false;
      if (again) { again = false; schedule(300); }
    }
  }

  // Junta o que veio do servidor com o que está aqui. Devolve true se algo mudou aqui.
  function merge(rows) {
    let changed = false;

    // Documentos especiais (metas diárias, anotações gerais): vale o mais recente
    const specialPushed = {};
    for (const s of SPECIAL) {
      const row = rows.find(r => r.id === s.id);
      const local = s.get();
      if (row && !row.deleted && row.data &&
          (firstSync || !isDirty(local) || (local.updatedAt || 0) < row.updated_at)) {
        const d = s.migrate(row.data);
        if (sig(d) !== sig(local)) { s.set(d); changed = true; }
        pushed[s.id] = specialPushed[s.id] = sig(s.get());
      }
    }
    rows = rows.filter(r => !SPECIAL_IDS.includes(r.id));

    if (firstSync) {
      const live = rows.filter(r => !r.deleted && r.data);
      if (live.length) {
        // A conta já tem projetos: junta com os daqui (nada é apagado; os de exemplo ficam de fora).
        // Uma cópia do que havia aqui fica guardada, por garantia.
        backupLocal();
        const remote = live.map(r => migrate(r.data));
        const gone = new Set(rows.filter(r => r.deleted).map(r => r.id));
        const mine = projects.filter(p => !isExample(p) && !gone.has(p.id) && !remote.some(r => r.id === p.id));
        projects = [...remote, ...mine];
        pushed = Object.fromEntries(remote.map(p => [p.id, sig(p)]));   // os "mine" sobem no push
        Object.assign(pushed, specialPushed);
        if (mine.length) setTimeout(() => toast(`${mine.length} projeto${mine.length === 1 ? " deste aparelho foi juntado" : "s deste aparelho foram juntados"} à sua conta`), 300);
        return true;
      }
      // Conta vazia: os projetos daqui sobem (no push), menos os de exemplo
      if (projects.some(isExample) && projects.every(isExample)) { projects = []; changed = true; }
      return changed;
    }

    for (const r of rows) {
      const i = projects.findIndex(p => p.id === r.id);
      const local = projects[i];

      if (r.deleted) {
        if (local && !(isDirty(local) && (local.updatedAt || 0) > r.updated_at)) {
          projects.splice(i, 1);
          changed = true;
        }
        if (!local || !projects.includes(local)) delete pushed[r.id];
        continue;
      }
      if (!local) {
        if (pushed[r.id]) continue;      // foi excluído aqui; a exclusão sobe no push
        const p = migrate(r.data);
        projects.push(p);
        pushed[p.id] = sig(p);
        changed = true;
        continue;
      }
      if (isDirty(local) && (local.updatedAt || 0) >= r.updated_at) continue;   // o daqui é mais novo
      const p = migrate(r.data);
      if (sig(p) !== sig(local)) { projects[i] = p; changed = true; }
      pushed[p.id] = sig(p);
    }
    savePushed();
    return changed;
  }

  async function push() {
    const now = Date.now();
    const up = docs().filter(isDirty).map(p => ({ s: sig(p), row: {
      user_id: user.id, id: p.id, data: JSON.parse(JSON.stringify(p)), updated_at: p.updatedAt || now, deleted: false,
    } }));
    const gone = Object.keys(pushed).filter(id => !docs().some(p => p.id === id));
    const rows = [...up.map(u => u.row), ...gone.map(id => ({ user_id: user.id, id, data: null, updated_at: now, deleted: true }))];
    if (!rows.length) return;

    const { error } = await sb.from("projects").upsert(rows, { onConflict: "user_id,id" });
    if (error) throw error;
    up.forEach(u => (pushed[u.row.id] = u.s));
    gone.forEach(id => delete pushed[id]);
    savePushed();
  }

  // Você está no meio de alguma edição? (aí a tela só é redesenhada depois)
  const uiBusy = () => !!(state.editingDesc || state.editingProjDesc || state.composerOpen || state.linkFormOpen || Daily.busy() || Notes.busy() ||
    !document.getElementById("modal").hidden || popConfirm);

  // Mostra na tela o que veio do servidor (espera se você estiver digitando)
  function applyLocal() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
    SPECIAL.forEach(s => localStorage.setItem(s.key, JSON.stringify(s.get())));
    if (uiBusy()) { renderLater = true; return; }
    renderLater = false;
    if (!getProject(state.selectedId)) {
      state.selectedId = byRecent(projects)[0]?.id || null;
      if (!state.selectedId) state.view = "home";
    }
    render();
    Daily.render();     // (as anotações gerais são desenhadas pelo render(), no painel da direita)
  }

  /* ---------- Botão da conta (no alto, à direita) ---------- */
  const ICONS_SYNC = {
    ok: '<svg viewBox="0 0 24 24"><path d="M19.35 10.04A7.49 7.49 0 0 0 12 4a7.5 7.5 0 0 0-6.65 4.04A6 6 0 0 0 6 20h13a5 5 0 0 0 .35-9.96ZM10 17l-3.5-3.5 1.41-1.41L10 14.17l5.09-5.09 1.41 1.41L10 17Z"/></svg>',
    syncing: '<svg viewBox="0 0 24 24"><path d="M12 4V1L8 5l4 4V6a6 6 0 0 1 5.65 8.03l1.46 1.46A8 8 0 0 0 12 4Zm0 14a6 6 0 0 1-5.65-8.03L4.89 8.51A8 8 0 0 0 12 20v3l4-4-4-4v3Z"/></svg>',
    off: '<svg viewBox="0 0 24 24"><path d="M19.35 10.04A7.49 7.49 0 0 0 12 4c-1.48 0-2.85.43-4.01 1.17l1.46 1.46A5.5 5.5 0 0 1 17.5 11v.5H19a3 3 0 0 1 1.65 5.5l1.43 1.43A5 5 0 0 0 19.35 10.04ZM3 5.27l2.75 2.74A6 6 0 0 0 6 20h11.73l2 2L21 20.73 4.27 4 3 5.27ZM7.73 10l8 8H6a4 4 0 0 1 0-8h1.73Z"/></svg>',
    warn: '<svg viewBox="0 0 24 24"><path d="M1 21h22L12 2 1 21Zm12-3h-2v-2h2v2Zm0-4h-2v-4h2v4Z"/></svg>',
  };
  const LABEL = {
    ok: ["ok", "Salvo", "Tudo salvo na sua conta"],
    syncing: ["syncing", "Salvando...", "Sincronizando com a sua conta"],
    offline: ["off", "Sem internet", "As mudanças ficam guardadas aqui e sobem quando a internet voltar"],
    error: ["warn", "Erro ao salvar", "Clique pra ver"],
  };

  function renderAccount() {
    const btn = document.getElementById("accountBtn");
    if (!btn) return;
    btn.hidden = !configured || !user;
    if (btn.hidden) return;
    const [icon, label, title] = LABEL[status] || LABEL.ok;
    btn.className = `account-btn st-${status}`;
    btn.innerHTML = `${ICONS_SYNC[icon]}<span>${label}</span>`;
    btn.title = status === "error" && message ? `${title}\n${message}` : title;
  }

  function openAccountMenu(btn) {
    if (ctxMenu?.item === btn) { closeCtxMenu(); return; }
    closeCtxMenu();
    closeConfirm();
    const el = document.createElement("div");
    el.className = "ctx-menu account-menu";
    el.innerHTML = `
      <div class="account-head">
        <span class="account-avatar">${esc((user?.email || "?")[0].toUpperCase())}</span>
        <span class="account-mail">${esc(user?.email || "")}</span>
      </div>
      ${status === "error" && message ? `<div class="account-err">${esc(message)}</div>` : ""}
      ${missingFromBackup().length ? `<button type="button" data-acc="restore" class="accent"><svg viewBox="0 0 24 24"><path d="M13 3a9 9 0 0 0-9 9H1l4 4 4-4H6a7 7 0 1 1 2.05 4.95l-1.42 1.42A9 9 0 1 0 13 3Zm-1 5v5l4.25 2.52.77-1.28-3.52-2.09V8H12Z"/></svg><span>Recuperar projetos deste aparelho (${missingFromBackup().length})</span></button>` : ""}
      <button type="button" data-acc="sync">${ICONS_SYNC.syncing}<span>Sincronizar agora</span></button>
      <button type="button" data-acc="out" class="danger"><svg viewBox="0 0 24 24"><path d="M10 17v-3H3v-4h7V7l5 5-5 5Zm9 2V5h-7V3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7v-2h7Z"/></svg><span>Sair da conta</span></button>`;
    document.body.appendChild(el);
    const r = btn.getBoundingClientRect();
    el.style.top = `${r.bottom + 6}px`;
    el.style.left = `${Math.max(8, r.right - el.offsetWidth)}px`;
    btn.classList.add("ctx-open");
    ctxMenu = { el, item: btn };
    el.querySelector('[data-acc="restore"]')?.addEventListener("click", () => { closeCtxMenu(); restoreBackup(btn); });
    el.querySelector('[data-acc="sync"]').onclick = () => { closeCtxMenu(); sync(); };
    el.querySelector('[data-acc="out"]').onclick = () => { closeCtxMenu(); signOut(btn); };
  }

  /* ---------- Início ---------- */
  async function init() {
    const form = document.getElementById("authForm");
    form.addEventListener("submit", e => {
      e.preventDefault();
      signIn(document.getElementById("authEmail").value, document.getElementById("authPass").value);
    });
    document.getElementById("accountBtn").addEventListener("click", e => openAccountMenu(e.currentTarget));
    renderAccount();
    if (!configured) return;     // sem Supabase: o app funciona só neste navegador

    // Nunca entrou neste navegador: mostra o login antes de qualquer coisa
    const knownUser = localStorage.getItem(K.user);
    if (!knownUser) showAuth();

    try {
      await loadLib();
    } catch (e) {
      // Sem internet: quem já entrou antes usa a cópia daqui
      if (knownUser) { user = { id: knownUser, email: localStorage.getItem(K.email) || "" }; setStatus("offline"); }
      else showAuth("Sem internet. Conecte-se pra entrar.");
      window.addEventListener("online", () => location.reload(), { once: true });
      return;
    }
    createClient();
    const { data } = await sb.auth.getSession();
    if (data.session?.user) await afterLogin(data.session.user);
    else showAuth();

    setInterval(() => { if (!document.hidden) sync(); }, 30000);
    window.addEventListener("focus", () => { if (renderLater && !uiBusy()) applyLocal(); sync(); pullName(); });
    window.addEventListener("online", () => sync());
    window.addEventListener("beforeunload", e => {
      if (user && sb && hasPending()) { sync(); e.preventDefault(); e.returnValue = ""; }
    });
  }

  return {
    init,
    configured: () => configured,
    // Chamado pelo save(): sobe as mudanças daqui a pouco
    changed() {
      if (renderLater) setTimeout(() => { if (renderLater && !uiBusy()) applyLocal(); }, 0);
      if (user && sb && hasPending()) schedule();
    },
    status: () => status,
    saveName,
  };
})();
