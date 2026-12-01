import type { PositionStats } from "../../api/types";
import { useApi } from "../../api/useApi";
import { toApiFilters, useUrlQuery } from "../../lib/filters";
import { Card } from "../ui/Card";
import { ErrorNotice } from "../ui/ErrorNotice";
import { LoadingArea } from "../ui/LoadingArea";
import { PositionTable } from "./PositionTable";

export function PositionPanel({ playerPath }: { playerPath: string }) {
  const { filters } = useUrlQuery();
  const query = useApi<PositionStats[]>(
    `${playerPath}/stats/position`,
    toApiFilters(filters),
  );
  return (
    <Card title="By position">
      {query.error && <ErrorNotice error={query.error} onRetry={query.reload} />}
      <LoadingArea loading={query.loading}>
        {query.data && <PositionTable rows={query.data} />}
      </LoadingArea>
    </Card>
  );
}
