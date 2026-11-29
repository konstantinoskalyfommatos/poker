import { useParams } from "react-router-dom";

import { PlayerHandsPanel } from "../components/players/PlayerHandsPanel";
import { PlayerHeaderPanel } from "../components/players/PlayerHeaderPanel";
import { PositionPanel } from "../components/players/PositionPanel";
import { PreflopPanel } from "../components/players/PreflopPanel";
import { ShowdownsPanel } from "../components/players/ShowdownsPanel";
import { StatsPanel } from "../components/players/StatsPanel";
import { StreetPanel } from "../components/players/StreetPanel";
import { TimeseriesPanel } from "../components/players/TimeseriesPanel";
import { EmptyNotice } from "../components/ui/EmptyNotice";

export function PlayerPage() {
  const { playerId } = useParams();
  const id = Number(playerId);
  if (!Number.isFinite(id)) return <EmptyNotice message="Bad player id." />;

  return (
    <div className="flex flex-col gap-6">
      <PlayerHeaderPanel playerId={id} />
      <StatsPanel playerId={id} />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <PositionPanel playerId={id} />
        <StreetPanel playerId={id} />
        <TimeseriesPanel playerId={id} />
        <PreflopPanel playerId={id} />
      </div>
      <ShowdownsPanel playerId={id} />
      <PlayerHandsPanel playerId={id} />
    </div>
  );
}
