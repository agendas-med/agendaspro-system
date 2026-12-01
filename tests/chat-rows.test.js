import { describe, it, expect } from "vitest";
import { buildChatRows, dayLabel } from "../utils/chatRows.js";
import { initialsOf, toneOfCategory } from "../utils/initials.js";

const NOW = new Date(2026, 11, 1, 12, 0, 0);

describe("dayLabel", () => {
  it("usa Hoje, Ontem e a data completa", () => {
    expect(dayLabel("2026-12-01 09:00:00", NOW)).toBe("Hoje");
    expect(dayLabel("2026-11-30 23:59:00", NOW)).toBe("Ontem");
    expect(dayLabel("2026-11-20 10:00:00", NOW)).toBe("20/11/2026");
  });
  it("devolve vazio sem data válida", () => {
    expect(dayLabel("", NOW)).toBe("");
    expect(dayLabel("quando?", NOW)).toBe("");
  });
});

describe("buildChatRows", () => {
  const msg = (id, direction, author, createdAt) => ({ id, direction, author, createdAt });

  it("insere um separador por dia e agrupa autores em sequência", () => {
    const rows = buildChatRows([
      msg(1, "in", "customer", "2026-11-30 10:00:00"),
      msg(2, "in", "customer", "2026-11-30 10:01:00"),
      msg(3, "out", "bot", "2026-11-30 10:02:00"),
      msg(4, "out", "bot", "2026-12-01 08:00:00"),
    ], NOW);
    expect(rows.map((r) => r.type)).toEqual(["day", "msg", "msg", "msg", "day", "msg"]);
    expect(rows[0].label).toBe("Ontem");
    expect(rows[1].showAuthor).toBe(true);
    expect(rows[2].showAuthor).toBe(false);
    expect(rows[3].showAuthor).toBe(true);
    // novo dia reinicia o agrupamento
    expect(rows[5].showAuthor).toBe(true);
    expect(rows[4].label).toBe("Hoje");
  });

  it("tolera entrada inválida e mensagens sem data", () => {
    expect(buildChatRows(null, NOW)).toEqual([]);
    const rows = buildChatRows([msg(9, "in", "customer", "")], NOW);
    expect(rows).toHaveLength(1);
    expect(rows[0].type).toBe("msg");
  });
});

describe("initialsOf / toneOfCategory", () => {
  it("monta iniciais por nome", () => {
    expect(initialsOf("Maria da Silva")).toBe("MS");
    expect(initialsOf("joão")).toBe("J");
    expect(initialsOf("  ")).toBe("#");
    expect(initialsOf("+55 (11) 98888-7777")).toBe("#");
    expect(initialsOf(null)).toBe("#");
  });
  it("mapeia categoria para tom", () => {
    expect(toneOfCategory("waiting")).toBe("tone-yellow");
    expect(toneOfCategory("assumed")).toBe("tone-green");
    expect(toneOfCategory("optout")).toBe("tone-red");
    expect(toneOfCategory("bot")).toBe("tone-blue");
  });
});
