import type { PositionStats } from "../../api/types";
import { DataTable, type Column } from "../ui/DataTable";
import { MoneyText } from "../ui/MoneyText";
import { PercentText } from "../ui/PercentText";

const COLUMNS: Column[] = [
  { key: "position", header: "Position" },
  { key: "hands", header: "Hands", align: "right" },
  { key: "net", header: "Net", align: "right" },
  { key: "vpip", header: "VPIP", align: "right" },
  { key: "pfr", header: "PFR", align: "right" },
  { key: "three_bet", header: "3Bet", align: "right" },
];

export function PositionTable({ rows }: { rows: PositionStats[] }) {
  return (
    <DataTable
      columns={COLUMNS}
      rows={rows}
      rowKey={(row) => row.position}
      empty="No position data."
      renderRow={(row) => (
        <tr className="border-b border-white/[0.04] transition-colors last:border-0 hover:bg-white/[0.03]">
          <td className="py-2.5 font-medium text-slate-200">{row.position}</td>
          <td className="py-2.5 text-right font-mono tabular-nums text-slate-300">{row.hands}</td>
          <td className="py-2.5 text-right">
            <MoneyText amount={row.net_bb} unit="bb" />
          </td>
          <td className="py-2.5 text-right text-slate-300">
            <PercentText stat={row.vpip} showSample={false} />
          </td>
          <td className="py-2.5 text-right text-slate-300">
            <PercentText stat={row.pfr} showSample={false} />
          </td>
          <td className="py-2.5 text-right text-slate-300">
            <PercentText stat={row.three_bet} showSample={false} />
          </td>
        </tr>
      )}
    />
  );
}
