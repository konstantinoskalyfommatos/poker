import { useState } from "react";

import type { FilterKey, Filters } from "../../lib/filters";
import { getFiltersKey } from "../../lib/filters";
import { SitePicker } from "../sites/SitePicker";
import { DateField } from "../ui/DateField";
import { FilterBar } from "../ui/FilterBar";
import { NumberField } from "../ui/NumberField";
import { TextField } from "../ui/TextField";

/** Filters are edited as a draft; the button writes the whole set to the URL. */
export function HandFilters({
  filters,
  searchable = false,
  onApply,
  onClear,
}: {
  filters: Filters;
  searchable?: boolean;
  onApply: (filters: Filters) => void;
  onClear: () => void;
}) {
  const [draft, setDraft] = useState<Filters>(filters);
  const canApply = getFiltersKey(draft) !== getFiltersKey(filters);

  function updateField(key: FilterKey, value: string) {
    setDraft((current) => {
      const next = { ...current };
      if (value) {
        next[key] = value;
      } else {
        delete next[key];
      }
      return next;
    });
  }

  return (
    <FilterBar
      submitLabel={searchable ? "Search" : "Apply"}
      canSubmit={canApply}
      onSubmit={() => onApply(draft)}
      onClear={onClear}
    >
      {searchable && (
        <TextField
          label="Name contains"
          value={draft.search ?? ""}
          onChange={(value) => updateField("search", value)}
        />
      )}
      <SitePicker
        site={draft.site ?? ""}
        emptyLabel="All sites"
        onChange={(value) => updateField("site", value)}
      />
      <DateField
        label="From"
        value={draft.date_from ?? ""}
        onChange={(value) => updateField("date_from", value)}
      />
      <DateField
        label="To"
        value={draft.date_to ?? ""}
        onChange={(value) => updateField("date_to", value)}
      />
      <NumberField
        label="Big blind"
        value={draft.big_blind ?? ""}
        onChange={(value) => updateField("big_blind", value)}
      />
      <NumberField
        label="Table size"
        value={draft.table_size ?? ""}
        onChange={(value) => updateField("table_size", value)}
      />
    </FilterBar>
  );
}
