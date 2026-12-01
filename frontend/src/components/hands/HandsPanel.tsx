import type { HandSummary } from "../../api/types";
import { useApi } from "../../api/useApi";
import { getFiltersKey, toApiFilters, useUrlQuery } from "../../lib/filters";
import { Card } from "../ui/Card";
import { ErrorNotice } from "../ui/ErrorNotice";
import { LoadingArea } from "../ui/LoadingArea";
import { Pager } from "../ui/Pager";
import { HandFilters } from "./HandFilters";
import { HandTable } from "./HandTable";

const PAGE_SIZE = 50;

export function HandsPanel() {
  const { filters, getParam, setParam, applyFilters, clearFilters } = useUrlQuery();
  const offset = Number(getParam("offset") || 0);
  const { data, error, loading, reload } = useApi<HandSummary[]>("/hands", {
    ...toApiFilters(filters),
    limit: PAGE_SIZE,
    offset,
  });

  return (
    <div className="flex flex-col gap-4">
      <HandFilters
        key={getFiltersKey(filters)}
        filters={filters}
        onApply={applyFilters}
        onClear={clearFilters}
      />
      <Card>
        {error && <ErrorNotice error={error} onRetry={reload} />}
        <LoadingArea loading={loading}>
          {data && (
            <>
              <HandTable hands={data} />
              <Pager
                offset={offset}
                limit={PAGE_SIZE}
                count={data.length}
                onChange={(next) => setParam("offset", String(next), true)}
              />
            </>
          )}
        </LoadingArea>
      </Card>
    </div>
  );
}
