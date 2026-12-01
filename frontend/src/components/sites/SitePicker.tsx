import { useEffect } from "react";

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
  autoSelect = false,
}: {
  site: string;
  onChange: (site: string) => void;
  label?: string;
  emptyLabel?: string;
  autoSelect?: boolean;
}) {
  const query = useApi<SiteSummary[]>("/sites");

  const names = (query.data ?? []).map((summary) => summary.site_name);
  // Keep a site from the URL selectable even when it currently has no hands.
  if (site && !names.includes(site)) names.unshift(site);

  const singleSite = names.length === 1 ? names[0] : "";

  // Nothing to choose when one site is all there is: pick it for the user.
  useEffect(() => {
    if (autoSelect && site === "" && singleSite) onChange(singleSite);
  }, [autoSelect, site, singleSite, onChange]);

  if (query.loading) return <Spinner />;
  if (query.error) return <ErrorNotice error={query.error} onRetry={query.reload} />;

  const options = [
    { value: "", label: emptyLabel },
    ...names.map((name) => ({ value: name, label: name })),
  ];
  return <SelectField label={label} value={site} options={options} onChange={onChange} />;
}
