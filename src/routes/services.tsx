import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { PageHeader, StatusPill, fieldClass } from "@/components/omni/bits";
import { useFleet } from "@/lib/omni/model";
import type { ServiceStatus } from "@/lib/omni/types";

export const Route = createFileRoute("/services")({
  head: () => ({ meta: [{ title: "Services · OmniCore" }] }),
  component: ServicesPage,
});

function ServicesPage() {
  const fleet = useFleet();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<ServiceStatus | "all">("all");
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return fleet.services.filter((service) => {
      if (status !== "all" && service.effective !== status) return false;
      if (!q) return true;
      return `${service.name} ${service.kind} ${service.device.name} ${service.version}`.toLowerCase().includes(q);
    });
  }, [fleet.services, query, status]);
  const down = fleet.services.filter((service) => service.effective !== "healthy").length;

  return (
    <div>
      <PageHeader
        eyebrow="Services"
        title="Workloads"
        lede={`${fleet.services.length} managed services in scope. ${down} need attention. Host state overrides a service that can no longer be reached.`}
      />
      <div className="mb-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem]">
        <input className={fieldClass} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search service or host" />
        <select className={fieldClass} value={status} onChange={(event) => setStatus(event.target.value as ServiceStatus | "all")}>
          <option value="all">All states</option>
          <option value="down">Down</option>
          <option value="degraded">Degraded</option>
          <option value="healthy">Healthy</option>
        </select>
      </div>
      <div className="overflow-hidden rounded-lg bg-panel shadow-ring">
        {rows.length === 0 ? <p className="px-4 py-8 text-sm text-muted">No services match.</p> : null}
        {rows.map((service) => (
          <article key={service.id} className="grid gap-2 border-b border-line px-4 py-3 last:border-b-0 md:grid-cols-[minmax(0,1.2fr)_8rem_minmax(0,1fr)_6rem_6.5rem] md:items-center">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-medium text-fg">{service.name}</h2>
              <p className="text-xs text-faint">{service.kind}</p>
            </div>
            <p className="font-mono text-sm text-muted">:{service.port}</p>
            <Link to="/node/$id" params={{ id: service.device.id }} className="font-mono text-sm text-copper">
              {service.device.name}
            </Link>
            <p className="font-mono text-xs text-faint">{service.version}</p>
            <StatusPill value={service.effective} />
          </article>
        ))}
      </div>
    </div>
  );
}
