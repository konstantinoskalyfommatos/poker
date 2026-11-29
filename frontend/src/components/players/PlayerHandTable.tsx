import type { PlayerHand } from "../../api/types";
import { DataTable, type Column } from "../ui/DataTable";
import { PlayerHandRow } from "./PlayerHandRow";

const COLUMNS: Column[] = [
  { key: "date", header: "Date" },
  { key: "position", header: "Position" },
  { key: "stakes", header: "Stakes" },
  { key: "net", header: "Net", align: "right" },
  { key: "bb", header: "bb", align: "right" },
];

export function PlayerHandTable({ rows }: { rows: PlayerHand[] }) {
  return (
    <DataTable
      columns={COLUMNS}
      rows={rows}
      rowKey={(row) => `${row.site_name}/${row.game_number}`}
      renderRow={(row) => <PlayerHandRow hand={row} />}
      empty="No hands match these filters."
    />
  );
}
