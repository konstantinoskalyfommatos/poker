import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type { GraphPoint } from "../../api/types";
import {
  formatChips,
  formatChipsShort,
  formatCount,
  formatDate,
} from "../../lib/format";
import { EmptyNotice } from "../ui/EmptyNotice";
import { GRAPH_ZOOM_WIDTH_CLASSES } from "./graph-zoom";

export type GraphMode = "date" | "hands";

/** One point per hand, evenly spaced: the "how did I do per hand" curve. */
function getHandSeries(points: GraphPoint[]) {
  return points.map((point, index) => ({
    hand: index + 1,
    date: point.start_date_utc,
    profit: point.cumulative_net,
  }));
}

/** One point per day played: the curve on the last hand of each such day. */
function getDateSeries(points: GraphPoint[]) {
  const lastOfDay = new Map<string, GraphPoint>();
  for (const point of points) lastOfDay.set(point.start_date_utc.slice(0, 10), point);
  return [...lastOfDay.values()].map((point) => ({
    date: point.start_date_utc,
    profit: point.cumulative_net,
  }));
}

/** "Hand #1,235" or "15 Nov 2026", depending on what the X axis shows. */
function formatPointLabel(mode: GraphMode, label: string): string {
  return mode === "hands" ? `Hand #${formatCount(Number(label))}` : formatDate(label);
}

function ProfitTooltip({
  active,
  payload,
  label,
  mode,
}: {
  active?: boolean;
  payload?: { value?: number }[];
  label?: string;
  mode: GraphMode;
}) {
  const value = payload?.[0]?.value;
  if (!active || value === undefined) return null;
  return (
    <div className="rounded-xl border border-white/10 bg-[#0b1211]/95 px-3 py-2 text-xs shadow-xl">
      <div className="text-slate-500">{label ? formatPointLabel(mode, label) : "—"}</div>
      <div
        className={`mt-0.5 font-mono tabular-nums ${
          value >= 0 ? "text-emerald-400" : "text-rose-400"
        }`}
      >
        {formatChips(value)}
      </div>
    </div>
  );
}

export function EquityGraph({
  points,
  mode,
  zoom,
}: {
  points: GraphPoint[];
  mode: GraphMode;
  zoom: number;
}) {
  if (points.length === 0) return <EmptyNotice message="No hands in this range." />;

  const byHands = mode === "hands";
  const data = byHands ? getHandSeries(points) : getDateSeries(points);

  return (
    <div className="overflow-x-auto">
      <div className={`h-80 ${GRAPH_ZOOM_WIDTH_CLASSES[zoom] ?? "w-full"}`}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <defs>
              <linearGradient id="profitFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#34d399" stopOpacity={0.28} />
                <stop offset="100%" stopColor="#34d399" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 6" vertical={false} stroke="#1e293b" />
            <XAxis
              dataKey={byHands ? "hand" : "date"}
              tickFormatter={byHands ? (label) => formatCount(Number(label)) : formatDate}
              minTickGap={48}
              tickLine={false}
              axisLine={false}
              tick={{ fill: "#64748b", fontSize: 11 }}
            />
            <YAxis
              tickFormatter={formatChipsShort}
              width={64}
              tickLine={false}
              axisLine={false}
              tick={{ fill: "#64748b", fontSize: 11 }}
            />
            <ReferenceLine y={0} stroke="#334155" strokeDasharray="4 4" />
            <Tooltip content={<ProfitTooltip mode={mode} />} cursor={{ stroke: "#334155" }} />
            <Area
              type="monotone"
              dataKey="profit"
              stroke="#34d399"
              strokeWidth={2}
              fill="url(#profitFill)"
              dot={false}
              activeDot={{ r: 4, fill: "#34d399", stroke: "#060a09", strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
