// Модальные окна на элементе dialog. Кнопка открытия: data-modal-open="id окна".
let trigger = null;

export function openModal(id, opener = document.activeElement) {
  const dialog = document.getElementById(id);
  if (!dialog || dialog.open) return;
  trigger = opener;
  dialog.showModal(); // фокус остаётся внутри окна, Esc закрывает его
  document.documentElement.style.overflow = "hidden";
}

function onClose() {
  document.documentElement.style.overflow = "";
  if (trigger?.isConnected) trigger.focus();
  trigger = null;
}

export function initModals() {
  document.addEventListener("click", (event) => {
    const opener = event.target.closest("[data-modal-open]");
    if (opener) openModal(opener.dataset.modalOpen, opener);
    if (event.target.closest("[data-modal-close]")) event.target.closest("dialog").close();
  });

  for (const dialog of document.querySelectorAll(".modal")) {
    dialog.addEventListener("close", onClose);
    // клик по фону приходит на сам dialog, клик по содержимому на вложенные элементы
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });
  }
}
