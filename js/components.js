// Повторяющиеся фрагменты интерфейса: полоса вилки, карточка должности, таблица.
import { el, formatMoney, formatRange, formatRecords, isNumber } from "./utils.js";
import { createFavoriteButton } from "./favorites.js";

export function roleUrl(title) {
  return `./role.html?title=${encodeURIComponent(title)}`;
}

/** Полоса Q1–Q3 с отметкой медианы на шкале от 0 до max. */
export function createRange(stats, max, weak = false) {
  if (!isNumber(stats.median)) return null;
  const percent = (value) => `${(value / max) * 100}%`;
  const range = el(
    "div",
    {
      className: weak ? "range range--weak" : "range",
      attrs: { role: "img", "aria-label": `Вилка ${formatRange(stats)}, медиана ${formatMoney(stats.median)}` },
    },
    [el("span", { className: "range__bar" }), el("span", { className: "range__median" })],
  );
  range.style.setProperty("--range-start", percent(stats.q1));
  range.style.setProperty("--range-width", percent(stats.q3 - stats.q1));
  range.style.setProperty("--range-median", percent(stats.median));
  return range;
}

export function createRoleCard(role, { stats = role, max, onDetails, level = "h3" }) {
  return el("article", { className: "role-card" }, [
    el("div", {}, [
      el(level, { className: "role-card__title" }, [
        el("a", { className: "role-card__link", text: role.title, attrs: { href: roleUrl(role.title), lang: "en" } }),
      ]),
      el("p", { className: "role-card__subtitle", text: role.titleRu }),
    ]),
    el("p", { className: "role-card__value", text: formatMoney(stats.median) }),
    createRange(stats, max),
    el("p", { className: "role-card__meta", text: `Q1–Q3: ${formatRange(stats)}. В расчёте ${formatRecords(stats.n)}` }),
    el("div", { className: "role-card__actions" }, [
      onDetails &&
        el("button", {
          className: "button button--link",
          text: "Подробнее",
          attrs: { type: "button", "aria-label": `Подробнее: ${role.title}`, "aria-haspopup": "dialog" },
          on: { click: (event) => onDetails(role, event.currentTarget) },
        }),
      createFavoriteButton(role.title),
    ]),
  ]);
}

/** Таблица: первый столбец текстовый, остальные выравниваются вправо. */
export function createTable(caption, columns, rows) {
  const cellClass = (index) => `data-table__cell${index ? " data-table__cell--number" : ""}`;
  return el("div", { className: "data-table__scroll", attrs: { tabindex: "0", role: "region", "aria-label": `Таблица: ${caption}` } }, [
    el("table", { className: "data-table", attrs: { "aria-label": caption } }, [
      el("thead", {}, [
        el("tr", {}, columns.map((name, index) =>
          el("th", { className: `data-table__head${index ? " data-table__cell--number" : ""}`, text: name, attrs: { scope: "col" } }))),
      ]),
      el("tbody", {}, rows.map((row) =>
        el("tr", {}, row.map((value, index) =>
          el(index ? "td" : "th", { className: cellClass(index), text: value, attrs: index ? {} : { scope: "row" } }))))),
    ]),
  ]);
}

export function fillTable(id, caption, columns, rows) {
  document.getElementById(id)?.replaceChildren(createTable(caption, columns, rows));
}
