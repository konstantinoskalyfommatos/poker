const CHIP_FORMAT = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const COUNT_FORMAT = new Intl.NumberFormat("en-US");
const SHORT_CHIP_FORMAT = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0,
});
const DATE_FORMAT = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});
const DATE_TIME_FORMAT = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

/** "+1,234.50" / "-12.00" / "0.00" */
export function formatChips(amount: number): string {
  const sign = amount > 0 ? "+" : "";
  return `${sign}${CHIP_FORMAT.format(amount)}`;
}

/** "1,235": a plain count, no sign. */
export function formatCount(value: number): string {
  return COUNT_FORMAT.format(value);
}

/** "+1,235": a rounded axis label. */
export function formatChipsShort(amount: number): string {
  return `${amount > 0 ? "+" : ""}${SHORT_CHIP_FORMAT.format(amount)}`;
}

/** "+12.34 bb" */
export function formatBb(amount: number): string {
  return `${formatChips(amount)} bb`;
}

/** "+12.3 bb/100" */
export function formatBb100(value: number): string {
  return `${value > 0 ? "+" : ""}${value.toFixed(1)} bb/100`;
}

/** "23.4%" or "—" when the API had no chances to compute it. */
export function formatPercent(value: number | null): string {
  return value === null ? "—" : `${value.toFixed(1)}%`;
}

/** "15 Nov 2026" */
export function formatDate(iso: string): string {
  return DATE_FORMAT.format(new Date(iso));
}

/** "15 Nov, 13:16" */
export function formatDateTime(iso: string): string {
  return DATE_TIME_FORMAT.format(new Date(iso));
}

/** "0.5/1" */
export function formatStakes(smallBlind: number, bigBlind: number): string {
  return `${smallBlind}/${bigBlind}`;
}
