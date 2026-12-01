// Regras do botão flutuante do assistente (aparece sobre qualquer tela do painel autenticado).
// Fica oculto onde ele é redundante ou não faz sentido: na própria tela do assistente, no retorno do OAuth
// e nas telas de acesso negado / em breve. Layouts públicos (login, páginas limpas) nem montam o componente.
const HIDDEN_PREFIXES = ["/assistente", "/oauth", "/acesso-negado", "/em-breve"];

export function shouldShowFloating({ path, status } = {}) {
  if (status !== "enabled") return false;
  const p = typeof path === "string" ? path.split(/[?#]/)[0].replace(/\/+$/, "") || "/" : "/";
  return !HIDDEN_PREFIXES.some((prefix) => p === prefix || p.startsWith(prefix + "/"));
}

// Resumo das conversas mais recentes (a lista do controlador já vem ordenada pelo core; aqui só limita).
export function recentConversations(list, limit = 4) {
  if (!Array.isArray(list)) return [];
  return list.slice(0, Math.max(0, limit));
}
