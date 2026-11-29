import { Fragment, type ReactNode } from "react";

import { EmptyNotice } from "./EmptyNotice";

export interface Column {
  key: string;
  header: string;
  align?: "left" | "right";
}

/** The table shell. Rows are components: pass `renderRow={(r) => <HandRow />}`. */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  renderRow,
  empty = "Nothing to show.",
}: {
  columns: Column[];
  rows: T[];
  rowKey: (row: T) => string;
  renderRow: (row: T) => ReactNode;
  empty?: string;
}) {
  if (rows.length === 0) return <EmptyNotice message={empty} />;

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm [&_td]:whitespace-nowrap [&_td]:pr-3 [&_td:last-child]:pr-0 [&_th]:whitespace-nowrap [&_th]:pr-3 [&_th:last-child]:pr-0 sm:[&_td]:pr-4 sm:[&_th]:pr-4">
        <thead>
          <tr className="border-b border-white/[0.07]">
            {columns.map((column) => (
              <th
                key={column.key}
                className={`whitespace-nowrap pb-2 text-[10px] font-medium uppercase tracking-[0.14em] text-slate-500 ${
                  column.align === "right" ? "text-right" : "text-left"
                }`}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <Fragment key={rowKey(row)}>{renderRow(row)}</Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}
