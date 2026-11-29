import { useSearchParams } from "react-router-dom";

export const FILTER_KEYS = [
  "site",
  "date_from",
  "date_to",
  "big_blind",
  "table_size",
  "game_type",
  "search", // the players page's name box: a filter like any other
] as const;

export type FilterKey = (typeof FILTER_KEYS)[number];
export type Filters = Partial<Record<FilterKey, string>>;

/** Read and write the page's query string. Changing anything resets paging. */
export function useUrlQuery() {
  const [searchParams, setSearchParams] = useSearchParams();

  /** Write one param. `keepPaging` is true only when the write *is* the paging. */
  function setParam(key: string, value: string, keepPaging = false) {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    if (!keepPaging) next.delete("offset"); // a new filter means page one
    setSearchParams(next);
  }

  /** Write several filters at once, as one history entry. */
  function applyFilters(next: Filters) {
    const params = new URLSearchParams(searchParams);
    for (const key of FILTER_KEYS) {
      const value = next[key];
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
    }
    params.delete("offset"); // a new filter set means page one
    setSearchParams(params);
  }

  function clearFilters() {
    const next = new URLSearchParams(searchParams);
    for (const key of FILTER_KEYS) next.delete(key);
    next.delete("offset");
    setSearchParams(next);
  }

  const filters: Filters = {};
  for (const key of FILTER_KEYS) {
    const value = searchParams.get(key);
    if (value) filters[key] = value;
  }

  return {
    filters,
    getParam: (key: string) => searchParams.get(key) ?? "",
    setParam,
    applyFilters,
    clearFilters,
  };
}

/** One canonical string for a filter set: stable order, for keys and dirty checks. */
export function getFiltersKey(filters: Filters): string {
  return FILTER_KEYS.map((key) => `${key}=${filters[key] ?? ""}`).join("&");
}

/** "2026-11-01" -> "2026-11-01T00:00:00" (naive, see gotcha 2). */
function toApiDate(value: string): string {
  return `${value}T00:00:00`;
}

/** "2026-11-30" -> "2026-12-01T00:00:00": the API's date_to is exclusive. */
function toApiDateEnd(value: string): string {
  // Build the date as UTC, so a local timezone cannot shift it back a day.
  const end = new Date(`${value}T00:00:00Z`);
  end.setUTCDate(end.getUTCDate() + 1);
  return `${end.toISOString().slice(0, 10)}T00:00:00`;
}

/** URL filters -> query params the API accepts. */
export function toApiFilters(filters: Filters): Record<string, string> {
  return {
    ...filters,
    ...(filters.date_from ? { date_from: toApiDate(filters.date_from) } : {}),
    ...(filters.date_to ? { date_to: toApiDateEnd(filters.date_to) } : {}),
  };
}
