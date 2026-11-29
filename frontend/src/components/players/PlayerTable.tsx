import type { PlayerSummary } from "../../api/types";
import { DataTable } from "../ui/DataTable";
import { PlayerRow } from "./PlayerRow";

const COLUMNS = [
  { key: "name", header: "Name" },
  { key: "site", header: "Site" },
  { key: "hands", header: "Hands", align: "right" as const },
  { key: "net", header: "Net", align: "right" as const },
  { key: "bb100", header: "bb/100", align: "right" as const },
  { key: "last_hand", header: "Last hand" },
];

export function PlayerTable({ players }: { players: PlayerSummary[] }) {
  return (
    <DataTable
      columns={COLUMNS}
      rows={players}
      rowKey={(player) => String(player.player_id)}
      renderRow={(player) => <PlayerRow player={player} />}
      empty="No players match these filters."
    />
  );
}
