import { createRoleCard } from "../components.js";
import { showRoleDetails } from "../role-modal.js";
import { compareText, formatInteger, formatMoney, formatPercent, formatRange, renderWithStatus, setText } from "../utils.js";

renderWithStatus(["market", "roles"], (market, roles) => {
  const { total, experience } = market;
  const level = (code) => experience.find((item) => item.code === code).median;

  setText("hero-median", formatMoney(total.median));
  setText("hero-caption",
    `Медиана по набору за ${total.years.join("–")} годы, средняя зарплата ${formatMoney(total.mean)}. У старших специалистов медиана ${compareText(level("SE"), level("EN"), "у начинающих")}: ${formatMoney(level("SE"))} и ${formatMoney(level("EN"))}.`);
  setText("kpi-records", formatInteger(total.n));
  setText("kpi-remote", formatPercent(total.remoteShare));
  setText("kpi-range", formatRange(total));

  const popular = [...roles].sort((a, b) => b.n - a.n).slice(0, 3);
  const max = Math.max(...roles.map((role) => role.q3));
  document.getElementById("popular-roles").replaceChildren(
    ...popular.map((role) => createRoleCard(role, { max, onDetails: showRoleDetails })),
  );
});
