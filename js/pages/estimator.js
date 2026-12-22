import { createRange } from "../components.js";
import { EXPERIENCE, REMOTE } from "../dictionary.js";
import { el, formatFactor, formatInteger, formatMoney, formatRange, formatRecords, renderWithStatus } from "../utils.js";

const ANY = "*";
const form = document.getElementById("estimate-form");
const result = document.getElementById("estimate-result");
const error = document.getElementById("role-error");

renderWithStatus(["quartiles", "roles", "countries", "market"], (quartiles, roles, countries, market) => {
  const { range: minRange, reliable } = market.thresholds;
  const { role: roleField, experience: levelField, country: countryField, remote: remoteField } = form.elements;

  const option = (value, text) => el("option", { text, attrs: { value } });
  roleField.append(...[...roles].sort((a, b) => a.title.localeCompare(b.title)).map((role) => option(role.title, `${role.title} (${role.titleRu})`)));
  countryField.append(...[...countries].sort((a, b) => a.nameRu.localeCompare(b.nameRu, "ru")).map((item) => option(item.iso, item.nameRu)));

  /** Квартили сочетания. Если записей меньше 10, в файле хранится только их число. */
  function lookup(title, level, iso) {
    const [n = 0, q1 = null, median = null, q3 = null] = quartiles[[title, level, iso].join("|")] ?? [];
    return { n, q1, median, q3 };
  }

  const levelName = (code) => (code === ANY ? "любой уровень опыта" : `${EXPERIENCE[code].toLowerCase()} уровень`);
  const countryName = (iso) => (iso === ANY ? "все страны" : countries.find((item) => item.iso === iso).nameRu);

  function createFactorBlock(title, level, iso, remote) {
    const { factors } = market;
    const role = roles.find((item) => item.title === title);
    const parts = [
      [level === ANY ? 1 : factors.experience[level], "опыт"],
      [iso === ANY ? 1 : factors.country[iso], "страна"],
      [remote === ANY ? 1 : factors.remote[remote], "формат"],
    ];
    const value = parts.reduce((product, [factor]) => product * factor, role.mean);
    const formula = parts.map(([factor, name]) => `${formatFactor(factor)} (${name})`).join(" × ");
    return el("div", { className: "result__factor" }, [
      el("h3", { text: "Для сравнения: расчёт по коэффициентам" }),
      el("p", { text: `${formatMoney(role.mean)} × ${formula} ≈ ${formatMoney(Math.round(value / 1000) * 1000)}` }),
      el("p", {
        className: "field__hint",
        text: `Это оценка средней зарплаты, а не медианы${remote === ANY ? "" : `, формат: ${REMOTE[remote].toLowerCase()}`}. Она грубее вилки: медианная ошибка на ${factors.checkedCells} сочетаниях с 30 и более записями составила ${formatFactor(factors.medianErrorPercent)} %.`,
      }),
    ]);
  }

  /** Более широкие срезы, если по точному запросу данных не хватает. */
  function createWiderOptions(title, level, iso) {
    const variants = [[title, level, ANY], [title, ANY, iso], [title, ANY, ANY]]
      .filter((keys, index, list) => list.findIndex((item) => item.join() === keys.join()) === index)
      .filter((keys) => keys.join() !== [title, level, iso].join() && lookup(...keys).n >= minRange);
    return el("div", { className: "result__options" }, variants.map(([, nextLevel, nextIso]) =>
      el("button", {
        className: "button button--secondary",
        text: `${countryName(nextIso)}, ${levelName(nextLevel)}: ${formatRecords(lookup(title, nextLevel, nextIso).n)}`,
        attrs: { type: "button" },
        on: {
          click: () => {
            levelField.value = nextLevel;
            countryField.value = nextIso;
            showEstimate();
          },
        },
      })));
  }

  function showEstimate() {
    const [title, level, iso, remote] = [roleField.value, levelField.value, countryField.value, remoteField.value];
    const stats = lookup(title, level, iso);
    const heading = el("h2", { text: `${title}: ${levelName(level)}, ${countryName(iso)}`, attrs: { tabindex: "-1" } });
    const nodes = [heading];

    if (stats.n < minRange) {
      nodes.push(
        el("p", { className: "tag tag--warning", text: "Недостаточно данных" }),
        el("p", { text: `По этому запросу ${stats.n ? `в наборе ${formatRecords(stats.n)}` : "записей нет"}. Диапазон показывается от ${minRange} записей, иначе один человек заметно меняет результат.` }),
        el("p", { text: "Можно взять более широкий срез:" }),
        createWiderOptions(title, level, iso),
      );
    } else {
      const weak = stats.n < reliable;
      const max = Math.ceil((stats.q3 * 1.2) / 50000) * 50000;
      nodes.push(
        el("p", { className: "result__range", text: formatRange(stats) }),
        createRange(stats, max, weak),
        el("p", { className: "result__scale" }, [el("span", { text: "0" }), el("span", { text: formatMoney(max) })]),
        el("p", { text: `Медиана ${formatMoney(stats.median)} в год. Расчёт построен на ${formatInteger(stats.n)} записях.` }),
        weak && el("p", { className: "tag tag--warning", text: "Мало данных: от 10 до 29 записей" }),
        weak && createWiderOptions(title, level, iso),
        createFactorBlock(title, level, iso, remote),
      );
    }
    result.replaceChildren(...nodes.filter(Boolean));
    result.hidden = false;
    document.getElementById("result-empty").hidden = true;
    heading.focus({ preventScroll: true });
    result.scrollIntoView({ block: "nearest" });
  }

  function validate() {
    const valid = roleField.value !== "";
    roleField.setAttribute("aria-invalid", String(!valid));
    error.hidden = valid;
    if (!valid) roleField.focus();
    return valid;
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (validate()) showEstimate();
  });
  roleField.addEventListener("change", () => {
    if (roleField.value) validate();
  });

  const requested = new URLSearchParams(location.search).get("title");
  if (roles.some((role) => role.title === requested)) roleField.value = requested;
  form.querySelector("[type=submit]").disabled = false;
});
