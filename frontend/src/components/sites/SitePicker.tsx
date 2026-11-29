import type { SiteSummary } from "../../api/types";
import { useApi } from "../../api/useApi";
import { ErrorNotice } from "../ui/ErrorNotice";
import { SelectField } from "../ui/SelectField";
import { Spinner } from "../ui/Spinner";

/** A site dropdown filled from /sites, so a filter cannot be a typo. */
export function SitePicker({
  site,
  onChange,
  label = "Site",
  emptyLabel = "Pick a site",
}: {
  site: string;
  onChange: (site: string) => void;
  label?: string;
  emptyLabel?: string;
}) {
  const query = useApi<SiteSummary[]>("/sites");
  if (query.loading) return <Spinner />;
  if (query.error) return <ErrorNotice error={query.error} onRetry={query.reload} />;

  const names = (query.data ?? []).map((summary) => summary.site_name);
  // Keep a site from the URL selectable even when it currently has no hands.
  if (site && !names.includes(site)) names.unshift(site);

  const options = [
    { value: "", label: emptyLabel },
    ...names.map((name) => ({ value: name, label: name })),
  ];
  return <SelectField label={label} value={site} options={options} onChange={onChange} />;
}
