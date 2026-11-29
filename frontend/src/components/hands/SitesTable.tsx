import type { SiteSummary } from "../../api/types";
import { DataTable } from "../ui/DataTable";
import { SiteRow } from "./SiteRow";

const COLUMNS = [
  { key: "site", header: "Site" },
  { key: "hands", header: "Hands", align: "right" as const },
  { key: "players", header: "Players", align: "right" as const },
  { key: "first_hand", header: "First hand" },
  { key: "last_hand", header: "Last hand" },
  { key: "open", header: "", align: "right" as const },
];

export function SitesTable({ sites }: { sites: SiteSummary[] }) {
  return (
    <DataTable
      columns={COLUMNS}
      rows={sites}
      rowKey={(site) => site.site_name}
      renderRow={(site) => <SiteRow site={site} />}
      empty="No sites imported yet."
    />
  );
}
