import { drawRangeChart } from "../charts.js";
import { createRoleCard, fillTable } from "../components.js";
import { EXPERIENCE } from "../dictionary.js";
import { createFavoriteButton } from "../favorites.js";
import { compareText, el, formatInteger, formatMoney, formatPercent, formatRange, formatRecords, isNumber, renderWithStatus, setText } from "../utils.js";

function showNotFound(title) {
  document.getElementById("role-content").hidden = true;
  setText("role-title", "Должность не найдена");
  setText("role-subtitle", title
    ? `В каталоге нет должности «${title}». Возможно, у неё меньше 20 записей.`
    : "В адресе не указана должность.");
  document.getElementById("role-actions").replaceChildren(
    el("a", { className: "button", text: "Перейти в каталог", attrs: { href: "./roles.html" } }),
  );
}

function describeLevels(role) {
  const known = Object.entries(role.byExperience).filter(([, stats]) => isNumber(stats.median));
  if (known.length < 2) return "По уровням опыта данных мало: сравнить медианы нельзя.";
  const [first, last] = [known[0], known.at(-1)];
  const names = (code) => EXPERIENCE[code].toLowerCase();
  return `Медиана на уровне «${names(last[0])}» ${compareText(last[1].median, first[1].median, `на уровне «${names(first[0])}»`)}: `
    + `${formatMoney(last[1].median)} и ${formatMoney(first[1].median)}.`;
}

renderWithStatus(["roles", "countries", "market"], (roles, countries, market) => {
  const title = new URLSearchParams(location.search).get("title");
  const role = roles.find((item) => item.title === title);
  if (!role) {
    showNotFound(title);
    return;
  }

  document.title = `${role.title}: зарплатная вилка | IT-зарплаты`;
  setText("role-title", role.title);
  document.getElementById("role-title").lang = "en";
  setText("breadcrumb-role", role.title);
  setText("role-subtitle", role.titleRu);
  setText("role-median", formatMoney(role.median));
  setText("role-caption",
    `Медиана ${compareText(role.median, market.total.median, "по всему набору")} (${formatMoney(market.total.median)}). В расчёте ${formatRecords(role.n)}.`);
  document.getElementById("role-actions").replaceChildren(
    createFavoriteButton(role.title, "favorite--button"),
    el("a", { className: "button", text: "Оценить вилку", attrs: { href: `./estimator.html?title=${encodeURIComponent(role.title)}` } }),
  );

  const levels = Object.entries(role.byExperience).map(([code, stats]) => ({ label: EXPERIENCE[code], ...stats }));
  drawRangeChart("experience-chart", levels);
  const missing = levels.filter((item) => !isNumber(item.median)).map((item) => item.label.toLowerCase());
  setText("experience-caption", missing.length
    ? `Нет данных для уровней: ${missing.join(", ")}. В каждом меньше 10 записей.`
    : "Для каждого уровня опыта набралось не меньше 10 записей.");
  fillTable("experience-table", "Вилка по уровням опыта", ["Уровень", "Q1", "Медиана", "Q3", "Записей"],
    levels.map((item) => [item.label, formatMoney(item.q1), formatMoney(item.median), formatMoney(item.q3), formatInteger(item.n)]));

  setText("role-findings",
    `Половина записей должности ${role.title} лежит в диапазоне ${formatRange(role)}. ${describeLevels(role)} `
    + `Полностью удалённых записей ${formatPercent(role.remoteShare)}, по всему набору ${formatPercent(market.total.remoteShare)}.`);

  const countryName = (iso) => countries.find((item) => item.iso === iso)?.nameRu ?? iso;
  fillTable("countries-table", "Страны с самой высокой медианой", ["Страна", "Медиана", "Q1–Q3", "Записей"],
    role.topCountries.map((item) => [countryName(item.iso), formatMoney(item.median), formatRange(item), formatInteger(item.n)]));
  setText("countries-caption", role.countriesWithData < 5
    ? `Стран с 10 и более записями по этой должности: ${role.countriesWithData}. Остальные не показаны, потому что данных мало.`
    : `Показаны 5 из ${role.countriesWithData} стран, где по должности есть 10 и более записей.`);

  const max = Math.max(...roles.map((item) => item.q3));
  document.getElementById("similar-roles").replaceChildren(
    ...role.similar.map((name) => createRoleCard(roles.find((item) => item.title === name), { max })),
  );
});
