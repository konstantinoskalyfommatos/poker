import type { PlayerHand } from "../../api/types";
import { formatDate, formatStakes } from "../../lib/format";
import { MoneyText } from "../ui/MoneyText";

export function PlayerHandRow({ hand }: { hand: PlayerHand }) {
  return (
    <tr className="border-b border-white/[0.04] transition-colors last:border-0 hover:bg-white/[0.03]">
      <td className="py-2.5 font-medium text-slate-200">{formatDate(hand.start_date_utc)}</td>
      <td className="py-2.5 text-slate-400">{hand.position}</td>
      <td className="py-2.5 font-mono tabular-nums text-slate-400">
        {formatStakes(hand.small_blind_amount, hand.big_blind_amount)}
      </td>
      <td className="py-2.5 text-right">
        <MoneyText amount={hand.net} unit="chips" />
      </td>
      <td className="py-2.5 text-right">
        <MoneyText amount={hand.net_bb} unit="bb" />
      </td>
    </tr>
  );
}
