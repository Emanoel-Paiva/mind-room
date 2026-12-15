/* =========================================================
   Login e salvamento no Supabase
   - Com o Supabase configurado, a SUA CONTA é o único lugar dos dados.
     O navegador não guarda projetos, metas nem anotações: ao abrir, tudo vem da conta.
     Abrir em outro navegador ou aparelho nunca sobrescreve nem apaga nada.
   - Cada projeto é uma linha na tabela "projects" (só o dono enxerga, por causa do RLS).
     As metas diárias (__daily) e as anotações gerais (__notes) são linhas com id fixo.
   - Mudanças vão pra conta ~0,8 s depois de feitas. O que mudou em outro aparelho
     chega ao voltar pra aba e a cada 15 s.
   - Só é excluído da conta o que você excluiu clicando em excluir.
   ========================================================= */

const Sync = (() => {
  const LIB_URL = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
  const K = {
    user: "mindroom.sync.user",       // id da última conta que entrou neste navegador
    email: "mindroom.sync.email",
    backup: "mindroom.backup-local",  // (versões antigas) cópia dos projetos que estavam no navegador
    name: "mindroom.name.pending",    // nome mudado sem internet, ainda não foi pra conta
  };
  const configured = cloudMode();

  let sb = null, user = null;
  let status = "local", message = "";
  let loaded = false;                  // já carregou da conta?
  let timer = null, busy = false, again = false, renderLater = false;
  let serverSig = {};                  // id -> "assinatura" do que está na conta agora
  const deletedIds = new Set();        // você excluiu aqui e a exclusão ainda não foi pra conta

  function readJSON(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch (e) { return fallback; }
  }

  // "Assinatura" de um documento: muda sempre que qualquer coisa nele muda
  function sig(obj) {
    const s = JSON.stringify(obj);
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    return h.toString(36) + "." + s.length;
  }

  // Documentos especiais (linhas com id fixo na mesma tabela dos projetos)
  const SPECIAL = [
    { id: DAILY_ID, key: DAILY_KEY, get: () => daily, empty: emptyDaily, migrate: migrateDaily, set: d => Daily.replace(d) },
    { id: NOTES_ID, key: NOTES_KEY, get: () => notesDoc, empty: emptyNotes, migrate: migrateNotes, set: d => Notes.replace(d) },
  ];
  const SPECIAL_IDS = SPECIAL.map(s => s.id);
  // Tudo que vai pra conta (os especiais só depois de terem algo, pra nunca subir "vazio")
  const docs = () => [...projects, ...SPECIAL.map(s => s.get()).filter(d => d.updatedAt || serverSig[d.id])];
  const isDirty = d => sig(d) !== serverSig[d.id];
  const hasPending = () => loaded && (docs().some(isDirty) || deletedIds.size > 0);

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

  /* ---------- Telas: login e carregando ---------- */
  function showAuth(msg = "") {
    hideLoading();
    const el = document.getElementById("authScreen");
    el.hidden = false;
    document.getElementById("authMsg").textContent = msg;
    document.getElementById("authMsg").className = "auth-msg" + (msg ? " show" : "");
    const email = document.getElementById("authEmail");
    if (!email.value) email.value = localStorage.getItem(K.email) || "";
    (email.value ? document.getElementById("authPass") : email).focus();
  }
  function hideAuth() { document.getElementById("authScreen").hidden = true; }

  function showLoading(msg = "Carregando seus projetos...", retry = false) {
    const el = document.getElementById("loadScreen");
    el.hidden = false;
    document.getElementById("loadMsg").textContent = msg;
    el.classList.toggle("is-error", retry);
  }
  function hideLoading() { document.getElementById("loadScreen").hidden = true; }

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
    localStorage.setItem(K.user, u.id);
    hideAuth();
    renderAccount();
    await firstLoad();
    pullName();
  }

  // Abre o app só depois de carregar tudo da conta (tenta de novo sozinho se cair a internet)
  async function firstLoad() {
    showLoading();
    for (let attempt = 0; !loaded; attempt++) {
      try {
        await pull(true);
        loaded = true;
      } catch (e) {
        console.warn("Carregar:", e);
        if (/jwt|token|auth/i.test(e?.message || "")) { showAuth("Sua sessão expirou. Entre de novo."); return; }
        showLoading(navigator.onLine ? "Não deu pra carregar seus projetos. Tentando de novo..." : "Sem internet. O Mind Room precisa de internet pra abrir seus projetos. Tentando de novo...", true);
        await new Promise(r => setTimeout(r, Math.min(15000, 3000 + attempt * 2000)));
      }
    }
    hideLoading();
    setStatus("ok");
    if (!getProject(state.selectedId)) state.selectedId = byRecent(projects)[0]?.id || null;
    render();
    Daily.render();
    await push().catch(() => {});      // sobe as metas/anotações antigas deste navegador, se a conta não tinha
    const n = leftovers().length;
    if (n) setTimeout(() => toast(`Achei ${n} projeto${n === 1 ? "" : "s"} antigo${n === 1 ? "" : "s"} neste navegador que não ${n === 1 ? "está" : "estão"} na sua conta. Recupere pelo botão "Salvo", no alto.`), 600);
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
      [K.user, K.email, K.name, NAME_KEY].forEach(k => localStorage.removeItem(k));
      location.reload();
    };
    if (hasPending()) {
      askConfirm(anchor, "Sair mesmo assim?", "Tem mudança que ainda não foi pra sua conta (sem internet?). Ela vai se perder.", doIt);
    } else doIt();
  }

  /* ---------- Seu nome (fica nos dados da conta, não na tabela) ---------- */
  async function saveName(name) {
    if (!user || !sb) return;
    localStorage.setItem(K.name, "1");
    try {
      const { error } = await sb.auth.updateUser({ data: { name: name || null } });
      if (error) throw error;
      localStorage.removeItem(K.name);
    } catch (e) { console.warn("Nome:", e); }   // tenta de novo na próxima vez
  }

  async function pullName() {
    if (!user || !sb) return;
    if (localStorage.getItem(K.name)) return saveName(localStorage.getItem(NAME_KEY) || "");
    try {
      const { data, error } = await sb.auth.getUser();
      if (error || !data?.user) return;
      const remote = data.user.user_metadata?.name || "";
      const local = localStorage.getItem(NAME_KEY) || "";
      if (remote !== local) {
        if (remote) localStorage.setItem(NAME_KEY, remote); else localStorage.removeItem(NAME_KEY);
        renderGreeting();
      }
    } catch (e) {}
  }

  /* ---------- Conversa com a conta ---------- */
  function schedule(ms = 800) {
    if (!user || !loaded) return;
    clearTimeout(timer);
    timer = setTimeout(() => sync().catch(() => {}), ms);
  }

  // Sobe o que mudou aqui e depois busca o que mudou em outro lugar
  async function sync() {
    if (!user || !sb || !loaded) return;
    if (busy) { again = true; return; }
    busy = true;
    setStatus("syncing");
    try {
      await push();
      const changed = await pull(false);
      if (changed) applyServer();
      setStatus(hasPending() ? "syncing" : "ok");
      if (hasPending()) again = true;
    } catch (e) {
      console.warn("Sync:", e);
      if (!navigator.onLine || /fetch|network/i.test(e?.message || "")) setStatus("offline");
      else if (/jwt|token|auth/i.test(e?.message || "")) { setStatus("error", "Sua sessão expirou. Entre de novo."); showAuth("Sua sessão expirou. Entre de novo."); }
      else setStatus("error", e?.message || "Erro desconhecido");
      clearTimeout(timer);
      timer = setTimeout(() => sync().catch(() => {}), 5000);   // tenta de novo
    } finally {
      busy = false;
      if (again) { again = false; schedule(300); }
    }
  }

  // Busca tudo da conta. A conta manda; só o que você mudou aqui e ainda não subiu é mantido.
  async function pull(first) {
    const { data: rows, error } = await sb.from("projects").select("id, data, updated_at, deleted");
    if (error) throw error;
    let changed = false;
    const live = new Map((rows || []).filter(r => !r.deleted && r.data).map(r => [r.id, r]));

    // Projetos
    const next = [];
    for (const [id, r] of live) {
      if (SPECIAL_IDS.includes(id) || deletedIds.has(id)) continue;
      const local = projects.find(p => p.id === id);
      if (local && isDirty(local)) { next.push(local); continue; }    // mudança daqui ainda não subiu
      const p = migrate(r.data);
      serverSig[id] = sig(p);
      if (!local || sig(local) !== serverSig[id]) changed = true;
      next.push(p);
    }
    for (const p of projects) {
      if (live.has(p.id) || SPECIAL_IDS.includes(p.id)) continue;
      if (serverSig[p.id] === undefined) next.push(p);                // criado aqui, ainda não subiu
      else { delete serverSig[p.id]; changed = true; }                // excluído em outro aparelho
    }
    projects = next;

    // Metas diárias e anotações gerais
    for (const s of SPECIAL) {
      const r = live.get(s.id);
      if (!r) {
        // A conta ainda não tem: no primeiro carregamento, aproveita o que este navegador tinha
        if (first) {
          const old = s.migrate(readJSON(s.key, null));
          if (old.updatedAt) { s.set(old); changed = true; }
        }
        continue;
      }
      const local = s.get();
      if (!first && (local.updatedAt || serverSig[s.id]) && isDirty(local)) continue;
      const d = s.migrate(r.data);
      serverSig[s.id] = sig(d);
      if (sig(local) !== serverSig[s.id]) { s.set(d); changed = true; }
    }
    return changed;
  }

  async function push() {
    const now = Date.now();
    const up = docs().filter(isDirty).map(d => ({ s: sig(d), row: {
      user_id: user.id, id: d.id, data: JSON.parse(JSON.stringify(d)), updated_at: d.updatedAt || now, deleted: false,
    } }));
    const gone = [...deletedIds];
    const rows = [...up.map(u => u.row), ...gone.map(id => ({ user_id: user.id, id, data: null, updated_at: now, deleted: true }))];
    if (!rows.length) return;

    const { error } = await sb.from("projects").upsert(rows, { onConflict: "user_id,id" });
    if (error) throw error;
    up.forEach(u => (serverSig[u.row.id] = u.s));
    gone.forEach(id => { delete serverSig[id]; deletedIds.delete(id); });
  }

  // Você está no meio de alguma edição? (aí a tela só é redesenhada depois)
  const uiBusy = () => !!(state.editingDesc || state.editingProjDesc || state.composerOpen || state.linkFormOpen || Daily.busy() || Notes.busy() ||
    !document.getElementById("modal").hidden || popConfirm);

  // Mostra na tela o que veio da conta (espera se você estiver digitando)
  function applyServer() {
    if (uiBusy()) { renderLater = true; return; }
    renderLater = false;
    if (!getProject(state.selectedId)) {
      state.selectedId = byRecent(projects)[0]?.id || null;
      if (!state.selectedId) state.view = "home";
    }
    render();
    Daily.render();
  }

  /* ---------- Projetos que ficaram em navegadores (versões antigas) ---------- */
  // Projetos de exemplo (os que apareciam num navegador novo) não contam
  const EXAMPLES = ["Site do portfólio", "Estudar JavaScript", "App de finanças"];
  const isExample = p => EXAMPLES.includes(p?.name);

  function leftovers() {
    if (!loaded) return [];
    const byId = new Map();
    [readJSON(STORAGE_KEY, []), readJSON(K.backup, [])].forEach(list => {
      (Array.isArray(list) ? list : []).forEach(p => {
        if (!p?.id || !p.name || isExample(p) || SPECIAL_IDS.includes(p.id)) return;
        const prev = byId.get(p.id);
        if (!prev || (p.updatedAt || 0) > (prev.updatedAt || 0)) byId.set(p.id, p);
      });
    });
    return [...byId.values()].filter(p => !projects.some(x => x.id === p.id));
  }

  function forgetLeftovers(ids) {
    [STORAGE_KEY, K.backup].forEach(key => {
      const list = readJSON(key, null);
      if (!Array.isArray(list)) return;
      const rest = list.filter(p => !ids.includes(p?.id));
      if (rest.length) localStorage.setItem(key, JSON.stringify(rest)); else localStorage.removeItem(key);
    });
  }

  function restoreLeftovers(anchor) {
    const list = leftovers();
    if (!list.length) return;
    closeConfirm();
    const pop = document.createElement("div");
    pop.className = "confirm-pop restore-pop";
    pop.innerHTML = `
      <div class="confirm-title">Recuperar ${list.length} projeto${list.length === 1 ? "" : "s"} deste navegador?</div>
      <div class="confirm-detail">Ficaram guardados aqui por uma versão antiga do app e não estão na sua conta. Eles vão pra sua conta; nada do que já está nela é apagado.</div>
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
      const back = leftovers().map(p => { p = migrate(JSON.parse(JSON.stringify(p))); touch(p); return p; });
      projects.push(...back);
      forgetLeftovers(back.map(p => p.id));
      save();
      render();
      toast(`${back.length} projeto${back.length === 1 ? " recuperado" : "s recuperados"} e enviado${back.length === 1 ? "" : "s"} pra sua conta`);
    };
  }

  /* ---------- Cópia de segurança em arquivo (.json) ---------- */
  function exportCopy() {
    const data = { mindroom: "copia", exportedAt: new Date().toISOString(), projects, daily, notes: notesDoc };
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: "application/json" }));
    a.download = `mind-room-copia-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  // Junta os projetos do arquivo com os da conta: só acrescenta, nunca apaga nem troca nada
  function importCopy(anchor) {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json,application/json";
    input.onchange = async () => {
      const file = input.files[0];
      if (!file) return;
      let list;
      try {
        const data = JSON.parse(await file.text());
        list = (Array.isArray(data) ? data : data.projects || []).filter(p => p && p.id && p.name && !SPECIAL_IDS.includes(p.id));
      } catch (e) { toast("Esse arquivo não é uma cópia do Mind Room"); return; }
      const novos = list.filter(p => !projects.some(x => x.id === p.id));
      if (!novos.length) { toast(list.length ? "Todos os projetos desse arquivo já estão na sua conta" : "Nenhum projeto nesse arquivo"); return; }
      closeConfirm();
      const pop = document.createElement("div");
      pop.className = "confirm-pop restore-pop";
      pop.innerHTML = `
        <div class="confirm-title">Importar ${novos.length} projeto${novos.length === 1 ? "" : "s"}?</div>
        <div class="confirm-detail">Eles vão pra sua conta. Nada do que já está nela é apagado ou trocado.</div>
        <ul class="restore-list">${novos.map(p => `<li>${esc(p.name)} <span>${(p.tasks || []).length} tarefa${(p.tasks || []).length === 1 ? "" : "s"}</span></li>`).join("")}</ul>
        <div class="confirm-actions">
          <button type="button" class="confirm-no">Cancelar</button>
          <button type="button" class="confirm-save">Importar</button>
        </div>`;
      placePop(pop, anchor);
      anchor.classList.add("confirming");
      popConfirm = { pop, anchor };
      pop.querySelector(".confirm-no").onclick = closeConfirm;
      pop.querySelector(".confirm-save").onclick = () => {
        closeConfirm();
        const back = novos.map(p => { p = migrate(JSON.parse(JSON.stringify(p))); touch(p); return p; });
        projects.push(...back);
        save();
        render();
        toast(`${back.length} projeto${back.length === 1 ? " importado" : "s importados"} pra sua conta`);
      };
    };
    input.click();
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
    syncing: ["syncing", "Salvando...", "Salvando na sua conta"],
    offline: ["off", "Sem internet", "Sem internet: o que você mudar agora ainda NÃO foi salvo. Não feche a aba; salva sozinho quando a internet voltar"],
    error: ["warn", "Erro ao salvar", "Clique pra ver"],
  };

  function renderAccount() {
    const btn = document.getElementById("accountBtn");
    if (!btn) return;
    btn.hidden = !configured || !user;
    if (btn.hidden) return;
    const [icon, label, title] = LABEL[status] || LABEL.ok;
    const n = leftovers().length;
    btn.className = `account-btn st-${status} ${n ? "has-alert" : ""}`;
    btn.innerHTML = `${ICONS_SYNC[icon]}<span>${label}</span>${n ? `<i class="account-dot" title="Projetos antigos pra recuperar"></i>` : ""}`;
    btn.title = status === "error" && message ? `${title}\n${message}` : title;
  }

  function openAccountMenu(btn) {
    if (ctxMenu?.item === btn) { closeCtxMenu(); return; }
    closeCtxMenu();
    closeConfirm();
    const n = leftovers().length;
    const el = document.createElement("div");
    el.className = "ctx-menu account-menu";
    el.innerHTML = `
      <div class="account-head">
        <span class="account-avatar">${esc((user?.email || "?")[0].toUpperCase())}</span>
        <span class="account-mail">${esc(user?.email || "")}</span>
      </div>
      ${status === "error" && message ? `<div class="account-err">${esc(message)}</div>` : ""}
      ${n ? `<button type="button" data-acc="restore" class="accent"><svg viewBox="0 0 24 24"><path d="M13 3a9 9 0 0 0-9 9H1l4 4 4-4H6a7 7 0 1 1 2.05 4.95l-1.42 1.42A9 9 0 1 0 13 3Zm-1 5v5l4.25 2.52.77-1.28-3.52-2.09V8H12Z"/></svg><span>Recuperar projetos deste navegador (${n})</span></button>` : ""}
      <button type="button" data-acc="sync">${ICONS_SYNC.syncing}<span>Atualizar agora</span></button>
      <button type="button" data-acc="export"><svg viewBox="0 0 24 24"><path d="M5 20h14v-2H5v2Zm7-18-5.5 5.5 1.42 1.42L11 5.83V16h2V5.83l3.08 3.09 1.42-1.42L12 2Z"/></svg><span>Baixar cópia de segurança</span></button>
      <button type="button" data-acc="import"><svg viewBox="0 0 24 24"><path d="M5 20h14v-2H5v2Zm7-4 5.5-5.5-1.42-1.42L13 12.17V2h-2v10.17L7.92 9.08 6.5 10.5 12 16Z"/></svg><span>Importar cópia de segurança</span></button>
      <button type="button" data-acc="out" class="danger"><svg viewBox="0 0 24 24"><path d="M10 17v-3H3v-4h7V7l5 5-5 5Zm9 2V5h-7V3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7v-2h7Z"/></svg><span>Sair da conta</span></button>`;
    document.body.appendChild(el);
    const r = btn.getBoundingClientRect();
    el.style.top = `${r.bottom + 6}px`;
    el.style.left = `${Math.max(8, r.right - el.offsetWidth)}px`;
    btn.classList.add("ctx-open");
    ctxMenu = { el, item: btn };
    el.querySelector('[data-acc="restore"]')?.addEventListener("click", () => { closeCtxMenu(); restoreLeftovers(btn); });
    el.querySelector('[data-acc="sync"]').onclick = () => { closeCtxMenu(); sync(); };
    el.querySelector('[data-acc="export"]').onclick = () => { closeCtxMenu(); exportCopy(); };
    el.querySelector('[data-acc="import"]').onclick = () => { closeCtxMenu(); importCopy(btn); };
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

    showLoading();
    for (let attempt = 0; ; attempt++) {
      try { await loadLib(); break; }
      catch (e) {
        showLoading("Sem internet. O Mind Room precisa de internet pra abrir seus projetos. Tentando de novo...", true);
        await new Promise(r => setTimeout(r, Math.min(15000, 3000 + attempt * 2000)));
      }
    }
    createClient();
    const { data } = await sb.auth.getSession();
    if (data.session?.user) await afterLogin(data.session.user);
    else showAuth();

    setInterval(() => { if (!document.hidden) sync(); }, 15000);
    window.addEventListener("focus", () => { if (renderLater && !uiBusy()) applyServer(); sync(); pullName(); });
    window.addEventListener("online", () => sync());
    window.addEventListener("beforeunload", e => {
      if (user && sb && hasPending()) { sync(); e.preventDefault(); e.returnValue = ""; }
    });
  }

  return {
    init,
    configured: () => configured,
    // Chamado pelo save(): manda as mudanças pra conta daqui a pouco
    changed() {
      if (renderLater) setTimeout(() => { if (renderLater && !uiBusy()) applyServer(); }, 0);
      if (user && sb && loaded) schedule();
    },
    // Chamado ao excluir um projeto: só assim algo é excluído da conta
    deleted(id) { if (configured) { deletedIds.add(id); forgetLeftovers([id]); } },
    status: () => status,
    saveName,
  };
})();
