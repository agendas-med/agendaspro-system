// Apoio da tela de Relatórios: totais, destaques e formatação a partir do formato do Chart.js
// que o core devolve ({ labels: [...], datasets: [{ label, data: [...] }] }).
const num = (v) => (typeof v === "number" && Number.isFinite(v) ? v : Number(v) || 0);

export function formatReportValue(value, labelType) {
  const n = num(value);
  if (labelType === "currency") return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  return n.toLocaleString("pt-BR", { maximumFractionDigits: 0 });
}

const datasetsOf = (chart) => (chart && Array.isArray(chart.datasets) ? chart.datasets.filter((d) => d && Array.isArray(d.data)) : []);
const labelsOf = (chart) => (chart && Array.isArray(chart.labels) ? chart.labels : []);

export function hasReportData(chart) {
  return datasetsOf(chart).some((d) => d.data.some((v) => num(v) > 0));
}

// Um total por série (ex.: "Faturamento" e "Despesa").
export function datasetTotals(chart) {
  return datasetsOf(chart).map((d) => ({ label: String(d.label || "Total"), total: d.data.reduce((sum, v) => sum + num(v), 0) }));
}

// Maior valor da primeira série e o rótulo do período em que ocorreu; null se tudo for zero.
export function peakOf(chart) {
  const first = datasetsOf(chart)[0];
  if (!first) return null;
  const labels = labelsOf(chart);
  let best = null;
  first.data.forEach((v, i) => {
    const n = num(v);
    if (n > 0 && (!best || n > best.value)) best = { label: String(labels[i] != null ? labels[i] : i + 1), value: n };
  });
  return best;
}

// Quantos períodos tiveram movimento na primeira série.
export function activePeriods(chart) {
  const first = datasetsOf(chart)[0];
  if (!first) return { active: 0, total: 0 };
  return { active: first.data.filter((v) => num(v) > 0).length, total: first.data.length };
}

// Linhas da tabela acessível: um período por linha, um valor por série.
export function tableRows(chart) {
  const sets = datasetsOf(chart);
  return labelsOf(chart).map((label, i) => ({ label: String(label), values: sets.map((d) => num(d.data[i])) }));
}

// Semana ISO no formato do <input type="week"> e do core ("2026-W49").
export function currentIsoWeek(now = new Date()) {
  const d = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = Date.UTC(d.getUTCFullYear(), 0, 1);
  const week = Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}
