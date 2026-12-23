// Окно «Сравнение двух профессий» в каталоге должностей.
import { createRange, createTable } from "./components.js";
import { EXPERIENCE } from "./dictionary.js";
import { compareText, el, formatInteger, formatMoney, formatPercent, formatRange } from "./utils.js";

const DEFAULTS = ["Data Analyst", "Data Engineer"];

export function initRoleComparison(roles) {
  const selects = [document.getElementById("role-a"), document.getElementById("role-b")];
  const box = document.getElementById("roles-compare-result");
  const byTitle = [...roles].sort((a, b) => a.title.localeCompare(b.title));

  function render() {
    const [a, b] = selects.map((select) => roles.find((role) => role.title === select.value));
    if (a === b) {
      box.replaceChildren(el("p", { text: "Выбрана одна и та же профессия. Укажите две разные." }));
      return;
    }
    const max = Math.max(a.q3, b.q3) * 1.05;
    box.replaceChildren(
      ...[a, b].map((role) => el("div", {}, [
        el("p", { text: `${role.title}: ${formatRange(role)}, медиана ${formatMoney(role.median)}` }),
        createRange(role, max, role.n < 30),
      ])),
      createTable(`${a.title} и ${b.title}`, ["Показатель", a.title, b.title], [
        ["Записей", formatInteger(a.n), formatInteger(b.n)],
        ["Удалённо", formatPercent(a.remoteShare), formatPercent(b.remoteShare)],
        ...Object.keys(EXPERIENCE).map((code) =>
          [`${EXPERIENCE[code]} уровень, медиана`, formatMoney(a.byExperience[code].median), formatMoney(b.byExperience[code].median)]),
      ]),
      el("p", { text: `${a.title}: медиана ${compareText(a.median, b.median, `у ${b.title}`)}.` }),
    );
  }

  selects.forEach((select, index) => {
    select.replaceChildren(...byTitle.map((role) => el("option", { text: role.title, attrs: { value: role.title } })));
    select.value = DEFAULTS[index];
    select.addEventListener("change", render);
  });
  render();
}
