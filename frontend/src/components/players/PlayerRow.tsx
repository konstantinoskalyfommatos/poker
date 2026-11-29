import { Link } from "react-router-dom";

import type { PlayerSummary } from "../../api/types";
import { formatDate } from "../../lib/format";
import { MoneyText } from "../ui/MoneyText";

export function PlayerRow({ player }: { player: PlayerSummary }) {
  return (
    <tr className="border-b border-white/[0.04] transition-colors last:border-0 hover:bg-white/[0.03]">
      <td className="py-2.5 font-medium text-slate-200">
        <Link
          to={`/players/${player.player_id}`}
          className="text-slate-200 underline-offset-4 transition-colors hover:text-emerald-300 hover:underline"
        >
          {player.name}
        </Link>
      </td>
      <td className="py-2.5 text-slate-400">{player.site_name}</td>
      <td className="py-2.5 text-right font-mono tabular-nums">{player.hands}</td>
      <td className="py-2.5 text-right">
        <MoneyText amount={player.net} unit="chips" />
      </td>
      <td className="py-2.5 text-right">
        <MoneyText amount={player.net_bb_per_100} unit="bb100" />
      </td>
      <td className="py-2.5 text-slate-400">{formatDate(player.last_hand)}</td>
    </tr>
  );
}
