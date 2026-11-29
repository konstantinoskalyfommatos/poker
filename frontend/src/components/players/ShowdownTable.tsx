import type { ShowdownHand } from "../../api/types";
import { DataTable, type Column } from "../ui/DataTable";
import { ShowdownRow } from "./ShowdownRow";

const COLUMNS: Column[] = [
  { key: "date", header: "Date" },
  { key: "position", header: "Position" },
  { key: "cards", header: "Cards" },
  { key: "bb", header: "bb", align: "right" },
  { key: "won", header: "Won", align: "right" },
];

export function ShowdownTable({ rows }: { rows: ShowdownHand[] }) {
  return (
    <DataTable
      columns={COLUMNS}
      rows={rows}
      rowKey={(row) => row.game_number}
      renderRow={(row) => <ShowdownRow hand={row} />}
      empty="No showdowns."
    />
  );
}
