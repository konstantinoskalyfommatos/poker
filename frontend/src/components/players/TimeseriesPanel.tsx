import type { TimeseriesPoint } from "../../api/types";
import { useApi } from "../../api/useApi";
import { toApiFilters, useUrlQuery } from "../../lib/filters";
import { Card } from "../ui/Card";
import { ErrorNotice } from "../ui/ErrorNotice";
import { LoadingArea } from "../ui/LoadingArea";
import { SelectField } from "../ui/SelectField";
import { TimeseriesTable } from "./TimeseriesTable";

const BUCKETS = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
];

export function TimeseriesPanel({ playerPath }: { playerPath: string }) {
  const { filters, getParam, setParam } = useUrlQuery();
  const bucket = getParam("bucket") || "day";
  const query = useApi<TimeseriesPoint[]>(`${playerPath}/stats/timeseries`, {
    ...toApiFilters(filters),
    bucket,
  });

  return (
    <Card
      title="Over time"
      actions={
        <SelectField
          label="Group by"
          value={bucket}
          options={BUCKETS}
          onChange={(value) => setParam("bucket", value, true)}
        />
      }
    >
      {query.error && <ErrorNotice error={query.error} onRetry={query.reload} />}
      <LoadingArea loading={query.loading}>
        {query.data && <TimeseriesTable rows={query.data} />}
      </LoadingArea>
    </Card>
  );
}
