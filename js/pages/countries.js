import { drawBarChart } from "../charts.js";
import { createRange, createTable, fillTable } from "../components.js";
import { EXPERIENCE } from "../dictionary.js";
import { compareText, el, formatInteger, formatMoney, formatPercent, formatRange, formatRecords, isNumber, renderWithStatus, setText } from "../utils.js";

renderWithStatus(["countries"], (countries) => {
  function renderRating() {
    const byMedian = document.querySelector("[name=metric]:checked").value === "median";
    const field = byMedian ? "median" : "n";
    const sorted = [...countries].sort((a, b) => b[field] - a[field]);
    drawBarChart("rating-chart", sorted.map((item) => item.nameRu), sorted.map((item) => item[field]), { horizontal: true, money: byMedian });
    const [first, second] = sorted;
    const last = sorted.at(-1);
    setText("rating-caption", byMedian
      ? `Первое место: ${first.nameRu}, ${formatMoney(first.median)}. Последнее: ${last.nameRu}, ${formatMoney(last.median)}.`
      : `Первое место: ${first.nameRu}, ${formatRecords(first.n)}. Второе: ${second.nameRu}, ${formatRecords(second.n)}.`);
    fillTable("rating-table", "Рейтинг стран", ["Страна", "Медиана", "Q1–Q3", "Записей"],
      sorted.map((item) => [`${item.nameRu} (${item.iso})`, formatMoney(item.median), formatRange(item), formatInteger(item.n)]), { sortable: true });
  }

  const selects = [document.getElementById("country-a"), document.getElementById("country-b")];
  const byName = [...countries].sort((a, b) => a.nameRu.localeCompare(b.nameRu, "ru"));
  selects.forEach((select, index) => {
    select.replaceChildren(...byName.map((item) => el("option", { text: item.nameRu, attrs: { value: item.iso } })));
    select.value = ["GB", "DE"][index];
    select.addEventListener("change", renderComparison);
  });

  function renderComparison() {
    const [a, b] = selects.map((select) => countries.find((item) => item.iso === select.value));
    const box = document.getElementById("compare-result");
    if (a === b) {
      box.replaceChildren(el("p", { text: "Выбрана одна и та же страна. Укажите две разные." }));
      return;
    }
    const max = Math.max(a.q3, b.q3) * 1.05;
    const level = (item, code) => {
      const stats = item.byExperience[code];
      return isNumber(stats.median) ? `${formatMoney(stats.median)} (${formatInteger(stats.n)})` : `${formatMoney(null)} (${formatInteger(stats.n)})`;
    };
    const smaller = Math.min(a.n, b.n);
    box.replaceChildren(
      ...[a, b].map((item) => el("div", {}, [
        el("p", { text: `${item.nameRu}: ${formatRange(item)}, медиана ${formatMoney(item.median)}` }),
        createRange(item, max, item.n < 30),
      ])),
      createTable(`${a.nameRu} и ${b.nameRu}`, ["Показатель", a.nameRu, b.nameRu], [
        ["Записей", formatInteger(a.n), formatInteger(b.n)],
        ["Удалённо", formatPercent(a.remoteShare), formatPercent(b.remoteShare)],
        ["Старшие и руководители", formatPercent(a.seniorShare), formatPercent(b.seniorShare)],
        ...Object.keys(EXPERIENCE).map((code) => [`${EXPERIENCE[code]} уровень, медиана (записей)`, level(a, code), level(b, code)]),
      ]),
      el("p", { text: `${a.nameRu}: медиана ${compareText(a.median, b.median, `в стране ${b.nameRu}`)}. Меньшая из двух выборок содержит ${formatRecords(smaller)}${smaller < 100 ? ", поэтому сравнение приблизительное" : ""}.` }),
    );
  }

  for (const input of document.querySelectorAll("[name=metric]")) input.addEventListener("change", renderRating);
  renderRating();
  renderComparison();
});
