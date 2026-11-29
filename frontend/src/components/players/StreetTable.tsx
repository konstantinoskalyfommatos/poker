import type { StreetStats } from "../../api/types";
import { DataTable, type Column } from "../ui/DataTable";

const COLUMNS: Column[] = [
  { key: "street", header: "Street" },
  { key: "hands", header: "Hands", align: "right" },
  { key: "bets", header: "Bets", align: "right" },
  { key: "raises", header: "Raises", align: "right" },
  { key: "calls", header: "Calls", align: "right" },
  { key: "folds", header: "Folds", align: "right" },
  { key: "checks", header: "Checks", align: "right" },
  { key: "average_bet", header: "Avg bet", align: "right" },
];

/** Preflop and showdown rows have no bet size, so the API sends null. */
function formatAverageBet(value: number | null): string {
  return value === null ? "—" : `${value.toFixed(2)} bb`;
}

export function StreetTable({ rows }: { rows: StreetStats[] }) {
  return (
    <DataTable
      columns={COLUMNS}
      rows={rows}
      rowKey={(row) => row.street}
      empty="No street data."
      renderRow={(row) => (
        <tr className="border-b border-white/[0.04] transition-colors last:border-0 hover:bg-white/[0.03]">
          <td className="py-2.5 font-medium text-slate-200">{row.street}</td>
          <td className="py-2.5 text-right font-mono tabular-nums text-slate-300">{row.hands}</td>
          <td className="py-2.5 text-right font-mono tabular-nums text-slate-300">{row.bets}</td>
          <td className="py-2.5 text-right font-mono tabular-nums text-slate-300">{row.raises}</td>
          <td className="py-2.5 text-right font-mono tabular-nums text-slate-300">{row.calls}</td>
          <td className="py-2.5 text-right font-mono tabular-nums text-slate-300">{row.folds}</td>
          <td className="py-2.5 text-right font-mono tabular-nums text-slate-300">{row.checks}</td>
          <td className="py-2.5 text-right font-mono tabular-nums text-slate-400">
            {formatAverageBet(row.average_bet_bb)}
          </td>
        </tr>
      )}
    />
  );
}
