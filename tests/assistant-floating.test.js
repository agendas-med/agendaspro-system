import { describe, it, expect } from "vitest";
import { shouldShowFloating, recentConversations } from "../utils/assistantFloating.js";

describe("shouldShowFloating", () => {
  it("só aparece com o assistente habilitado", () => {
    expect(shouldShowFloating({ path: "/", status: "enabled" })).toBe(true);
    for (const status of ["unknown", "probing", "disabled", "unavailable"]) {
      expect(shouldShowFloating({ path: "/", status })).toBe(false);
    }
  });
  it("fica oculto na tela do assistente e em rotas especiais", () => {
    for (const path of ["/assistente", "/assistente/conversa", "/assistente/base/", "/oauth/google", "/acesso-negado", "/em-breve"]) {
      expect(shouldShowFloating({ path, status: "enabled" }), path).toBe(false);
    }
  });
  it("aparece nas demais telas e ignora query/hash", () => {
    for (const path of ["/", "/agenda", "/whatsapp/conversas?x=1", "/relatorios#top", "/assistentes-teste"]) {
      expect(shouldShowFloating({ path, status: "enabled" }), path).toBe(true);
    }
    expect(shouldShowFloating({ path: "/assistente?novo=1", status: "enabled" })).toBe(false);
  });
  it("não quebra sem argumentos", () => {
    expect(shouldShowFloating()).toBe(false);
  });
});

describe("recentConversations", () => {
  it("limita e tolera entrada inválida", () => {
    expect(recentConversations([1, 2, 3, 4, 5], 3)).toEqual([1, 2, 3]);
    expect(recentConversations([1, 2])).toEqual([1, 2]);
    expect(recentConversations(null)).toEqual([]);
    expect(recentConversations([1], -2)).toEqual([]);
  });
});
