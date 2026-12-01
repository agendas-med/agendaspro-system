// Iniciais para avatares sem foto (contatos do WhatsApp, conversas do assistente).
// "Maria da Silva" -> "MS"; "+55 11 98888-7777" ou nome vazio -> "#" (não há letra para mostrar).
export function initialsOf(name) {
  const text = typeof name === "string" ? name.trim() : "";
  if (!text) return "#";
  const words = text.split(/\s+/).filter((w) => /\p{L}/u.test(w));
  if (!words.length) return "#";
  const first = Array.from(words[0].replace(/^[^\p{L}]+/u, ""))[0] || "";
  if (words.length === 1) return first.toUpperCase() || "#";
  const last = Array.from(words[words.length - 1].replace(/^[^\p{L}]+/u, ""))[0] || "";
  return (first + last).toUpperCase();
}

// Tom do avatar a partir do estado da conversa ("waiting" amarelo, "assumed" verde, "optout" vermelho).
export function toneOfCategory(category) {
  if (category === "waiting") return "tone-yellow";
  if (category === "assumed") return "tone-green";
  if (category === "optout") return "tone-red";
  return "tone-blue";
}
