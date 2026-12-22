// Настройки Chart.js и готовые типы графиков. Цвета берутся из CSS-переменных.
import { cssVar, formatInteger, formatMoney } from "./utils.js";

const { Chart } = window;
const color = {
  text: cssVar("--color-text"),
  muted: cssVar("--color-muted"),
  line: cssVar("--color-line"),
  bar: cssVar("--color-secondary"),
  dark: cssVar("--color-primary"),
  accent: cssVar("--color-accent"),
};

Chart.defaults.font.family = cssVar("--font-body");
Chart.defaults.font.size = 14;
Chart.defaults.color = color.text;
Chart.defaults.maintainAspectRatio = false;
Chart.defaults.plugins.legend.display = false;
Chart.defaults.plugins.tooltip.displayColors = false;
if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) Chart.defaults.animation = false;

const active = new Map();

/** Перед повторной отрисовкой старый график удаляется. */
function draw(id, config) {
  active.get(id)?.destroy();
  active.set(id, new Chart(document.getElementById(id), config));
}

const isNarrow = () => window.innerWidth < 768;
const thousands = (value) => (value === 0 ? "0" : `${formatInteger(value / 1000)} тыс.`);

/** Подписывает значения у концов столбцов. */
const valueLabels = {
  id: "valueLabels",
  afterDatasetsDraw(chart, _args, options) {
    if (!options.format) return;
    const { ctx } = chart;
    const horizontal = chart.options.indexAxis === "y";
    ctx.save();
    ctx.fillStyle = color.text;
    ctx.font = `600 13px ${Chart.defaults.font.family}`;
    ctx.textAlign = horizontal ? "left" : "center";
    ctx.textBaseline = horizontal ? "middle" : "bottom";
    chart.getDatasetMeta(options.dataset ?? 0).data.forEach((element, index) => {
      const text = options.format(chart.data.datasets[options.dataset ?? 0].data[index]);
      if (horizontal) ctx.fillText(text, element.x + 6, element.y);
      else ctx.fillText(text, element.x, element.y - (options.offset ?? 6));
    });
    ctx.restore();
  },
};
Chart.register(valueLabels);

const moneyAxis = { beginAtZero: true, ticks: { callback: thousands, maxTicksLimit: 6, color: color.muted }, grid: { color: color.line }, border: { display: false } };
const labelAxis = { grid: { display: false }, border: { color: color.line } };

/** Вилка: плавающий столбец от Q1 до Q3 и ромб на медиане. */
export function drawRangeChart(id, items) {
  draw(id, {
    data: {
      labels: items.map((item) => item.label),
      datasets: [
        {
          type: "line",
          data: items.map((item) => item.median),
          showLine: false,
          pointStyle: "rectRot",
          pointRadius: 8,
          pointHoverRadius: 10,
          pointBackgroundColor: color.accent,
          pointBorderColor: color.text,
          pointBorderWidth: 2,
        },
        {
          type: "bar",
          data: items.map((item) => (item.median === null ? null : [item.q1, item.q3])),
          backgroundColor: color.bar,
          borderRadius: 4,
          borderSkipped: false,
          maxBarThickness: 56,
        },
      ],
    },
    options: {
      interaction: { mode: "index", intersect: false },
      scales: { y: moneyAxis, x: labelAxis },
      plugins: {
        tooltip: {
          filter: (entry) => entry.datasetIndex === 0,
          callbacks: {
            label: ({ dataIndex }) => {
              const item = items[dataIndex];
              return [`Медиана: ${formatMoney(item.median)}`, `Q1: ${formatMoney(item.q1)}`, `Q3: ${formatMoney(item.q3)}`, `Записей: ${formatInteger(item.n)}`];
            },
          },
        },
      },
    },
  });
}

export function drawLineChart(id, labels, values) {
  draw(id, {
    type: "line",
    data: {
      labels,
      datasets: [{ data: values, borderColor: color.dark, borderWidth: 2, pointRadius: 5, pointHoverRadius: 7, pointBackgroundColor: color.dark }],
    },
    options: {
      layout: { padding: { top: 24, right: 28, left: 8 } },
      interaction: { mode: "index", intersect: false },
      scales: { y: moneyAxis, x: { ...labelAxis, offset: true } },
      plugins: {
        valueLabels: { format: (value) => (isNarrow() ? String(Math.round(value / 1000)) : thousands(value)), offset: 10 },
        tooltip: { callbacks: { label: (entry) => `Медиана: ${formatMoney(entry.raw)}` } },
      },
    },
  });
}

/** Столбцы с подписями; horizontal поворачивает график для длинных названий. */
export function drawBarChart(id, labels, values, { horizontal = false, money = false } = {}) {
  const format = money ? formatMoney : formatInteger;
  const valueAxis = { ...moneyAxis, display: false };
  // ширина подписей задана явно, иначе длинные названия обрезаются на узком экране
  const nameAxis = { ...labelAxis, ticks: { font: { size: isNarrow() ? 12 : 14 } }, afterFit: (scale) => { scale.width = isNarrow() ? 112 : 130; } };
  draw(id, {
    type: "bar",
    data: { labels, datasets: [{ data: values, backgroundColor: color.bar, borderRadius: 4, maxBarThickness: horizontal ? 20 : 56 }] },
    options: {
      indexAxis: horizontal ? "y" : "x",
      layout: { padding: horizontal ? { right: isNarrow() ? 66 : 84 } : { top: 24 } },
      interaction: { mode: "index", axis: horizontal ? "y" : "x", intersect: false },
      scales: horizontal ? { x: valueAxis, y: nameAxis } : { y: valueAxis, x: labelAxis },
      plugins: {
        valueLabels: { format },
        tooltip: { callbacks: { label: (entry) => `${money ? "Медиана" : "Записей"}: ${format(entry.raw)}` } },
      },
    },
  });
}
