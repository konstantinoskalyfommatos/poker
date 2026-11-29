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
import { formatChips, formatChipsShort, formatDateTime } from "../../lib/format";
import { EmptyNotice } from "../ui/EmptyNotice";

function ProfitTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { value?: number }[];
  label?: string;
}) {
  const value = payload?.[0]?.value;
  if (!active || value === undefined) return null;
  return (
    <div className="rounded-xl border border-white/10 bg-[#0b1211]/95 px-3 py-2 text-xs shadow-xl">
      <div className="text-slate-500">{label ? formatDateTime(label) : "—"}</div>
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

export function EquityGraph({ points }: { points: GraphPoint[] }) {
  if (points.length === 0) return <EmptyNotice message="No hands in this range." />;

  const data = points.map((point) => ({
    date: point.start_date_utc,
    profit: point.cumulative_net,
  }));

  return (
    <div className="h-80 w-full">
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
            dataKey="date"
            tickFormatter={formatDateTime}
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
          <Tooltip content={<ProfitTooltip />} cursor={{ stroke: "#334155" }} />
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
  );
}
