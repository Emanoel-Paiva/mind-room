/* =========================================================
   Conjunto de ícones ilustrados (contorno escuro + cor chapada)
   Desenhos originais em SVG, 64x64.
   Para usar num projeto: valor "i:<id>" (ex.: "i:rocket").
   ========================================================= */

const INK = "#1e2433";

// brilhinhos decorativos
const sp = (x, y, s = 3, c = "#ffd166") =>
  `<path d="M${x} ${y - s}Q${x} ${y} ${x + s} ${y}Q${x} ${y} ${x} ${y + s}Q${x} ${y} ${x - s} ${y}Q${x} ${y} ${x} ${y - s}Z" fill="${c}" stroke="none"/>`;
const dot = (x, y, c = "#ff8fab") => `<circle cx="${x}" cy="${y}" r="1.8" fill="${c}" stroke="none"/>`;

const ICON_SET = [
  /* ---------- Trabalho ---------- */
  { id: "rocket", cat: "Trabalho", name: "Foguete", tags: "lançamento startup inicio projeto", body: `
    <path d="M32 6c9 6 13 16 11 30H21C19 22 23 12 32 6Z" fill="#f1f3f9"/>
    <path d="M32 6c4 2.7 7 6.3 8.8 10.5H23.2C25 12.3 28 8.7 32 6Z" fill="#ff6b6b"/>
    <circle cx="32" cy="25" r="5" fill="#4cc9f0"/>
    <path d="M21 30l-8 8v8l9-5Z" fill="#ff6b6b"/><path d="M43 30l8 8v8l-9-5Z" fill="#ff6b6b"/>
    <path d="M26 36h12l-2 6h-8Z" fill="#cfd6e4"/>
    <path d="M28 42c0 6 4 12 4 12s4-6 4-12Z" fill="#ffa94d"/>
    ${sp(12, 14)}${sp(52, 22, 2.5, "#4cc9f0")}${dot(50, 10)}` },

  { id: "target", cat: "Trabalho", name: "Alvo", tags: "meta objetivo foco", body: `
    <circle cx="30" cy="34" r="22" fill="#ff6b6b"/>
    <circle cx="30" cy="34" r="15" fill="#f1f3f9"/>
    <circle cx="30" cy="34" r="8" fill="#ff6b6b"/>
    <path d="M30 34 52 12"/>
    <path d="M49 15l1-8 7-3-3 7Z" fill="#ffd166"/>
    ${sp(9, 9)}${dot(56, 30, "#4cc9f0")}` },

  { id: "calendar", cat: "Trabalho", name: "Calendário", tags: "agenda data prazo planejamento", body: `
    <rect x="9" y="12" width="46" height="42" rx="6" fill="#f1f3f9"/>
    <path d="M9 18a6 6 0 0 1 6-6h34a6 6 0 0 1 6 6v8H9Z" fill="#ff6b6b"/>
    <path d="M20 7v9M44 7v9"/>
    <circle cx="32" cy="40" r="9" fill="#6bd49b"/>
    <path d="M28 40l3 3 5-6"/>` },

  { id: "clipboard", cat: "Trabalho", name: "Checklist", tags: "tarefas lista prancheta", body: `
    <rect x="12" y="10" width="40" height="48" rx="5" fill="#ffd166"/>
    <rect x="18" y="16" width="28" height="36" rx="2" fill="#f1f3f9"/>
    <rect x="24" y="6" width="16" height="9" rx="3" fill="#cfd6e4"/>
    <path d="M23 26l2 2 4-4M33 26h8M23 36l2 2 4-4M33 36h8M23 46h3M33 46h8"/>` },

  { id: "briefcase", cat: "Trabalho", name: "Maleta", tags: "trabalho emprego negocio cliente", body: `
    <path d="M24 18v-5a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v5"/>
    <rect x="8" y="18" width="48" height="36" rx="5" fill="#c68b59"/>
    <path d="M8 30c8 4 16 6 24 6s16-2 24-6"/>
    <rect x="28" y="32" width="8" height="8" rx="2" fill="#ffd166"/>
    ${sp(56, 10, 3, "#4cc9f0")}` },

  { id: "chart", cat: "Trabalho", name: "Gráfico", tags: "crescimento resultado dados metricas", body: `
    <path d="M8 8v48h48"/>
    <rect x="15" y="36" width="8" height="16" rx="1.5" fill="#4cc9f0"/>
    <rect x="28" y="28" width="8" height="24" rx="1.5" fill="#ffd166"/>
    <rect x="41" y="18" width="8" height="34" rx="1.5" fill="#ff6b6b"/>
    <path d="M14 26l12-10 8 6 16-14"/><path d="M42 8h8v8"/>` },

  { id: "bulb", cat: "Trabalho", name: "Ideia", tags: "lampada criatividade insight", body: `
    <path d="M32 8a16 16 0 0 0-9 29c2 1.5 3 4 3 6v2h12v-2c0-2 1-4.5 3-6A16 16 0 0 0 32 8Z" fill="#ffd166"/>
    <rect x="26" y="45" width="12" height="7" rx="2" fill="#cfd6e4"/>
    <path d="M29 56h6M28 32l4-6 4 6"/>
    <path d="M5 22h4M55 22h4M11 7l3 3M53 7l-3 3"/>` },

  { id: "trophy", cat: "Trabalho", name: "Troféu", tags: "conquista vitoria premio", body: `
    <path d="M20 8h24v14a12 12 0 0 1-24 0Z" fill="#ffd166"/>
    <path d="M20 12h-7v4a8 8 0 0 0 8 8M44 12h7v4a8 8 0 0 1-8 8"/>
    <path d="M28 34h8v8h-8Z" fill="#ffa94d"/>
    <rect x="20" y="42" width="24" height="12" rx="2" fill="#c68b59"/>
    <path d="M27 48h10"/>
    ${sp(32, 19, 5, "#fff8e1")}${sp(8, 40, 3, "#4cc9f0")}${dot(56, 40)}` },

  { id: "chat", cat: "Trabalho", name: "Conversa", tags: "comunicacao reuniao mensagem equipe", body: `
    <path d="M48 24h8a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4h-2v6l-7-6H30a4 4 0 0 1-4-4v-2Z" fill="#ffd166"/>
    <path d="M8 10h32a4 4 0 0 1 4 4v16a4 4 0 0 1-4 4H20l-8 7v-7H8a4 4 0 0 1-4-4V14a4 4 0 0 1 4-4Z" fill="#4cc9f0"/>
    <path d="M12 20h20M12 26h12"/>` },

  /* ---------- Estudo ---------- */
  { id: "book", cat: "Estudo", name: "Livro", tags: "leitura estudo aula curso", body: `
    <path d="M32 16c-6-5-15-6-24-4v38c9-2 18-1 24 4Z" fill="#4cc9f0"/>
    <path d="M32 16c6-5 15-6 24-4v38c-9-2-18-1-24 4Z" fill="#f1f3f9"/>
    <path d="M32 16v38"/>
    <path d="M38 22c4-2 9-2 12-1.5M38 30c4-2 9-2 12-1.5M38 38c4-2 9-2 12-1.5"/>
    ${sp(12, 6, 3)}` },

  { id: "cap", cat: "Estudo", name: "Formatura", tags: "faculdade escola diploma universidade", body: `
    <path d="M16 30v12c0 4 7 8 16 8s16-4 16-8V30Z" fill="#4361ee"/>
    <path d="M4 24 32 12l28 12-28 12Z" fill="#4361ee"/>
    <path d="M52 27v14"/>
    <circle cx="52" cy="44" r="3" fill="#ffd166"/>
    ${sp(10, 44, 3, "#ffd166")}` },

  { id: "pencil", cat: "Estudo", name: "Lápis", tags: "escrever anotar desenho", body: `
    <path d="M14 38 44 8l12 12-30 30Z" fill="#ffd166"/>
    <path d="M44 8l4-4 12 12-4 4Z" fill="#ff8fab"/>
    <path d="M14 38 26 50 10 54Z" fill="#ffd8b1"/>
    <path d="M10 54l3-8 5 5Z" fill="${INK}"/>
    <path d="M38 14 50 26"/>` },

  { id: "backpack", cat: "Estudo", name: "Mochila", tags: "escola material aula", body: `
    <path d="M24 14v-3a8 8 0 0 1 16 0v3"/>
    <rect x="12" y="14" width="40" height="44" rx="12" fill="#ff6b6b"/>
    <rect x="20" y="36" width="24" height="16" rx="4" fill="#ffa94d"/>
    <path d="M20 42h24M30 42v4h4v-4M22 24h20"/>` },

  /* ---------- Tecnologia ---------- */
  { id: "laptop", cat: "Tecnologia", name: "Notebook", tags: "codigo programacao computador dev", body: `
    <rect x="12" y="12" width="40" height="28" rx="3" fill="#4361ee"/>
    <rect x="16" y="16" width="32" height="20" rx="1.5" fill="#2b3a67"/>
    <path d="M27 22l-4 4 4 4M37 22l4 4-4 4M33 21l-2 10" stroke="#6bd49b"/>
    <path d="M12 40h40l6 8H6Z" fill="#cfd6e4"/>
    ${sp(58, 10, 3, "#4cc9f0")}` },

  { id: "browser", cat: "Tecnologia", name: "Site", tags: "web pagina internet navegador", body: `
    <rect x="6" y="10" width="52" height="44" rx="5" fill="#f1f3f9"/>
    <path d="M6 15a5 5 0 0 1 5-5h42a5 5 0 0 1 5 5v5H6Z" fill="#b197fc"/>
    <circle cx="13" cy="15" r="1.4" fill="${INK}"/><circle cx="19" cy="15" r="1.4" fill="${INK}"/>
    <rect x="12" y="26" width="18" height="22" rx="2" fill="#4cc9f0"/>
    <path d="M36 28h16M36 34h16M36 40h10"/>` },

  { id: "gamepad", cat: "Tecnologia", name: "Jogo", tags: "game videogame controle diversao", body: `
    <path d="M18 18h28c7 0 12 6 12 14l1 10c1 7-6 11-11 6l-6-6H22l-6 6c-5 5-12 1-11-6l1-10c0-8 5-14 12-14Z" fill="#b197fc"/>
    <path d="M18 26v10M13 31h10"/>
    <circle cx="42" cy="28" r="2.8" fill="#ff6b6b"/><circle cx="48" cy="34" r="2.8" fill="#4cc9f0"/>
    ${sp(8, 8)}` },

  { id: "robot", cat: "Tecnologia", name: "Robô", tags: "ia automacao bot inteligencia", body: `
    <path d="M32 14V8"/><circle cx="32" cy="6" r="3" fill="#ff6b6b"/>
    <rect x="22" y="44" width="20" height="12" rx="3" fill="#4361ee"/>
    <rect x="12" y="14" width="40" height="32" rx="8" fill="#cfd6e4"/>
    <rect x="18" y="20" width="28" height="16" rx="6" fill="#2b3a67"/>
    <circle cx="26" cy="28" r="3" fill="#4cc9f0" stroke="none"/><circle cx="38" cy="28" r="3" fill="#4cc9f0" stroke="none"/>
    <path d="M8 26v10M56 26v10M28 41h8"/>` },

  /* ---------- Criativo ---------- */
  { id: "palette", cat: "Criativo", name: "Paleta", tags: "arte design pintura cores", body: `
    <path d="M32 6C17 6 6 16 6 30s11 26 24 26c4 0 6-3 4-6-2-4 1-8 5-8h7c7 0 12-5 12-11C58 17 46 6 32 6Z" fill="#ffd8b1"/>
    <circle cx="20" cy="26" r="4" fill="#ff6b6b"/><circle cx="30" cy="16" r="4" fill="#ffd166"/>
    <circle cx="43" cy="19" r="4" fill="#4cc9f0"/><circle cx="18" cy="40" r="4" fill="#6bd49b"/>` },

  { id: "camera", cat: "Criativo", name: "Câmera", tags: "foto fotografia video gravacao", body: `
    <path d="M22 18l4-7h12l4 7Z" fill="#cfd6e4"/>
    <rect x="6" y="18" width="52" height="36" rx="6" fill="#4361ee"/>
    <circle cx="32" cy="36" r="11" fill="#f1f3f9"/><circle cx="32" cy="36" r="6" fill="#4cc9f0"/>
    <circle cx="49" cy="26" r="2" fill="#ffd166"/>` },

  { id: "headphones", cat: "Criativo", name: "Música", tags: "fone audio podcast som", body: `
    <path d="M10 40v-8a22 22 0 0 1 44 0v8"/>
    <rect x="6" y="36" width="12" height="20" rx="5" fill="#ff8fab"/>
    <rect x="46" y="36" width="12" height="20" rx="5" fill="#ff8fab"/>
    ${sp(32, 44, 4, "#ffd166")}${dot(26, 52, "#4cc9f0")}` },

  { id: "video", cat: "Criativo", name: "Vídeo", tags: "youtube canal reels play edicao", body: `
    <rect x="6" y="12" width="52" height="36" rx="6" fill="#ff6b6b"/>
    <path d="M27 22v16l13-8Z" fill="#f1f3f9"/>
    <path d="M22 56h20M32 48v8"/>` },

  { id: "star", cat: "Criativo", name: "Estrela", tags: "favorito destaque especial", body: `
    <path d="M32 6l7.6 15.5 17 2.5-12.3 12 2.9 17L32 45l-15.2 8 2.9-17L7.4 24l17-2.5Z" fill="#ffd166"/>
    ${sp(54, 8, 3, "#ff8fab")}${dot(8, 50, "#4cc9f0")}` },

  /* ---------- Vida ---------- */
  { id: "heart", cat: "Vida", name: "Coração", tags: "amor saude pessoal", body: `
    <path d="M32 54S8 40 8 23a12 12 0 0 1 24-4 12 12 0 0 1 24 4c0 17-24 31-24 31Z" fill="#ff6b6b"/>
    <path d="M16 22a6 6 0 0 1 5-5" stroke="#fff"/>
    ${sp(56, 8, 3, "#ffd166")}` },

  { id: "dumbbell", cat: "Vida", name: "Academia", tags: "treino exercicio saude fitness", body: `
    <rect x="18" y="29" width="28" height="6" rx="2" fill="#cfd6e4"/>
    <rect x="10" y="20" width="8" height="24" rx="2" fill="#4361ee"/>
    <rect x="46" y="20" width="8" height="24" rx="2" fill="#4361ee"/>
    <rect x="4" y="25" width="6" height="14" rx="2" fill="#4cc9f0"/>
    <rect x="54" y="25" width="6" height="14" rx="2" fill="#4cc9f0"/>` },

  { id: "coffee", cat: "Vida", name: "Café", tags: "pausa rotina manha", body: `
    <path d="M12 24h34v16a14 14 0 0 1-14 14h-6a14 14 0 0 1-14-14Z" fill="#c68b59"/>
    <path d="M46 28h4a6 6 0 0 1 0 12h-5"/>
    <path d="M22 8c-2 3 2 5 0 9M30 6c-2 3 2 5 0 9M38 8c-2 3 2 5 0 9M8 58h40"/>` },

  { id: "plant", cat: "Vida", name: "Planta", tags: "crescer natureza habito", body: `
    <path d="M18 38h28l-4 18H22Z" fill="#ffa94d"/>
    <path d="M16 34h32v6H16Z" fill="#c68b59"/>
    <path d="M32 34V18"/>
    <path d="M32 22c-2-8-10-12-18-10 0 8 8 12 18 10Z" fill="#6bd49b"/>
    <path d="M32 18c2-8 10-12 18-10 0 8-8 12-18 10Z" fill="#6bd49b"/>` },

  { id: "money", cat: "Vida", name: "Dinheiro", tags: "financas grana economia orcamento", body: `
    <rect x="6" y="16" width="40" height="24" rx="4" fill="#6bd49b"/>
    <circle cx="26" cy="28" r="6" fill="#f1f3f9"/>
    <circle cx="44" cy="42" r="14" fill="#ffd166"/>
    <path d="M44 34v16M48 37h-6a3 3 0 0 0 0 6h4a3 3 0 0 1 0 6h-6"/>` },

  { id: "house", cat: "Vida", name: "Casa", tags: "lar reforma mudanca", body: `
    <path d="M14 26v28h36V26L32 11Z" fill="#f1f3f9"/>
    <path d="M8 30 32 10l24 20-4 3-20-16-20 16Z" fill="#ff6b6b"/>
    <rect x="27" y="38" width="10" height="16" rx="1" fill="#c68b59"/>
    <rect x="18" y="31" width="7" height="7" fill="#4cc9f0"/><rect x="39" y="31" width="7" height="7" fill="#4cc9f0"/>` },

  { id: "plane", cat: "Vida", name: "Viagem", tags: "aviao ferias turismo", body: `
    <path d="M6 32 58 10 44 52 32 40Z" fill="#f1f3f9"/>
    <path d="M32 40 58 10"/>
    <path d="M32 40v12l6-6Z" fill="#cfd6e4"/>
    <path d="M6 48l6-3M12 56l7-3"/>
    ${sp(14, 12, 3, "#4cc9f0")}` },
];

