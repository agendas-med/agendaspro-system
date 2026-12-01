<template>
    <section class="rep">
        <UtilsPageheader title="Relatórios" subtitle="Visualize seus agendamentos e ganhos em relatórios completos." />
        <UtilsTabs :tabs="tabs" @changedTab="changeChart($event)" />

        <div class="rep-filter">
            <div class="ui-chips" role="group" aria-label="Tipo de período">
                <button type="button" class="ui-chip" :aria-pressed="dateRange === 'anual' ? 'true' : 'false'"
                    v-on:click="changePeriod('anual')">Anual</button>
                <button type="button" class="ui-chip" :aria-pressed="dateRange === 'semanal' ? 'true' : 'false'"
                    v-on:click="changePeriod('semanal')">Semanal</button>
            </div>
            <div class="rep-field" v-if="dateRange === 'anual'">
                <label for="rep-year" class="sr-only">Ano</label>
                <input id="rep-year" type="number" min="2000" max="2100" v-model="year" @keydown.enter="updateChartRange" placeholder="Ano" />
            </div>
            <div class="rep-field" v-else>
                <label for="rep-week" class="sr-only">Semana</label>
                <input id="rep-week" type="week" v-model="week" @keydown.enter="updateChartRange" placeholder="Semana" />
            </div>
            <button type="button" class="btn btn-primary rep-go" :disabled="loading" v-on:click="updateChartRange">Buscar</button>
        </div>

        <UtilsLoading :loading="loading" />

        <div v-if="!loading && !loadError && hasData" class="rep-content">
            <ul class="rep-kpis" aria-label="Resumo do período">
                <li class="rep-kpi m-fade-up m-stagger" v-for="(k, i) in kpis" :key="k.label" :style="{ '--i': i }">
                    <span class="rep-kpi-label fontsize-sm cinza">{{ k.label }}</span>
                    <strong class="rep-kpi-value">{{ k.value }}</strong>
                    <span class="rep-kpi-hint fontsize-sm cinza" v-if="k.hint">{{ k.hint }}</span>
                </li>
            </ul>

            <div class="rep-card">
                <h2 class="fontsize-md-bold rep-card-title">{{ data.title }} · {{ periodText }}</h2>
                <div class="rep-chart">
                    <Chart :chartData="data.chartData" :chartType="data.type" :chartTitle="data.title" :type="data.labelType" />
                </div>
            </div>

            <details class="rep-card rep-table">
                <summary class="fontsize-md-bold">Ver os valores em tabela</summary>
                <table>
                    <caption class="sr-only">{{ data.title }} por {{ unit }}</caption>
                    <thead>
                        <tr>
                            <th scope="col" class="capitalize">{{ unit }}</th>
                            <th scope="col" v-for="d in seriesNames" :key="d">{{ d }}</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="row in rows" :key="row.label">
                            <th scope="row">{{ row.label }}</th>
                            <td v-for="(v, i) in row.values" :key="i">{{ fmt(v) }}</td>
                        </tr>
                    </tbody>
                </table>
            </details>
        </div>

        <div v-else-if="!loading" class="rep-empty" role="status">
            <p class="fontsize-md cinza">{{ loadError ? 'Não foi possível carregar o relatório.' : 'Sem dados para o período selecionado.' }}</p>
            <button type="button" class="btn btn-primary" v-on:click="updateChartRange">Tentar novamente</button>
        </div>
    </section>
</template>
<script>
import { formatReportValue, hasReportData, datasetTotals, peakOf, activePeriods, tableRows, currentIsoWeek } from '../utils/reports.js';

