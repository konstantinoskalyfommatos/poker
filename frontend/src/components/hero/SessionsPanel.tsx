import type { Session } from "../../api/types";
import { useApi } from "../../api/useApi";
import { toApiFilters, useUrlQuery } from "../../lib/filters";
import { Card } from "../ui/Card";
import { ErrorNotice } from "../ui/ErrorNotice";
import { Spinner } from "../ui/Spinner";
import { SessionTable } from "./SessionTable";

export function SessionsPanel({ site }: { site: string }) {
  const { filters } = useUrlQuery();
  const query = useApi<Session[]>(`/hero/${site}/sessions`, {
    ...toApiFilters(filters),
    gap_minutes: 30,
  });

  return (
    <Card title="Sessions">
      {query.loading && <Spinner />}
      {query.error && <ErrorNotice error={query.error} onRetry={query.reload} />}
      {query.data && <SessionTable sessions={query.data} />}
    </Card>
  );
}
