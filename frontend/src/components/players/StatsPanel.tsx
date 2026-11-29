import type { PlayerStats } from "../../api/types";
import { useApi } from "../../api/useApi";
import { Card } from "../ui/Card";
import { ErrorNotice } from "../ui/ErrorNotice";
import { PercentText } from "../ui/PercentText";
import { Spinner } from "../ui/Spinner";
import { StatsGrid, type StatItem } from "../ui/StatTile";

export function StatsPanel({ playerId }: { playerId: number }) {
  const query = useApi<PlayerStats>(`/players/${playerId}/stats`);
  if (query.loading) return <Spinner />;
  if (query.error) return <ErrorNotice error={query.error} onRetry={query.reload} />;
  const stats = query.data;
  if (!stats) return null;

  const items: StatItem[] = [
    { label: "Hands", value: stats.hands },
    { label: "VPIP", value: <PercentText stat={stats.vpip} /> },
    { label: "PFR", value: <PercentText stat={stats.pfr} /> },
    { label: "3Bet", value: <PercentText stat={stats.three_bet} /> },
    { label: "Fold to 3Bet", value: <PercentText stat={stats.fold_to_three_bet} /> },
    { label: "Steal", value: <PercentText stat={stats.steal} /> },
    { label: "Limp", value: <PercentText stat={stats.limp} /> },
    { label: "CBet flop", value: <PercentText stat={stats.cbet_flop} /> },
    { label: "Fold to CBet", value: <PercentText stat={stats.fold_to_cbet_flop} /> },
    { label: "WTSD", value: <PercentText stat={stats.went_to_showdown} /> },
    { label: "W$SD", value: <PercentText stat={stats.won_at_showdown} /> },
    { label: "Aggression", value: stats.aggression_factor?.toFixed(2) ?? "—" },
    {
      label: "Avg bet",
      value: stats.average_bet_bb === null ? "—" : `${stats.average_bet_bb.toFixed(2)} bb`,
    },
  ];

  return (
    <Card title="Statistics">
      <StatsGrid items={items} />
    </Card>
  );
}
