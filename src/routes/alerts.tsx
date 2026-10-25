import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AlertRow, PageHeader } from "@/components/omni/bits";
import { useFleet } from "@/lib/omni/model";
import type { AlertLifecycle, AlertSeverity } from "@/lib/omni/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/alerts")({
  head: () => ({ meta: [{ title: "Alerts · OmniCore" }] }),
  component: AlertsPage,
});

type Filter = "all" | AlertSeverity | AlertLifecycle;

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "critical", label: "Critical" },
  { id: "warning", label: "Warning" },
  { id: "info", label: "Info" },
  { id: "open", label: "Open" },
  { id: "acked", label: "Acked" },
  { id: "resolved", label: "Resolved" },
];

function AlertsPage() {
  const fleet = useFleet();
  const [filter, setFilter] = useState<Filter>("open");
  const rows = fleet.alerts.filter((alert) => {
    if (filter === "all") return true;
    if (filter === "critical" || filter === "warning" || filter === "info") return alert.severity === filter;
    return alert.lifecycle === filter;
  });

  return (
    <div>
      <PageHeader
        eyebrow="Alerts"
        title="Queue"
        lede="Ack keeps an alert visible. Resolve closes it. Runbooks can do either when the underlying condition is handled."
      />
      <div className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={cn(
              "h-11 rounded-md px-3 text-sm",
              filter === item.id ? "bg-copper text-copper-ink" : "bg-panel text-muted shadow-ring",
            )}
            onClick={() => setFilter(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <section className="rounded-lg bg-panel px-4 shadow-ring">
        {rows.length === 0 ? <p className="py-8 text-sm text-muted">Nothing in this slice of the queue.</p> : null}
        {rows.map((alert) => (
          <AlertRow key={alert.id} alert={alert} />
        ))}
      </section>
    </div>
  );
}
