// Общие функции: загрузка данных, форматирование, создание элементов.
export const NO_DATA = "нет данных";

const NBSP = "\u00a0";
const integer = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 });
const decimal = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 1 });

export function isNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}

export function formatInteger(value) {
  return isNumber(value) ? integer.format(value) : NO_DATA;
}

export function formatMoney(value) {
  return isNumber(value) ? `${integer.format(value)}${NBSP}$` : NO_DATA;
}

export function formatPercent(value) {
  return isNumber(value) ? `${decimal.format(value)}${NBSP}%` : NO_DATA;
}

export function formatFactor(value) {
  return isNumber(value) ? String(value).replace(".", ",") : NO_DATA;
}

export function formatRange(stats) {
  if (!isNumber(stats?.q1) || !isNumber(stats?.q3)) return NO_DATA;
  return `${integer.format(stats.q1)}${NBSP}– ${formatMoney(stats.q3)}`;
}

/** Выбирает форму слова: plural(5, ["запись", "записи", "записей"]). */
export function plural(count, forms) {
  const tens = Math.abs(count) % 100;
  const ones = tens % 10;
  if (tens > 10 && tens < 20) return forms[2];
  if (ones === 1) return forms[0];
  if (ones > 1 && ones < 5) return forms[1];
  return forms[2];
}

export function formatRecords(count) {
  return `${formatInteger(count)}${NBSP}${plural(count, ["запись", "записи", "записей"])}`;
}

/** Сравнение с опорным значением: «на 18 % выше, чем в офисе» или «почти такая же, как в офисе». */
export function compareText(value, base, object) {
  if (!isNumber(value) || !isNumber(base) || base === 0) return NO_DATA;
  const percent = Math.round((value / base - 1) * 100);
  if (percent === 0) return `почти такая же, как ${object}`;
  return `на ${Math.abs(percent)}${NBSP}% ${percent > 0 ? "выше" : "ниже"}, чем ${object}`;
}

/** Создаёт элемент. Текст вставляется через textContent, поэтому HTML из данных не выполняется. */
export function el(tag, { className, text, attrs = {}, on = {} } = {}, children = []) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  for (const [name, value] of Object.entries(attrs)) {
    if (value !== null && value !== undefined && value !== false) node.setAttribute(name, value === true ? "" : value);
  }
  for (const [type, handler] of Object.entries(on)) node.addEventListener(type, handler);
  node.append(...children.filter(Boolean));
  return node;
}

export function setText(id, text) {
  const node = document.getElementById(id);
  if (node) node.textContent = text;
}

export function cssVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

const cache = new Map();

/** Загружает файл из папки data. Повторный запрос берётся из памяти. */
export function loadData(name) {
  if (!cache.has(name)) {
    const request = fetch(`./data/${name}.json`).then((response) => {
      if (!response.ok) throw new Error(`Файл ${name}.json: код ответа ${response.status}`);
      return response.json();
    });
    request.catch(() => cache.delete(name));
    cache.set(name, request);
  }
  return cache.get(name);
}

/** Показывает загрузку, затем вызывает render; при сбое выводит сообщение об ошибке. */
export async function renderWithStatus(names, render) {
  const status = document.getElementById("status");
  try {
    const data = await Promise.all(names.map(loadData));
    status.className = "status";
    status.textContent = "";
    status.hidden = true;
    await render(...data);
  } catch (error) {
    console.error(error);
    status.hidden = false;
    status.className = "status status--error";
    status.setAttribute("role", "alert");
    status.textContent = "Не удалось загрузить данные. Проверьте соединение и обновите страницу.";
  }
}
