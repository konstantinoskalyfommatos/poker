import type { Leaks } from "../../api/types";
import { useApi } from "../../api/useApi";
import { toApiFilters, useUrlQuery } from "../../lib/filters";
import { Card } from "../ui/Card";
import { ErrorNotice } from "../ui/ErrorNotice";
import { LoadingArea } from "../ui/LoadingArea";
import { LeaksTable } from "./LeaksTable";

export function LeaksPanel({ playerPath }: { playerPath: string }) {
  const { filters } = useUrlQuery();
  const query = useApi<Leaks>(`${playerPath}/leaks`, { ...toApiFilters(filters) });

  return (
    <Card title="Leaks">
      {query.error && <ErrorNotice error={query.error} onRetry={query.reload} />}
      <LoadingArea loading={query.loading}>
        {query.data && (
          <>
            <LeaksTable title="By position" rows={query.data.by_position} />
            <div className="mt-6">
              <LeaksTable title="By stakes" rows={query.data.by_stakes} />
            </div>
          </>
        )}
      </LoadingArea>
    </Card>
  );
}
