import type { SiteSummary } from "../../api/types";
import { useApi } from "../../api/useApi";
import { Card } from "../ui/Card";
import { ErrorNotice } from "../ui/ErrorNotice";
import { Spinner } from "../ui/Spinner";
import { SitesTable } from "./SitesTable";

export function SitesPanel() {
  const { data, error, loading, reload } = useApi<SiteSummary[]>("/sites");

  return (
    <Card title="Sites">
      {loading && <Spinner />}
      {error && <ErrorNotice error={error} onRetry={reload} />}
      {data && <SitesTable sites={data} />}
    </Card>
  );
}
