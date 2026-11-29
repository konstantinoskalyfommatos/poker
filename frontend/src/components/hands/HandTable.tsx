import type { HandSummary } from "../../api/types";
import { DataTable } from "../ui/DataTable";
import { HandRow } from "./HandRow";

const COLUMNS = [
  { key: "date", header: "Date" },
  { key: "table", header: "Table" },
  { key: "stakes", header: "Stakes" },
  { key: "players", header: "Players" },
  { key: "pot", header: "Pot", align: "right" as const },
];

export function HandTable({ hands }: { hands: HandSummary[] }) {
  return (
    <DataTable
      columns={COLUMNS}
      rows={hands}
      rowKey={(hand) => `${hand.site_name}/${hand.game_number}`}
      renderRow={(hand) => <HandRow hand={hand} />}
      empty="No hands match these filters."
    />
  );
}
