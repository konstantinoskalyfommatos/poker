import type { Session } from "../../api/types";
import { useApi } from "../../api/useApi";
import { toApiFilters, useUrlQuery } from "../../lib/filters";
import { Card } from "../ui/Card";
import { ErrorNotice } from "../ui/ErrorNotice";
import { LoadingArea } from "../ui/LoadingArea";
import { SessionTable } from "./SessionTable";

export function SessionsPanel({ playerPath }: { playerPath: string }) {
  const { filters } = useUrlQuery();
  const query = useApi<Session[]>(`${playerPath}/sessions`, {
    ...toApiFilters(filters),
    gap_minutes: 30,
  });

  return (
    <Card title="Sessions">
      {query.error && <ErrorNotice error={query.error} onRetry={query.reload} />}
      <LoadingArea loading={query.loading}>
        {query.data && <SessionTable sessions={query.data} />}
      </LoadingArea>
    </Card>
  );
}
