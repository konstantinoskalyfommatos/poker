import type { PlayerSummary } from "../../api/types";
import { useApi } from "../../api/useApi";
import { getFiltersKey, toApiFilters, useUrlQuery } from "../../lib/filters";
import { HandFilters } from "../hands/HandFilters";
import { Card } from "../ui/Card";
import { ErrorNotice } from "../ui/ErrorNotice";
import { Spinner } from "../ui/Spinner";
import { PlayerTable } from "./PlayerTable";

const LIMIT = 50;

export function PlayersPanel() {
  const { filters, applyFilters, clearFilters } = useUrlQuery();
  // /players has no offset: refine the search instead of paging.
  const query = useApi<PlayerSummary[]>("/players", {
    ...toApiFilters(filters),
    limit: LIMIT,
  });

  return (
    <div className="flex flex-col gap-4">
      <HandFilters
        key={getFiltersKey(filters)}
        filters={filters}
        searchable
        onApply={applyFilters}
        onClear={clearFilters}
      />
      <Card title="Players">
        {query.loading && <Spinner />}
        {query.error && <ErrorNotice error={query.error} onRetry={query.reload} />}
        {query.data && <PlayerTable players={query.data} />}
      </Card>
    </div>
  );
}
