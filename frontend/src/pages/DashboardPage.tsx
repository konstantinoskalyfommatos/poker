import { useState } from "react";

import { postJson } from "../api/client";
import { HealthPanel } from "../components/hands/HealthPanel";
import { SitesPanel } from "../components/hands/SitesPanel";
import { SyncButton } from "../components/hands/SyncButton";
import { PageHeader } from "../components/ui/PageHeader";

export function DashboardPage() {
  const [busy, setBusy] = useState(false);

  async function syncHands() {
    setBusy(true);
    try {
      await postJson("/sync");
    } finally {
      setBusy(false);
      window.location.reload(); // simplest way to refetch every panel
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Dashboard"
        subtitle="What the database holds"
        actions={<SyncButton onSync={syncHands} busy={busy} />}
      />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,280px)_minmax(0,1fr)]">
        <HealthPanel />
        <SitesPanel />
      </div>
    </div>
  );
}
