import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { KIND_LABEL, PREFIXES } from "@/lib/omni/catalog";
import { formatWatts, siteCircuits, useFleet } from "@/lib/omni/model";
import { useOmni } from "@/lib/omni/store";
import { Kpi, Meter, PageHeader, StatusPill, TrafficChart } from "@/components/omni/bits";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Overview · OmniCore" }] }),
  component: OverviewPage,
});

function OverviewPage() {
  const fleet = useFleet();
  const setScope = useOmni((s) => s.setScope);
  const navigate = useNavigate();
  const title = fleet.scopeSite ? fleet.scopeSite.name : "Fleet";
  const lede = fleet.scopeSite
    ? `${fleet.scopeSite.place} · ${fleet.scopeSite.rack}. Scoped out of the wider fleet.`
    : "One console from the garage rack to the Ashburn cage. Scope a site, or drill into a node.";
  const circuits = siteCircuits(fleet.links, fleet.allDevices).filter(
    (circuit) => fleet.scope === "all" || circuit.a.id === fleet.scope || circuit.b.id === fleet.scope,
  );
  const prefixes = PREFIXES.filter((prefix) => fleet.scope === "all" || prefix.siteId === fleet.scope);
  const attention = fleet.services.filter((service) => service.effective !== "healthy").length;
  const openSite = (id: string) => {
    setScope(id);
    void navigate({ to: "/topology" });
  };

  return (
    <div>
      <PageHeader eyebrow="Overview" title={title} lede={lede} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Availability" value={`${fleet.availability}%`} hint={`${fleet.devices.length} nodes in scope`} />
        <Kpi label="Open alerts" value={String(fleet.openAlerts)} hint={fleet.critical ? `${fleet.critical} critical` : "None critical"} to="/alerts" />
        <Kpi label="Uplink" value={fleet.wanUtil == null ? "—" : `${fleet.wanUtil}%`} hint="Mean WAN and VPN use" to="/topology" />
        <Kpi label="Draw" value={formatWatts(fleet.watts)} hint="Nameplate, down hosts excluded" />
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <Link to="/services" className="rounded-lg bg-panel px-4 py-3 shadow-ring hover:bg-raised">
          <p className="text-xs tracking-wide text-muted uppercase">Workloads</p>
          <p className="mt-2 font-mono text-2xl font-medium tabular-nums text-fg">{fleet.services.length}</p>
          <p className="mt-1 text-xs text-faint">Services running on hosts in scope</p>
        </Link>
        <Link to="/services" className="rounded-lg bg-panel px-4 py-3 shadow-ring hover:bg-raised">
          <p className="text-xs tracking-wide text-muted uppercase">Services</p>
          <p className="mt-2 font-mono text-2xl font-medium tabular-nums text-fg">{attention}</p>
          <p className="mt-1 text-xs text-faint">Degraded or down</p>
        </Link>
        <Link to="/addressing" className="rounded-lg bg-panel px-4 py-3 shadow-ring hover:bg-raised">
          <p className="text-xs tracking-wide text-muted uppercase">Prefixes</p>
          <p className="mt-2 font-mono text-2xl font-medium tabular-nums text-fg">{prefixes.length}</p>
          <p className="mt-1 text-xs text-faint">Addressing plan in scope</p>
        </Link>
      </div>

      <div className="mt-4 flex flex-col gap-4 lg:flex-row">
        <div className="order-2 flex min-w-0 flex-1 flex-col gap-4 lg:order-1">
          <section className="rounded-lg bg-panel p-4 shadow-ring">
            <div className="flex items-baseline justify-between gap-3">
              <Link to="/sites" className="text-sm font-medium text-fg">
                Sites
              </Link>
              <Link to="/topology" className="text-xs text-copper">
                Fleet map
              </Link>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {fleet.sites.map((site) => {
                const nodes = fleet.allDevices.filter((device) => device.siteId === site.id);
                const alerts = fleet.alerts.filter((alert) => alert.siteId === site.id && alert.lifecycle === "open");
                const score = nodes.reduce((sum, device) => {
                  if (device.effective === "up") return sum + 1;
                  if (device.effective === "degraded" || device.effective === "maintenance") return sum + 0.5;
                  return sum;
                }, 0);
                const availability = nodes.length ? Math.round((score / nodes.length) * 100) : 100;
                const top = alerts.find((alert) => alert.severity === "critical") ?? alerts[0];
                return (
                  <button key={site.id} type="button" className="rounded-lg bg-canvas p-3 text-left hover:bg-raised" onClick={() => openSite(site.id)}>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-medium text-fg">{site.name}</h3>
                        <p className="mt-1 text-xs text-faint">
                          {site.place} · {site.rack}
                        </p>
                      </div>
                      <span className="text-xs text-faint">{KIND_LABEL[site.kind]}</span>
                    </div>
                    <div className="mt-3">
                      <Meter value={availability} label="Availability" intent="good" />
                    </div>
                    <p className="mt-3 text-xs text-muted">
                      {nodes.length} nodes · {alerts.length} open
                    </p>
                    <p className="mt-1 text-sm text-pretty text-muted">{top ? top.title : "Quiet. No open alerts."}</p>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="rounded-lg bg-panel p-4 shadow-ring">
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <Link to="/topology" className="text-sm font-medium text-fg">
                Circuits
              </Link>
              <p className="text-xs text-faint">Aggregate Gbps, last 24 samples</p>
            </div>
            <ul className="mb-3">
              {circuits.map((circuit) => (
                <li key={circuit.id} className="flex flex-wrap items-center gap-2 border-b border-line py-2 text-sm last:border-b-0">
                  <StatusPill value={circuit.status} />
                  <button type="button" className="text-copper" onClick={() => openSite(circuit.a.id)}>
                    {circuit.a.name}
                  </button>
                  <span className="text-faint">—</span>
                  <button type="button" className="text-copper" onClick={() => openSite(circuit.b.id)}>
                    {circuit.b.name}
                  </button>
                  <span className="font-mono text-xs text-faint">
                    {circuit.medium} · {circuit.util}%
                  </span>
                </li>
              ))}
              {circuits.length === 0 ? <li className="py-2 text-sm text-muted">No WAN or VPN circuits in this scope.</li> : null}
            </ul>
            <TrafficChart data={fleet.traffic} />
          </section>
        </div>

        <div className="order-1 flex w-full flex-col gap-4 lg:order-2 lg:w-80 lg:shrink-0">
          <section className="rounded-lg bg-panel p-4 shadow-ring">
            <div className="flex items-center justify-between">
              <Link to="/alerts" className="text-sm font-medium text-fg">
                Open alerts
              </Link>
              <Link to="/alerts" className="text-xs text-copper">
                Queue
              </Link>
            </div>
            <ul className="mt-2">
              {fleet.alerts
                .filter((alert) => alert.lifecycle === "open")
                .slice(0, 5)
                .map((alert) => (
                  <li key={alert.id} className="border-b border-line py-3 last:border-b-0">
                    <div className="flex items-center gap-2">
                      <StatusPill value={alert.severity} />
                      <span className="font-mono text-xs text-faint">{alert.ago}</span>
                    </div>
                    {alert.device ? (
                      <Link to="/node/$id" params={{ id: alert.device.id }} className="mt-2 block text-sm text-fg">
                        {alert.title}
                      </Link>
                    ) : (
                      <Link to="/alerts" className="mt-2 block text-sm text-fg">
                        {alert.title}
                      </Link>
                    )}
                    <button type="button" className="mt-1 text-xs text-copper" onClick={() => openSite(alert.site.id)}>
                      {alert.site.name}
                    </button>
                  </li>
                ))}
              {fleet.openAlerts === 0 ? <li className="py-4 text-sm text-muted">Nothing open in this scope.</li> : null}
            </ul>
          </section>

          <section className="rounded-lg bg-panel p-4 shadow-ring">
            <Link to="/events" className="text-sm font-medium text-fg">
              Activity
            </Link>
            <ul className="mt-2">
              {fleet.activity.map((item) => (
                <li key={item.id} className="border-b border-line py-3 last:border-b-0">
                  <Link to="/events" className="text-sm text-fg">
                    {item.text}
                  </Link>
                  <p className="mt-1 font-mono text-xs text-faint">{item.ago}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
