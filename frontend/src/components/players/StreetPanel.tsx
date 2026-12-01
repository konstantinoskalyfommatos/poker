import type { StreetStats } from "../../api/types";
import { useApi } from "../../api/useApi";
import { toApiFilters, useUrlQuery } from "../../lib/filters";
import { Card } from "../ui/Card";
import { ErrorNotice } from "../ui/ErrorNotice";
import { LoadingArea } from "../ui/LoadingArea";
import { StreetTable } from "./StreetTable";

export function StreetPanel({ playerPath }: { playerPath: string }) {
  const { filters } = useUrlQuery();
  const query = useApi<StreetStats[]>(`${playerPath}/stats/street`, toApiFilters(filters));
  return (
    <Card title="By street">
      {query.error && <ErrorNotice error={query.error} onRetry={query.reload} />}
      <LoadingArea loading={query.loading}>
        {query.data && <StreetTable rows={query.data} />}
      </LoadingArea>
    </Card>
  );
}
