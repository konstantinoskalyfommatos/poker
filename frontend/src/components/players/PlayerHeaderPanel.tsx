import type { PlayerSummary } from "../../api/types";
import { useApi } from "../../api/useApi";
import { formatDate } from "../../lib/format";
import { Badge } from "../ui/Badge";
import { ErrorNotice } from "../ui/ErrorNotice";
import { MoneyText } from "../ui/MoneyText";
import { Spinner } from "../ui/Spinner";

const FIGURE_LABEL = "text-[10px] font-medium uppercase tracking-[0.16em] text-slate-500";

/** "Costis200IQ" -> "CO", "Phil Ivey" -> "PI" */
function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function PlayerHeaderPanel({ playerId }: { playerId: number }) {
  const query = useApi<PlayerSummary>(`/players/${playerId}`);
  if (query.loading) return <Spinner />;
  if (query.error) return <ErrorNotice error={query.error} onRetry={query.reload} />;
  const player = query.data;
  if (!player) return null;

  return (
    <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-5 shadow-[0_1px_0_0_rgba(255,255,255,0.04)_inset]">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-emerald-400/10 font-serif text-xl text-emerald-300 ring-1 ring-emerald-400/20">
            {getInitials(player.name)}
          </div>
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-serif text-2xl tracking-tight text-slate-50">{player.name}</h1>
              <Badge>{player.site_name}</Badge>
            </div>
            <p className="text-sm text-slate-400">
              {formatDate(player.first_hand)} – {formatDate(player.last_hand)} ·{" "}
              <span className="font-mono tabular-nums">{player.hands}</span> hands
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-start gap-6 sm:justify-end">
          <div className="text-right">
            <div className={FIGURE_LABEL}>Net</div>
            <div className="mt-1 text-xl">
              <MoneyText amount={player.net} unit="chips" />
            </div>
          </div>
          <div className="text-right">
            <div className={FIGURE_LABEL}>bb/100</div>
            <div className="mt-1">
              <MoneyText amount={player.net_bb_per_100} unit="bb100" />
            </div>
          </div>
          <div className="text-right">
            <div className={FIGURE_LABEL}>Net bb</div>
            <div className="mt-1">
              <MoneyText amount={player.net_bb} unit="bb" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
