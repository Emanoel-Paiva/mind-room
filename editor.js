/* =========================================================
   Editor de texto da descrição da tarefa
   - negrito, itálico, listas, tamanho do texto, links
   - o HTML é sempre "limpo" antes de salvar/mostrar (só tags seguras)
   ========================================================= */

const RTE_ICONS = {
  ul: '<svg viewBox="0 0 24 24"><path d="M4 6.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3ZM8 4h13v2H8V4Zm-4 9.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3ZM8 11h13v2H8v-2Zm-4 9.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3ZM8 18h13v2H8v-2Z"/></svg>',
  ol: '<svg viewBox="0 0 24 24"><path d="M3 3h2v5H4V4H3V3Zm5 1h13v2H8V4Zm-5 6.5h3v1l-2 2h2v1H3v-1l2-2H3v-1Zm5 .5h13v2H8v-2Zm0 7h13v2H8v-2Zm-5-1h3v4H3v-1h2v-.5H4v-1h1V18H3v-1Z"/></svg>',
};

/* ---------- Limpeza do HTML (evita scripts e estilos colados) ---------- */
const RTE_TAGS = {
  B: "b", STRONG: "b", I: "i", EM: "i", U: "u",
  UL: "ul", OL: "ol", LI: "li", BR: "br", DIV: "div", P: "div",
  A: "a", SPAN: "span", FONT: "span", H1: "span", H2: "span", H3: "span", H4: "span",
};
const RTE_DROP = new Set(["SCRIPT", "STYLE", "IFRAME", "OBJECT", "EMBED", "IMG", "SVG", "VIDEO", "AUDIO", "META", "LINK", "TITLE", "INPUT", "BUTTON", "SELECT", "TEXTAREA", "FORM"]);
const URL_RE = /(https?:\/\/[^\s<]+|www\.[^\s<]+)/g;

function sizeClass(n) {
  const tag = n.tagName;
  if (tag === "H1" || tag === "H2") return "t-xl";
  if (tag === "H3" || tag === "H4") return "t-lg";
  if (tag === "FONT") {
    const s = +n.getAttribute("size");
    if (!s || s === 3) return "";
    return s <= 2 ? "t-sm" : s <= 5 ? "t-lg" : "t-xl";
  }
  if (tag === "SPAN") return ["t-sm", "t-lg", "t-xl"].find(c => n.classList.contains(c)) || "";
  return "";
}

function safeHref(raw) {
  const u = (raw || "").trim();
  if (/^(https?:|mailto:)/i.test(u)) return u;
  if (/^www\./i.test(u)) return "https://" + u;
  return null;
}

// Texto solto: transforma URLs em links
function appendText(text, parent, inLink) {
  if (inLink) { parent.appendChild(document.createTextNode(text)); return; }
  let last = 0;
  text.replace(URL_RE, (match, _g, idx) => {
    let url = match;
    const trail = /[.,;:!?)\]]+$/.exec(url);          // tira pontuação do fim
    if (trail) url = url.slice(0, -trail[0].length);
    if (idx > last) parent.appendChild(document.createTextNode(text.slice(last, idx)));
    const a = document.createElement("a");
    a.href = safeHref(url);
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.textContent = url;
    parent.appendChild(a);
    last = idx + url.length;
    return match;
  });
  if (last < text.length) parent.appendChild(document.createTextNode(text.slice(last)));
}

function sanitizeHtml(html) {
  const tpl = document.createElement("template");
  tpl.innerHTML = html || "";
  const out = document.createElement("div");

  (function walk(node, parent, inLink) {
    for (const n of [...node.childNodes]) {
      if (n.nodeType === 3) { appendText(n.textContent, parent, inLink); continue; }
      if (n.nodeType !== 1 || RTE_DROP.has(n.tagName)) continue;
      const tag = RTE_TAGS[n.tagName];
      if (!tag) { walk(n, parent, inLink); continue; }            // tag desconhecida: fica só o conteúdo

      const el = document.createElement(tag);
      if (tag === "a") {
        const href = safeHref(n.getAttribute("href"));
        if (!href || inLink) { walk(n, parent, inLink); continue; }
        el.href = href;
        el.target = "_blank";
        el.rel = "noopener noreferrer";
      }
      if (tag === "span") {
        const cls = sizeClass(n);
        if (!cls) { walk(n, parent, inLink); continue; }
        el.className = cls;
      }
      parent.appendChild(el);
      walk(n, el, inLink || tag === "a");
    }
  })(tpl.content, out, false);

  return out.innerHTML;
}

