import type { LeakRow } from "../../api/types";
import { DataTable, type Column } from "../ui/DataTable";
import { MoneyText } from "../ui/MoneyText";

const COLUMNS: Column[] = [
  { key: "label", header: "Label" },
  { key: "hands", header: "Hands", align: "right" },
  { key: "net", header: "Net", align: "right" },
  { key: "bb", header: "bb", align: "right" },
  { key: "bb100", header: "bb/100", align: "right" },
];

export function LeaksTable({ title, rows }: { title: string; rows: LeakRow[] }) {
  return (
    <div>
      <h3 className="mb-2 text-[10px] font-medium uppercase tracking-[0.16em] text-slate-500">
        {title}
      </h3>
      <DataTable
        columns={COLUMNS}
        rows={rows}
        rowKey={(row) => row.label}
        renderRow={(row) => (
          <tr className="border-b border-white/[0.04] transition-colors last:border-0 hover:bg-white/[0.03]">
            <td className="py-2.5 font-medium text-slate-200">{row.label}</td>
            <td className="py-2.5 text-right font-mono tabular-nums">{row.hands}</td>
            <td className="py-2.5 text-right font-mono tabular-nums">
              <MoneyText amount={row.net} unit="chips" />
            </td>
            <td className="py-2.5 text-right font-mono tabular-nums">
              <MoneyText amount={row.net_bb} unit="bb" />
            </td>
            <td className="py-2.5 text-right font-mono tabular-nums">
              <MoneyText amount={row.net_bb_per_100} unit="bb100" />
            </td>
          </tr>
        )}
        empty="Nothing to show."
      />
    </div>
  );
}
