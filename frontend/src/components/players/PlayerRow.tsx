import { Link } from "react-router-dom";

import type { PlayerSummary } from "../../api/types";
import { playerPath } from "../../lib/playerPath";
import { formatDate } from "../../lib/format";
import { Badge } from "../ui/Badge";
import { MoneyText } from "../ui/MoneyText";

export function PlayerRow({ player }: { player: PlayerSummary }) {
  const rowClassName = player.is_hero
    ? "border-b border-emerald-400/10 bg-emerald-400/[0.06] last:border-0"
    : "border-b border-white/[0.04] last:border-0";

  return (
    <tr className={rowClassName}>
      <td className="py-2.5 font-medium text-slate-200">
        <div className="flex items-center gap-2">
          <Link
            to={playerPath(player.site_name, player.name)}
            className="text-slate-200 underline-offset-4 transition-colors hover:text-emerald-300 hover:underline"
          >
            {player.name}
          </Link>
          {player.is_hero && <Badge tone="good">Hero</Badge>}
        </div>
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
