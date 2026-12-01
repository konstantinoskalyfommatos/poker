import { useParams } from "react-router-dom";

import type { PlayerSummary } from "../api/types";
import { useApi } from "../api/useApi";
import { GraphPanel } from "../components/players/GraphPanel";
import { LeaksPanel } from "../components/players/LeaksPanel";
import { PlayerHandsPanel } from "../components/players/PlayerHandsPanel";
import { PlayerHeaderPanel } from "../components/players/PlayerHeaderPanel";
import { PositionPanel } from "../components/players/PositionPanel";
import { PreflopPanel } from "../components/players/PreflopPanel";
import { SessionsPanel } from "../components/players/SessionsPanel";
import { ShowdownsPanel } from "../components/players/ShowdownsPanel";
import { StatsPanel } from "../components/players/StatsPanel";
import { StreetPanel } from "../components/players/StreetPanel";
import { TimeseriesPanel } from "../components/players/TimeseriesPanel";
import { ErrorNotice } from "../components/ui/ErrorNotice";
import { Spinner } from "../components/ui/Spinner";
import { playerPath } from "../lib/playerPath";

export function PlayerPage() {
  const { site = "", name = "" } = useParams();
  const path = playerPath(site, name);
  const query = useApi<PlayerSummary>(path);

  if (query.error) return <ErrorNotice error={query.error} onRetry={query.reload} />;
  if (!query.data) return <Spinner />;

  const player = query.data;
  return (
    <div className="flex flex-col gap-6">
      <PlayerHeaderPanel player={player} />
      <StatsPanel playerPath={path} />
      <GraphPanel playerPath={path} />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <PositionPanel playerPath={path} />
        <StreetPanel playerPath={path} />
        <TimeseriesPanel playerPath={path} />
        <PreflopPanel playerPath={path} showdownOnly={!player.is_hero} />
      </div>
      <div
        className={
          player.is_hero ? "grid grid-cols-1 items-start gap-6 lg:grid-cols-2" : ""
        }
      >
        {player.is_hero && <SessionsPanel playerPath={path} />}
        <LeaksPanel playerPath={path} />
      </div>
      <ShowdownsPanel playerPath={path} />
      <PlayerHandsPanel playerPath={path} />
    </div>
  );
}
