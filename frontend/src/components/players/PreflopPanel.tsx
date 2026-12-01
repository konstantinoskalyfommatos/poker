import type { PreflopGridData } from "../../api/types";
import { useApi } from "../../api/useApi";
import { toApiFilters, useUrlQuery } from "../../lib/filters";
import { Card } from "../ui/Card";
import { ErrorNotice } from "../ui/ErrorNotice";
import { LoadingArea } from "../ui/LoadingArea";
import { SelectField } from "../ui/SelectField";
import { PreflopGrid } from "./PreflopGrid";

const GRID_METRICS = [
  { value: "profit", label: "Profit" },
  { value: "activity", label: "Activity" },
];

export function PreflopPanel({
  playerPath,
  showdownOnly = false,
}: {
  playerPath: string;
  showdownOnly?: boolean;
}) {
  const { filters, getParam, setParam } = useUrlQuery();
  const position = getParam("position");
  const metric = getParam("grid_metric") === "activity" ? "activity" : "profit";
  const query = useApi<PreflopGridData>(`${playerPath}/preflop-grid`, {
    ...toApiFilters(filters),
    ...(position ? { position } : {}),
  });

  const names = query.data?.positions ?? [];
  // Keep the chosen position selectable even when it has no hands in this range.
  const positions = position && !names.includes(position) ? [position, ...names] : names;

  return (
    <Card
      title="Starting hands"
      actions={
        <div className="flex flex-wrap items-end gap-2 [&>label]:w-28">
          <SelectField
            label="Position"
            value={position}
            options={[
              { value: "", label: "All positions" },
              ...positions.map((name) => ({ value: name, label: name })),
            ]}
            onChange={(value) => setParam("position", value)}
          />
          <SelectField
            label="Colour by"
            value={metric}
            options={GRID_METRICS}
            onChange={(value) => setParam("grid_metric", value, true)}
          />
        </div>
      }
    >
      {showdownOnly && (
        <p className="mb-3 text-xs text-slate-500">
          Built from showdown hands only: other hands do not reveal this player's cards.
        </p>
      )}
      {query.error && <ErrorNotice error={query.error} onRetry={query.reload} />}
      <LoadingArea loading={query.loading}>
        {query.data && <PreflopGrid cells={query.data.cells} metric={metric} />}
      </LoadingArea>
    </Card>
  );
}
