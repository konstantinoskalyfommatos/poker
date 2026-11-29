import type { Session } from "../../api/types";
import { DataTable, type Column } from "../ui/DataTable";
import { SessionRow } from "./SessionRow";

const COLUMNS: Column[] = [
  { key: "start", header: "Start" },
  { key: "end", header: "End" },
  { key: "hands", header: "Hands", align: "right" },
  { key: "net", header: "Net", align: "right" },
  { key: "bb100", header: "bb/100", align: "right" },
];

export function SessionTable({ sessions }: { sessions: Session[] }) {
  return (
    <DataTable
      columns={COLUMNS}
      rows={sessions}
      rowKey={(session) => `${session.start_date_utc}/${session.end_date_utc}`}
      renderRow={(session) => <SessionRow session={session} />}
      empty="No sessions in this range."
    />
  );
}