export default {
    data() {
        return {
            tabs: [
                {
                    name: "Atendimentos realizados",
                    quantity: null,
                    default: true
                },
                {
                    name: "Faturamento",
                    quantity: null,
                    default: false
                }
            ],
            loading: true,
            loadError: false,
            data: {},
            dateRange: "anual",
            year: new Date().getFullYear(),
            week: currentIsoWeek(),
            type: "consultas",
            // Respostas fora de ordem (troca rápida de aba/período) não podem sobrescrever a mais recente.
            requestSeq: 0
        }
    },
    computed: {
        chart() { return this.data.chartData || null; },
        hasData() { return !!this.chart && hasReportData(this.chart); },
        money() { return this.data.labelType === "currency"; },
        unit() { return this.dateRange === "semanal" ? "dia" : "mês"; },
        periodText() { return this.dateRange === "semanal" ? "Semana " + (this.week || "") : "Ano " + (this.year || ""); },
        seriesNames() { return datasetTotals(this.chart).map((d) => d.label); },
        rows() { return tableRows(this.chart); },
        kpis() {
            const chart = this.chart;
            if (!chart) return [];
            const kind = this.money ? "currency" : "number";
            const totals = datasetTotals(chart);
            const first = totals[0] ? totals[0].total : 0;
            const { active, total } = activePeriods(chart);
            const peak = peakOf(chart);
            const list = [{ label: this.money ? "Faturamento no período" : "Atendimentos no período", value: formatReportValue(first, kind) }];
            // Mais de uma série (ex.: faturamento e despesa): um total para cada.
            totals.slice(1).forEach((t) => list.push({ label: t.label, value: formatReportValue(t.total, kind) }));
            if (peak) list.push({ label: "Melhor " + this.unit, value: formatReportValue(peak.value, kind), hint: peak.label });
            list.push({ label: "Média por " + this.unit, value: formatReportValue(total ? first / total : 0, kind), hint: active + " de " + total + " com movimento" });
            return list;
        }
    },
    methods: {
        fmt(v) { return formatReportValue(v, this.money ? "currency" : "number"); },
        changePeriod: function (value) {
            if (this.dateRange === value) return;
            this.dateRange = value;
            // Já abre no período atual (ano corrente ou semana corrente) e busca na hora.
            this.year = new Date().getFullYear();
            this.week = currentIsoWeek();
            this.returnChart(this.type);
        },
        changeChart: function (event) {
            this.type = event === 1 ? "faturamento" : "consultas";
            this.dateRange = "anual";
            this.year = new Date().getFullYear();
            this.week = currentIsoWeek();
            this.returnChart(this.type);
        },
        returnChart: function (type = "") {
            let self = this;

            if (!this.year) this.year = new Date().getFullYear();
            if (!this.week) this.week = currentIsoWeek();

            this.loading = true;
            const seq = ++this.requestSeq;

            let data = {
                type: this.dateRange,
                date: this.dateRange == "anual" ? this.year : this.week
            }
            const current = () => seq === self.requestSeq;

            if (type == "faturamento") {
                self.$base.api.post("/reports/invoicing", data)
                .then(function (response) {
                    if (!current()) return;
                    self.data =  {
                        chartData: response.data.returnObj,
                        type: "bar",
                        title: "Faturamento",
                        labelType: "currency"
                    }
                    self.loadError = false;
                }).catch((error) => {
                    if (!current()) return;
                    self.loadError = true;
                    self.$myFunctions.notifyError(self, error, "Não foi possível carregar o relatório de faturamento");
                }).then(() => {
                    if (current()) self.loading = false;
                })
            } else {
                self.$base.api.post("/reports/appointments", data)
                .then(function (response) {
                    if (!current()) return;
                    self.data =  {
                        chartData: response.data.returnObj,
                        type: "line",
                        title: "Atendimentos realizados",
                        labelType: "number"
                    }
                    self.loadError = false;
                }).catch((error) => {
                    if (!current()) return;
                    self.loadError = true;
                    self.$myFunctions.notifyError(self, error, "Não foi possível carregar o relatório de atendimentos");
                }).then(() => {
                    if (current()) self.loading = false;
                })
            }
        },
        updateChartRange() {
            this.returnChart(this.type);
        }
    },
}
</script>

<script setup>
definePageMeta({ access: 'admin', title: 'Relatórios' })
</script>

<style scoped>
.rep {
    min-width: 0;
}

/* Filtros: chips + campo + botão, quebram de linha em tela estreita. */
.rep-filter {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-3);
    margin: var(--space-5) 0;
}

.rep-field input {
    width: 180px;
    max-width: 100%;
}

.rep-go {
    width: auto;
    min-width: 110px;
}

.rep-content {
    display: flex;
    flex-direction: column;
    gap: var(--space-5);
    min-width: 0;
}

/* Cartões de resumo: cabem quantos couberem na linha (sem rolagem horizontal). */
.rep-kpis {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
    gap: var(--space-4);
}

.rep-kpi {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    min-width: 0;
    padding: var(--space-4);
    border: 1px solid var(--cinza-medio);
    border-left: 4px solid var(--verde-escuro-2);
    border-radius: var(--radius-md);
    background: var(--branco);
}

.rep-kpi-value {
    font-size: 22px;
    line-height: 1.2;
    overflow-wrap: anywhere;
}

.rep-card {
    padding: var(--space-4);
    border: 1px solid var(--cinza-medio);
    border-radius: var(--radius-lg);
    background: var(--branco);
    min-width: 0;
}

.rep-card-title {
    margin: 0 0 var(--space-3);
}

/* O gráfico preenche este quadro: altura proporcional à tela, com mínimo/máximo. */
.rep-chart {
    position: relative;
    width: 100%;
    height: clamp(240px, 45vh, 420px);
}

.rep-table summary {
    cursor: pointer;
}

.rep-table summary:focus-visible {
    outline: 2px solid var(--verde-escuro-2);
    outline-offset: 2px;
}

.rep-table table {
    width: 100%;
    margin-top: var(--space-3);
    border-collapse: collapse;
    table-layout: fixed;
}

.rep-table th,
.rep-table td {
    padding: var(--space-2) var(--space-3);
    border-bottom: 1px solid var(--cinza-medio);
    text-align: right;
    font-size: 14px;
    overflow-wrap: anywhere;
}

.rep-table th:first-child {
    text-align: left;
    font-weight: 600;
}

.capitalize {
    text-transform: capitalize;
}

.rep-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-4);
    padding: var(--space-8, 40px) var(--space-4);
    border: 1px dashed var(--cinza-medio);
    border-radius: var(--radius-lg);
    text-align: center;
}

.rep-empty .btn {
    width: auto;
}

@media (max-width: 600px) {
    .rep-filter .rep-field,
    .rep-filter .rep-go {
        flex: 1;
    }

    .rep-field input {
        width: 100%;
    }

    .rep-kpi-value {
        font-size: 20px;
    }
}
</style>
