import { drawBarChart, drawLineChart, drawRangeChart } from "../charts.js";
import { fillTable } from "../components.js";
import { REMOTE, SIZE, SIZE_SHORT } from "../dictionary.js";
import { compareText, formatInteger, formatMoney, formatPercent, renderWithStatus, setText } from "../utils.js";

renderWithStatus(["market"], ({ years, remote, sizes }) => {
  const labels = years.map((item) => String(item.year));
  drawLineChart("years-chart", labels, years.map((item) => item.median));
  drawBarChart("years-count-chart", labels, years.map((item) => item.n));
  const [previous, last] = years.slice(-2);
  setText("years-caption",
    `Медиана ${last.year} года ${compareText(last.median, previous.median, `в ${previous.year}`)}. За это время доля США в выборке изменилась с ${formatPercent(previous.usShare)} до ${formatPercent(last.usShare)}.`);
  fillTable("years-table", "Показатели по годам", ["Год", "Медиана", "Медиана в США", "Записей", "Доля США", "Удалённо"],
    years.map((item) => [String(item.year), formatMoney(item.median), formatMoney(item.usMedian), formatInteger(item.n), formatPercent(item.usShare), formatPercent(item.remoteShare)]));

  drawRangeChart("remote-chart", remote.map((item) => ({ label: REMOTE[item.code], ...item })));
  const [office, hybrid, home] = remote;
  setText("remote-caption",
    `Медиана при удалённой работе ${compareText(home.median, office.median, "в офисе")}. Гибридных записей всего ${formatInteger(hybrid.n)}.`);
  fillTable("remote-table", "Зарплата и формат работы", ["Формат", "Q1", "Медиана", "Q3", "Записей", "Медиана в США"],
    remote.map((item) => [REMOTE[item.code], formatMoney(item.q1), formatMoney(item.median), formatMoney(item.q3), formatInteger(item.n), formatMoney(item.usMedian)]));

  drawRangeChart("size-chart", sizes.map((item) => ({ label: SIZE_SHORT[item.code], ...item })));
  const [small, medium] = sizes;
  setText("size-caption",
    `Медиана в малых компаниях ${compareText(small.median, medium.median, "в средних")}. В США разница меньше: ${formatMoney(small.usMedian)} и ${formatMoney(medium.usMedian)}.`);
  fillTable("size-table", "Зарплата и размер компании", ["Размер", "Q1", "Медиана", "Q3", "Записей", "Доля США"],
    sizes.map((item) => [SIZE[item.code], formatMoney(item.q1), formatMoney(item.median), formatMoney(item.q3), formatInteger(item.n), formatPercent(item.usShare)]));
});
