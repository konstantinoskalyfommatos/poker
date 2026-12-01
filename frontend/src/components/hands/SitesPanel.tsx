import type { SiteSummary } from "../../api/types";
import { useApi } from "../../api/useApi";
import { Card } from "../ui/Card";
import { ErrorNotice } from "../ui/ErrorNotice";
import { LoadingArea } from "../ui/LoadingArea";
import { SitesTable } from "./SitesTable";

export function SitesPanel() {
  const { data, error, loading, reload } = useApi<SiteSummary[]>("/sites");

  return (
    <Card title="Sites">
      {error && <ErrorNotice error={error} onRetry={reload} />}
      <LoadingArea loading={loading}>
        {data && <SitesTable sites={data} />}
      </LoadingArea>
    </Card>
  );
}