function looksLikeHtml(s) { return /<\/?(div|br|ul|ol|li|b|i|u|a|span|p|strong|em)\b/i.test(s); }

// Descrições antigas eram texto puro: converte pra HTML
function descToHtml(d) {
  if (!d) return "";
  return sanitizeHtml(looksLikeHtml(d) ? d : esc(d).replace(/\n/g, "<br>"));
}

function htmlIsEmpty(html) {
  const div = document.createElement("div");
  div.innerHTML = html;
  return !div.textContent.replace(/ /g, " ").trim();
}

/* ---------- HTML do editor ---------- */
function editorHTML(t) {
  return `
    <div class="task-body editing" data-body="${t.id}">
      <div class="rte-toolbar">
        <button type="button" class="rte-btn" data-cmd="bold" title="Negrito (Ctrl+B)"><b>B</b></button>
        <button type="button" class="rte-btn" data-cmd="italic" title="Itálico (Ctrl+I)"><i>I</i></button>
        <span class="rte-sep"></span>
        <button type="button" class="rte-btn" data-cmd="insertUnorderedList" title="Lista com marcadores">${RTE_ICONS.ul}</button>
        <button type="button" class="rte-btn" data-cmd="insertOrderedList" title="Lista numerada">${RTE_ICONS.ol}</button>
        <span class="rte-sep"></span>
        <button type="button" class="rte-btn" data-cmd="smaller" title="Diminuir texto"><span class="rte-a sm">A</span>−</button>
        <button type="button" class="rte-btn" data-cmd="bigger" title="Aumentar texto"><span class="rte-a lg">A</span>+</button>
        <span class="rte-sep"></span>
        <button type="button" class="rte-btn" data-cmd="link" title="Link dentro do texto">${LINK_ICONS.link}</button>
        <span class="rte-sep"></span>
        <button type="button" class="rte-btn rte-attach" data-cmd="attach" title="Anexar um link na tarefa (fica destacado na aba Links)">${LINK_ICONS.clip}<span>Anexar link</span></button>
      </div>
      <div class="rte-attachbar" hidden>
        <input type="text" class="rte-attach-url" placeholder="Cole o link (https://...)" autocomplete="off">
        <input type="text" class="rte-attach-title" placeholder="Título (opcional)" autocomplete="off">
        <button type="button" class="btn-primary sm" data-cmd="attach-ok">Anexar</button>
        <button type="button" class="btn-ghost sm" data-cmd="attach-cancel">Cancelar</button>
      </div>
      <div class="rte-linkbar" hidden>
        <input type="text" class="rte-linkinput" placeholder="Cole o link (https://...)" autocomplete="off">
        <button type="button" class="btn-primary sm" data-cmd="link-ok">Inserir</button>
        <button type="button" class="btn-ghost sm" data-cmd="link-cancel">Cancelar</button>
      </div>
      <div class="rte rte-content" contenteditable="true" data-desc="${t.id}" data-placeholder="Escreva a descrição...">${descToHtml(t.description)}</div>
      <div class="att-slot">${attachmentsHTML(taskLinks(t.id), true)}</div>
      <div class="rte-foot">
        <span class="cr-desc-hint">Ctrl+Enter salva · Esc cancela</span>
        <button type="button" class="btn-ghost sm" data-cmd="cancel">Cancelar</button>
        <button type="button" class="btn-primary sm" data-cmd="save">Salvar</button>
      </div>
    </div>`;
}

/* ---------- Comandos ---------- */
const SIZE_STEPS = ["2", "3", "5", "6"];   // pequeno, normal, grande, título
let savedRange = null;

