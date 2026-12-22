// Общее для всех страниц: меню на узком экране, модальные окна, избранное.
import { initFavorites } from "./favorites.js";
import { initModals } from "./modal.js";

function initMenu() {
  const toggle = document.getElementById("menu-toggle");
  const nav = document.getElementById("menu");
  const setOpen = (open) => {
    nav.classList.toggle("header__nav--open", open);
    toggle.setAttribute("aria-expanded", String(open));
  };
  toggle.addEventListener("click", () => setOpen(toggle.getAttribute("aria-expanded") !== "true"));
  nav.parentElement.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
      setOpen(false);
      toggle.focus();
    }
  });
}

initMenu();
initModals();
initFavorites();
