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

/** Число из подписи вида «50 380 – 78 438 $»; для «нет данных» возвращает null. */
function toNumber(text) {
  const match = text.replace(/\s/g, "").match(/^-?\d+(,\d+)?/);
  return match ? Number(match[0].replace(",", ".")) : null;
}

function compareCells(a, b, direction) {
  const [first, second] = [toNumber(a), toNumber(b)];
  if (first === null && second === null) return a.localeCompare(b, "ru") * direction;
  if (first === null) return 1; // строки без данных всегда внизу
  if (second === null) return -1;
  return (first - second) * direction;
}

/** Кнопка в заголовке столбца меняет порядок строк и атрибут aria-sort. */
function createSortButton(name, index) {
  return el("button", {
    className: "data-table__sort",
    text: name,
    attrs: { type: "button" },
    on: {
      click: (event) => {
        const header = event.currentTarget.closest("th");
        const table = header.closest("table");
        const ascending = header.getAttribute("aria-sort") === "descending" || (index === 0 && !header.hasAttribute("aria-sort"));
        for (const other of table.querySelectorAll("th[aria-sort]")) other.removeAttribute("aria-sort");
        header.setAttribute("aria-sort", ascending ? "ascending" : "descending");
        const body = table.tBodies[0];
        body.append(...[...body.rows].sort((a, b) =>
          compareCells(a.cells[index].textContent, b.cells[index].textContent, ascending ? 1 : -1)));
      },
    },
  });
}

/** Таблица: первый столбец текстовый, остальные выравниваются вправо. */
export function createTable(caption, columns, rows, { sortable = false } = {}) {
  const numberClass = (index) => (index ? " data-table__cell--number" : "");
  return el("div", { className: "data-table__scroll", attrs: { tabindex: "0", role: "region", "aria-label": `Таблица: ${caption}` } }, [
    el("table", { className: "data-table", attrs: { "aria-label": caption } }, [
      el("thead", {}, [
        el("tr", {}, columns.map((name, index) =>
          el("th", {
            className: `data-table__head${numberClass(index)}`,
            text: sortable ? "" : name,
            attrs: { scope: "col" },
          }, sortable ? [createSortButton(name, index)] : []))),
      ]),
      el("tbody", {}, rows.map((row) =>
        el("tr", {}, row.map((value, index) =>
          el(index ? "td" : "th", { className: `data-table__cell${numberClass(index)}`, text: value, attrs: index ? {} : { scope: "row" } }))))),
    ]),
  ]);
}

export function fillTable(id, caption, columns, rows, options) {
  document.getElementById(id)?.replaceChildren(createTable(caption, columns, rows, options));
}