const ICON_MAP = Object.fromEntries(ICON_SET.map(i => [i.id, i]));

function iconSvg(id) {
  const ic = ICON_MAP[id];
  if (!ic) return "";
  return `<svg viewBox="0 0 64 64" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${ic.body}</svg>`;
}

/* Emojis da aba "Emoji" do seletor */
const EMOJI_SET = [
  ["😊", "feliz sorriso"], ["😎", "legal oculos"], ["🤓", "nerd estudo"], ["🥳", "festa"], ["🤩", "incrivel"], ["😴", "sono"],
  ["🚀", "foguete"], ["🎯", "alvo meta"], ["💡", "ideia"], ["🔥", "fogo"], ["⭐", "estrela"], ["✨", "brilho"],
  ["💻", "computador"], ["📱", "celular app"], ["🤖", "robo"], ["🎮", "jogo"], ["⚙️", "engrenagem"], ["🧠", "cerebro"],
  ["📚", "livros"], ["✏️", "lapis"], ["🎓", "formatura"], ["📝", "anotacao"], ["📊", "grafico"], ["📅", "calendario"],
  ["🎨", "arte"], ["📷", "camera foto"], ["🎬", "video filme"], ["🎵", "musica"], ["🎸", "guitarra"], ["✍️", "escrita"],
  ["💰", "dinheiro"], ["💼", "trabalho"], ["🏆", "trofeu"], ["❤️", "coracao"], ["🏋️", "academia"], ["☕", "cafe"],
  ["🌱", "planta"], ["🏠", "casa"], ["✈️", "viagem"], ["🍕", "pizza comida"], ["🐶", "cachorro pet"], ["🌙", "lua noite"],
];
