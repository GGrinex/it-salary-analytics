// Избранные должности: до пяти названий в localStorage и окно сравнения.
import { el, formatInteger, formatMoney, formatPercent, formatRange, loadData } from "./utils.js";
import { createTable, roleUrl } from "./components.js";
import { openModal } from "./modal.js";

const KEY = "it-salary-favorites";
export const LIMIT = 5;
const EVENT = "favorites:change";

let memory = [];

export function getFavorites() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    memory = Array.isArray(saved) ? saved.filter((item) => typeof item === "string").slice(0, LIMIT) : [];
  } catch {
    // хранилище запрещено или повреждено: список живёт до закрытия страницы
  }
  return [...memory];
}

function save(list) {
  memory = list;
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // см. getFavorites
  }
  document.dispatchEvent(new CustomEvent(EVENT));
}

function announce(text) {
  const node = document.getElementById("favorites-message");
  if (node) node.textContent = text;
}

export function toggleFavorite(title) {
  const list = getFavorites();
  if (list.includes(title)) {
    save(list.filter((item) => item !== title));
    announce(`${title}: удалено из избранного`);
    return true;
  }
  if (list.length >= LIMIT) {
    announce(`В избранном уже ${LIMIT} должностей. Удалите одну, чтобы добавить новую.`);
    return false;
  }
  save([...list, title]);
  announce(`${title}: добавлено в избранное`);
  return true;
}

const SVG = "http://www.w3.org/2000/svg";

function createIcon() {
  const icon = document.createElementNS(SVG, "svg");
  icon.setAttribute("class", "favorite__icon");
  icon.setAttribute("viewBox", "0 0 24 24");
  icon.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(SVG, "path");
  path.setAttribute("d", "M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z");
  path.setAttribute("stroke-linejoin", "round");
  icon.append(path);
  return icon;
}

/** Кнопка-звезда. Состояние передаётся атрибутом aria-pressed и модификатором. */
export function createFavoriteButton(title, modifier = "") {
  const label = el("span");
  const button = el("button", { attrs: { type: "button" } }, [createIcon(), label]);
  const update = () => {
    const active = getFavorites().includes(title);
    button.className = ["favorite", modifier, active && "favorite--active"].filter(Boolean).join(" ");
    button.setAttribute("aria-pressed", String(active));
    label.textContent = active ? "В избранном" : "В избранное";
    button.setAttribute("aria-label", `${label.textContent}: ${title}`);
  };
  button.addEventListener("click", () => {
    if (!toggleFavorite(title)) {
      renderModal();
      openModal("modal-favorites", button);
    }
  });
  document.addEventListener(EVENT, update);
  update();
  return button;
}

async function renderModal() {
  const box = document.getElementById("favorites-content");
  const favorites = getFavorites();
  if (!favorites.length) {
    box.replaceChildren(el("p", { text: "Список пуст. Отметьте должность звездой в каталоге, и она появится здесь." }));
    return;
  }
  try {
    const roles = await loadData("roles");
    const selected = favorites.map((title) => roles.find((role) => role.title === title)).filter(Boolean);
    const table = createTable(
      "Сравнение избранных должностей",
      ["Должность", "Медиана", "Q1–Q3", "Записей", "Удалённо"],
      selected.map((role) => [role.title, formatMoney(role.median), formatRange(role), formatInteger(role.n), formatPercent(role.remoteShare)]),
      { sortable: true },
    );
    const list = el("ul", { className: "list" }, selected.map((role) =>
      el("li", {}, [
        el("a", { text: role.title, attrs: { href: roleUrl(role.title), lang: "en" } }),
        " ",
        el("button", {
          className: "button button--link",
          text: "Удалить",
          attrs: { type: "button", "aria-label": `Удалить из избранного: ${role.title}` },
          on: {
            click: () => {
              toggleFavorite(role.title);
              document.querySelector("#modal-favorites [data-modal-close]").focus();
            },
          },
        }),
      ])));
    box.replaceChildren(table, list);
  } catch {
    box.replaceChildren(el("p", { text: "Не удалось загрузить показатели должностей." }));
  }
}

export function initFavorites() {
  const counter = document.getElementById("favorites-count");
  const update = () => {
    counter.textContent = String(getFavorites().length);
    renderModal();
  };
  document.addEventListener(EVENT, update);
  window.addEventListener("storage", (event) => {
    if (event.key === KEY) document.dispatchEvent(new CustomEvent(EVENT));
  });
  counter.textContent = String(getFavorites().length);
  document.getElementById("favorites-open").addEventListener("click", () => {
    announce("");
    renderModal();
  });
}
