<template>
  <canvas ref="canvas" role="img" :aria-label="ariaLabel"></canvas>
</template>

<script>
import { defineComponent, ref, computed, onMounted, onBeforeUnmount, watch } from 'vue';
import { Chart as ChartJS, Title, Tooltip, Legend, LineElement, PointElement, BarElement, LinearScale, LineController, BarController, CategoryScale, Filler } from 'chart.js';

// Registrar os componentes de gráficos de linha e de barra
ChartJS.register(Title, Tooltip, Legend, LineElement, PointElement, BarElement, LinearScale, LineController, BarController, CategoryScale, Filler);

// O gráfico ocupa o elemento pai (position: relative com altura definida): quem usa decide o tamanho.
export default defineComponent({
  props: {
    chartData: {
      type: Object,
      required: true,
    },
    chartType: {
      type: String,
      required: true,
    },
    // Só descreve o gráfico para leitores de tela; o título visível fica no cartão da página.
    chartTitle: {
      type: String,
      required: false,
      default: ""
    },
    type: {
      type: String,
      required: true
    }
  },
  setup(props) {
    const canvas = ref(null);
    let chartInstance = null;

    const ariaLabel = computed(() => (props.chartTitle ? `Gráfico: ${props.chartTitle}` : "Gráfico"));

    const returnChartFormattedType = (value) => {
      const n = Number(value) || 0;
      if (props.type == "currency") return `R$ ${n.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}`;
      return n.toLocaleString("pt-BR", { maximumFractionDigits: 0 });
    }

    const renderChart = () => {
      if (chartInstance) {
        chartInstance.destroy(); // Destrói a instância anterior
        chartInstance = null;
      }
      if (!canvas.value) return;

      const reduceMotion = typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const several = Array.isArray(props.chartData.datasets) && props.chartData.datasets.length > 1;

      chartInstance = new ChartJS(canvas.value, {
        type: props.chartType, // Pode ser 'bar' ou 'line'
        data: props.chartData,
        options: {
          maintainAspectRatio: false,
          responsive: true,
          animation: reduceMotion ? false : { duration: 250 },
          plugins: {
            legend: {
              display: several,
              position: 'bottom',
              labels: { boxWidth: 12, boxHeight: 12 }
            },
            title: { display: false },
            tooltip: {
              callbacks: {
                label: function (context) {
                  const name = context.dataset && context.dataset.label ? `${context.dataset.label}: ` : "";
                  return name + returnChartFormattedType(context.raw || 0);
                }
              }
            }
          },
          scales: {
            x: {
              grid: { display: false },
              // Em tela estreita os 12 meses não cabem: o Chart.js pula alguns rótulos em vez de empilhá-los.
              ticks: { autoSkip: true, maxRotation: 0, autoSkipPadding: 8 }
            },
            y: {
              beginAtZero: true,
              ticks: {
                maxTicksLimit: 6,
                callback: function (value) {
                  return returnChartFormattedType(value);
                }
              }
            },
          },
        },
      });
    };

    onMounted(() => {
      renderChart();
    });

    // Trocar período/aba entrega novos dados sem remontar o componente.
    watch(() => [props.chartData, props.chartType, props.type], renderChart);

    onBeforeUnmount(() => {
      if (chartInstance) chartInstance.destroy();
      chartInstance = null;
    });

    return {
      canvas,
      ariaLabel,
    };
  },
});
</script>

<style scoped>
canvas {
  display: block;
  width: 100%;
  height: 100%;
}
</style>
