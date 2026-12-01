import { useState } from "react";

import type { GraphPoint } from "../../api/types";
import { useApi } from "../../api/useApi";
import { toApiFilters, useUrlQuery } from "../../lib/filters";
import { Card } from "../ui/Card";
import { ErrorNotice } from "../ui/ErrorNotice";
import { LoadingArea } from "../ui/LoadingArea";
import { SelectField } from "../ui/SelectField";
import { EquityGraph } from "./EquityGraph";
import { GRAPH_ZOOM_WIDTH_CLASSES } from "./graph-zoom";

const GRAPH_MODES = [
  { value: "hands", label: "By hands" },
  { value: "date", label: "By date" },
];

const ZOOM_BUTTON_CLASS =
  "rounded-lg border border-white/10 px-2.5 py-1 text-sm leading-5 text-slate-300 transition-colors hover:border-emerald-400/40 hover:text-emerald-300 disabled:opacity-30 disabled:hover:border-white/10 disabled:hover:text-slate-300";

export function GraphPanel({ playerPath }: { playerPath: string }) {
  const { filters, getParam, setParam } = useUrlQuery();
  const [zoom, setZoom] = useState(0);
  const mode = getParam("graph_by") === "date" ? "date" : "hands";
  const query = useApi<GraphPoint[]>(`${playerPath}/graph`, {
    ...toApiFilters(filters),
    limit: 5000,
  });

  return (
    <Card
      title="Profit curve"
      actions={
        <div className="flex items-end gap-2">
          <SelectField
            label="X axis"
            value={mode}
            options={GRAPH_MODES}
            onChange={(value) => setParam("graph_by", value, true)}
          />
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Zoom out"
              title="Zoom out"
              className={ZOOM_BUTTON_CLASS}
              disabled={zoom === 0}
              onClick={() => setZoom(zoom - 1)}
            >
              −
            </button>
            <button
              type="button"
              aria-label="Zoom in"
              title="Zoom in"
              className={ZOOM_BUTTON_CLASS}
              disabled={zoom === GRAPH_ZOOM_WIDTH_CLASSES.length - 1}
              onClick={() => setZoom(zoom + 1)}
            >
              +
            </button>
          </div>
        </div>
      }
    >
      {query.error && <ErrorNotice error={query.error} onRetry={query.reload} />}
      <LoadingArea loading={query.loading}>
        {query.data && <EquityGraph points={query.data} mode={mode} zoom={zoom} />}
      </LoadingArea>
    </Card>
  );
}
