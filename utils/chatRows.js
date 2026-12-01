// Linhas do histórico de uma conversa: separadores de dia + mensagens agrupadas (mesmo autor e direção em
// sequência mostram o nome do autor só na primeira). Funções puras (testadas em tests/chat-rows.test.js).
import { parseWall } from "./whatsapp.js";

const pad = (n) => String(n).padStart(2, "0");

// "Hoje", "Ontem" ou "DD/MM/AAAA"; sem data válida devolve "".
export function dayLabel(value, now = new Date()) {
  const w = parseWall(value);
  if (!w) return "";
  const same = (y, mo, d) => w.y === y && w.mo === mo && w.d === d;
  if (same(now.getFullYear(), now.getMonth() + 1, now.getDate())) return "Hoje";
  const yest = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  if (same(yest.getFullYear(), yest.getMonth() + 1, yest.getDate())) return "Ontem";
  return `${pad(w.d)}/${pad(w.mo)}/${w.y}`;
}

function dayKey(value) {
  const w = parseWall(value);
  return w ? `${w.y}-${pad(w.mo)}-${pad(w.d)}` : "";
}

// messages: [{ id, direction, author, createdAt }] em ordem cronológica.
// Devolve [{ type: "day", key, label } | { type: "msg", key, message, showAuthor }].
export function buildChatRows(messages, now = new Date()) {
  const rows = [];
  let lastDay = null;
  let prev = null;
  for (const m of Array.isArray(messages) ? messages : []) {
    const day = dayKey(m.createdAt);
    if (day && day !== lastDay) {
      rows.push({ type: "day", key: "day-" + day, label: dayLabel(m.createdAt, now) });
      lastDay = day;
      prev = null;
    }
    const sameAuthor = prev && prev.direction === m.direction && prev.author === m.author;
    rows.push({ type: "msg", key: "msg-" + m.id, message: m, showAuthor: !sameAuthor });
    prev = m;
  }
  return rows;
}
