import { formatBb, formatBb100, formatChips } from "../../lib/format";

/** The only place that decides win/loss colour. */
export function MoneyText({
  amount,
  unit = "bb",
}: {
  amount: number;
  unit?: "bb" | "bb100" | "chips";
}) {
  const colour =
    amount > 0 ? "text-emerald-400" : amount < 0 ? "text-rose-400" : "text-slate-400";
  const text =
    unit === "bb" ? formatBb(amount) : unit === "bb100" ? formatBb100(amount) : formatChips(amount);
  return <span className={`font-mono tabular-nums ${colour}`}>{text}</span>;
}
