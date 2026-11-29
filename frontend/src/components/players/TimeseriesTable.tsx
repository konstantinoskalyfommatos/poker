import type { TimeseriesPoint } from "../../api/types";
import { DataTable, type Column } from "../ui/DataTable";
import { MoneyText } from "../ui/MoneyText";

const COLUMNS: Column[] = [
  { key: "period", header: "Period" },
  { key: "hands", header: "Hands", align: "right" },
  { key: "net", header: "Net", align: "right" },
  { key: "bb100", header: "bb/100", align: "right" },
];

export function TimeseriesTable({ rows }: { rows: TimeseriesPoint[] }) {
  return (
    <DataTable
      columns={COLUMNS}
      rows={rows}
      rowKey={(row) => row.period}
      empty="No results in this range."
      renderRow={(row) => (
        <tr className="border-b border-white/[0.04] transition-colors last:border-0 hover:bg-white/[0.03]">
          <td className="py-2.5 font-medium text-slate-200">{row.period}</td>
          <td className="py-2.5 text-right font-mono tabular-nums text-slate-300">{row.hands}</td>
          <td className="py-2.5 text-right">
            <MoneyText amount={row.net} unit="chips" />
          </td>
          <td className="py-2.5 text-right">
            <MoneyText amount={row.net_bb_per_100} unit="bb100" />
          </td>
        </tr>
      )}
    />
  );
}
