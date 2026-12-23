import { createRoleCard } from "../components.js";
import { initRoleComparison } from "../compare-roles.js";
import { showRoleDetails } from "../role-modal.js";
import { el, formatInteger, isNumber, plural, renderWithStatus } from "../utils.js";

const PAGE_SIZE = 12;
const form = document.getElementById("filters");
const search = document.getElementById("search");
const list = document.getElementById("roles-list");
const summary = document.getElementById("roles-summary");
const pagination = document.getElementById("pagination");

/** Показатели должности для выбранных фильтров. */
function pickStats(role, experience, size) {
  if (experience && size) return role.byExperienceSize[`${experience}|${size}`] ?? { n: 0, median: null };
  if (experience) return role.byExperience[experience];
  if (size) return role.bySize[size];
  return role;
}

const SORTS = {
  "median-desc": (a, b) => b.stats.median - a.stats.median,
  "median-asc": (a, b) => a.stats.median - b.stats.median,
  "count-desc": (a, b) => b.stats.n - a.stats.n,
  "count-asc": (a, b) => a.stats.n - b.stats.n,
};

const readState = () => ({
  q: search.value.trim(),
  experience: form.elements.experience.value,
  size: form.elements.size.value,
  sort: form.elements.sort.value,
});

/** Фильтры хранятся в адресе, поэтому кнопка «Назад» возвращает к той же выборке. */
function restoreState() {
  const params = new URLSearchParams(location.search);
  search.value = params.get("q") ?? "";
  for (const name of ["experience", "size", "sort"]) {
    const select = form.elements[name];
    if ([...select.options].some((option) => option.value === params.get(name))) select.value = params.get(name);
  }
  return Math.max(1, Number.parseInt(params.get("page"), 10) || 1);
}

function writeState(state, page) {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries({ ...state, page: page > 1 ? String(page) : "" })) {
    if (value && !(name === "sort" && value === "count-desc")) params.set(name, value);
  }
  history.replaceState(null, "", params.size ? `?${params}` : location.pathname);
}

renderWithStatus(["roles"], (roles) => {
  const max = Math.max(...roles.map((role) => role.q3));
  let page = restoreState();
  initRoleComparison(roles);

  function render() {
    const state = readState();
    const query = state.q.toLowerCase();
    const matched = roles
      .filter((role) => `${role.title} ${role.titleRu}`.toLowerCase().includes(query))
      .map((role) => ({ role, stats: pickStats(role, state.experience, state.size) }));
    const found = matched.filter(({ stats }) => isNumber(stats.median)).sort(SORTS[state.sort]);
    const hidden = matched.length - found.length;
    const pages = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
    page = Math.min(page, pages);

    list.replaceChildren(...found.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
      .map(({ role, stats }) => createRoleCard(role, { stats, max: Math.max(max, ...found.map((item) => item.stats.q3)), onDetails: showRoleDetails })));

    if (found.length) {
      summary.textContent = `Найдено: ${formatInteger(found.length)} ${plural(found.length, ["должность", "должности", "должностей"])}.`
        + (hidden ? ` Скрыто: ${hidden}, в выбранном срезе у них меньше 10 записей.` : "");
    } else {
      summary.textContent = hidden
        ? "В выбранном срезе у подходящих должностей меньше 10 записей. Уберите один из фильтров."
        : "По запросу ничего не найдено. Проверьте написание или сбросьте фильтры.";
    }
    renderPagination(pages);
    writeState(state, page);
  }

  function goTo(next) {
    page = next;
    render();
    document.getElementById("catalog").scrollIntoView();
    pagination.querySelector("[aria-current]")?.focus({ preventScroll: true });
  }

  function renderPagination(pages) {
    const button = (text, target, { current = false, disabled = false, label = null } = {}) =>
      el("button", {
        className: `pagination__button${current ? " pagination__button--current" : ""}`,
        text,
        attrs: { type: "button", disabled, "aria-current": current ? "page" : null, "aria-label": label },
        on: { click: () => goTo(target) },
      });
    pagination.replaceChildren(
      button("←", page - 1, { disabled: page === 1, label: "Предыдущая страница" }),
      ...Array.from({ length: pages }, (_, index) =>
        button(String(index + 1), index + 1, { current: index + 1 === page, label: `Страница ${index + 1}` })),
      button("→", page + 1, { disabled: page === pages, label: "Следующая страница" }),
    );
  }

  const update = () => {
    page = 1;
    render();
  };
  search.addEventListener("input", update);
  form.addEventListener("change", update);
  form.addEventListener("submit", (event) => event.preventDefault());
  form.addEventListener("reset", () => {
    search.value = "";
    setTimeout(update); // значения полей меняются после события reset
  });
  render();
});
