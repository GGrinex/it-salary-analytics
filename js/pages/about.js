import { fillTable } from "../components.js";
import { formatInteger, formatMoney, formatPercent, renderWithStatus } from "../utils.js";

renderWithStatus(["market"], ({ total, duplicates }) => {
  fillTable("dataset-table", "Набор в цифрах", ["Показатель", "Значение"], [
    ["Записей", formatInteger(total.n)],
    ["Годы", total.years.join("–")],
    ["Должностей всего / в каталоге", `${total.titlesTotal} / ${total.titlesCatalog}`],
    ["Стран всего / в рейтинге", `${total.countriesTotal} / ${total.countriesCatalog}`],
    ["Доля записей из США", formatPercent(total.usShare)],
    ["Полностью совпавших строк", `${formatInteger(duplicates.rows)} (${formatPercent(duplicates.share)})`],
    ["Медиана с повторами", formatMoney(total.median)],
    ["Медиана без повторов", formatMoney(duplicates.medianWithout)],
  ]);
});
