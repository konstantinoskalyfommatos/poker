import type { Session } from "../../api/types";
import { formatDateTime } from "../../lib/format";
import { MoneyText } from "../ui/MoneyText";

export function SessionRow({ session }: { session: Session }) {
  return (
    <tr className="border-b border-white/[0.04] transition-colors last:border-0 hover:bg-white/[0.03]">
      <td className="py-2.5 font-medium text-slate-200">
        {formatDateTime(session.start_date_utc)}
      </td>
      <td className="py-2.5 text-slate-400">{formatDateTime(session.end_date_utc)}</td>
      <td className="py-2.5 text-right font-mono tabular-nums">{session.hands}</td>
      <td className="py-2.5 text-right font-mono tabular-nums">
        <MoneyText amount={session.net} unit="chips" />
      </td>
      <td className="py-2.5 text-right font-mono tabular-nums">
        <MoneyText amount={session.net_bb_per_100} unit="bb100" />
      </td>
    </tr>
  );
}
