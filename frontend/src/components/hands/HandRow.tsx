import type { HandSummary } from "../../api/types";
import { formatChips, formatDate, formatStakes } from "../../lib/format";

export function HandRow({ hand }: { hand: HandSummary }) {
  return (
    <tr className="border-b border-white/[0.04] transition-colors last:border-0 hover:bg-white/[0.03]">
      <td className="py-2.5 font-medium text-slate-200">
        {formatDate(hand.start_date_utc)}
      </td>
      <td className="py-2.5 text-slate-400">{hand.table_name}</td>
      <td className="py-2.5 font-mono tabular-nums text-slate-300">
        {formatStakes(hand.small_blind_amount, hand.big_blind_amount)}
      </td>
      <td className="py-2.5 font-mono tabular-nums text-slate-300">
        {hand.players}/{hand.table_size}
      </td>
      <td className="py-2.5 text-right font-mono tabular-nums text-slate-300">
        {formatChips(hand.pot)}
      </td>
    </tr>
  );
}
