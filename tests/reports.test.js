import { describe, it, expect } from "vitest";
import { formatReportValue, hasReportData, datasetTotals, peakOf, activePeriods, tableRows, currentIsoWeek } from "../utils/reports.js";

const chart = {
  labels: ["Jan", "Fev", "Mar"],
  datasets: [
    { label: "Faturamento", data: [100, 250.5, 0] },
    { label: "Despesa", data: [20, 0, 30] }
  ]
};

describe("relatórios", () => {
  it("formata moeda e número em pt-BR", () => {
    expect(formatReportValue(1234.5, "currency").replace(/\s/g, " ")).toBe("R$ 1.234,50");
    expect(formatReportValue(1234, "number")).toBe("1.234");
    expect(formatReportValue(undefined, "number")).toBe("0");
  });
  it("detecta dados", () => {
    expect(hasReportData(chart)).toBe(true);
    expect(hasReportData({ labels: ["a"], datasets: [{ label: "x", data: [0] }] })).toBe(false);
    expect(hasReportData(null)).toBe(false);
  });
  it("soma por série", () => {
    expect(datasetTotals(chart)).toEqual([{ label: "Faturamento", total: 350.5 }, { label: "Despesa", total: 50 }]);
  });
  it("acha o melhor período e os períodos ativos", () => {
    expect(peakOf(chart)).toEqual({ label: "Fev", value: 250.5 });
    expect(peakOf({ labels: ["a"], datasets: [{ data: [0] }] })).toBeNull();
    expect(activePeriods(chart)).toEqual({ active: 2, total: 3 });
    expect(activePeriods({})).toEqual({ active: 0, total: 0 });
  });
  it("monta linhas da tabela", () => {
    expect(tableRows(chart)[1]).toEqual({ label: "Fev", values: [250.5, 0] });
  });
  it("calcula a semana ISO", () => {
    expect(currentIsoWeek(new Date(2026, 11, 1))).toBe("2026-W49");
    expect(currentIsoWeek(new Date(2026, 0, 1))).toBe("2026-W01");
    expect(currentIsoWeek(new Date(2027, 0, 1))).toBe("2026-W53");
  });
});