function currentSize(ed) {
  const sel = getSelection();
  if (!sel.rangeCount) return "3";
  let n = sel.getRangeAt(0).startContainer;
  if (n.nodeType === 3) n = n.parentNode;
  while (n && n !== ed) {
    if (n.tagName === "FONT" && n.getAttribute("size")) {
      const s = +n.getAttribute("size");
      return s <= 2 ? "2" : s === 3 ? "3" : s <= 5 ? "5" : "6";
    }
    if (n.classList?.contains("t-sm")) return "2";
    if (n.classList?.contains("t-lg")) return "5";
    if (n.classList?.contains("t-xl")) return "6";
    n = n.parentNode;
  }
  return "3";
}

function rteCommand(cmd, wrap) {
  const ed = wrap.querySelector(".rte");
  if (["bold", "italic", "insertUnorderedList", "insertOrderedList"].includes(cmd)) {
    ed.focus();
    document.execCommand(cmd);
    return;
  }
  if (cmd === "bigger" || cmd === "smaller") {
    ed.focus();
    const i = SIZE_STEPS.indexOf(currentSize(ed));
    const next = SIZE_STEPS[Math.max(0, Math.min(SIZE_STEPS.length - 1, i + (cmd === "bigger" ? 1 : -1)))];
    document.execCommand("fontSize", false, next);
    return;
  }
  if (cmd === "link") {
    const sel = getSelection();
    savedRange = sel.rangeCount && ed.contains(sel.getRangeAt(0).commonAncestorContainer) ? sel.getRangeAt(0).cloneRange() : null;
    const bar = wrap.querySelector(".rte-linkbar");
    bar.hidden = false;
    bar.querySelector("input").value = "";
    bar.querySelector("input").focus();
    return;
  }
  if (cmd === "link-ok") { insertLink(wrap); return; }
  if (cmd === "link-cancel") { hideLinkbar(wrap); return; }
  if (cmd === "attach") { showAttachbar(wrap); return; }
  if (cmd === "attach-ok") { attachLink(wrap); return; }
  if (cmd === "attach-cancel") { hideAttachbar(wrap); return; }
  if (cmd === "save") { finishEditDesc(true); return; }
  if (cmd === "cancel") { finishEditDesc(false); return; }
}

function hideLinkbar(wrap) {
  wrap.querySelector(".rte-linkbar").hidden = true;
  const ed = wrap.querySelector(".rte");
  ed.focus();
  if (savedRange) { const s = getSelection(); s.removeAllRanges(); s.addRange(savedRange); }
}

function insertLink(wrap) {
  const input = wrap.querySelector(".rte-linkinput");
  const url = normalizeUrl(input.value);
  if (!url) { input.focus(); toast("Esse link não parece válido"); return; }
  hideLinkbar(wrap);
  const sel = getSelection();
  if (!savedRange || savedRange.collapsed || !sel.toString()) {
    document.execCommand("insertHTML", false, `<a href="${esc(url)}">${esc(url)}</a>&nbsp;`);
  } else {
    document.execCommand("createLink", false, url);
  }
}

/* ---------- Anexar link na tarefa ---------- */
function showAttachbar(wrap) {
  const bar = wrap.querySelector(".rte-attachbar");
  bar.hidden = false;
  bar.querySelectorAll("input").forEach(i => (i.value = ""));
  bar.querySelector(".rte-attach-url").focus();
}

function hideAttachbar(wrap) {
  wrap.querySelector(".rte-attachbar").hidden = true;
  wrap.querySelector(".rte").focus();
}

function attachLink(wrap) {
  const bar = wrap.querySelector(".rte-attachbar");
  const urlInput = bar.querySelector(".rte-attach-url");
  const ok = addLink(urlInput.value, bar.querySelector(".rte-attach-title").value, wrap.dataset.body);
  if (!ok) { urlInput.focus(); return; }
  bar.hidden = true;
  refreshLinksUI();
  wrap.querySelector(".rte").focus();
}

// Colar: texto entra sem formatação estranha (imagens e arquivos não são guardados)
function rtePaste(e, ed) {
  const files = e.clipboardData?.files;
  const text = e.clipboardData?.getData("text/plain");
  if (files && files.length && !text) {
    e.preventDefault();
    toast("O Mind Room guarda só links, não imagens ou arquivos");
    return;
  }
  const html = e.clipboardData?.getData("text/html");
  e.preventDefault();
  if (html) document.execCommand("insertHTML", false, sanitizeHtml(html));
  else document.execCommand("insertText", false, e.clipboardData.getData("text/plain"));
}
