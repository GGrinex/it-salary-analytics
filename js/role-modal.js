// Окно «Подробности по должности» для главной страницы и каталога.
import { EXPERIENCE } from "./dictionary.js";
import { el, formatInteger, formatMoney, formatPercent, formatRange, setText } from "./utils.js";
import { createTable, roleUrl } from "./components.js";
import { openModal } from "./modal.js";

export function showRoleDetails(role, opener) {
  setText("role-modal-title", role.title);
  document.getElementById("role-modal-content").replaceChildren(
    el("p", { text: `${role.titleRu}. Медиана ${formatMoney(role.median)}, половина записей лежит в диапазоне ${formatRange(role)}.` }),
    createTable(
      "Вилка по уровням опыта",
      ["Уровень опыта", "Медиана", "Q1–Q3", "Записей"],
      Object.entries(role.byExperience).map(([code, stats]) => [EXPERIENCE[code], formatMoney(stats.median), formatRange(stats), formatInteger(stats.n)]),
    ),
    el("p", { text: `Всего записей: ${formatInteger(role.n)}. Полностью удалённых: ${formatPercent(role.remoteShare)}. «Нет данных» означает меньше 10 записей в группе.` }),
    el("a", { className: "button", text: "Открыть карточку должности", attrs: { href: roleUrl(role.title) } }),
  );
  openModal("modal-role", opener);
}
