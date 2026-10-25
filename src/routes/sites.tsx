import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { FieldLabel, PageHeader, StatusPill, btnGhost, btnSolid, fieldClass } from "@/components/omni/bits";
import { KIND_LABEL, ALERTS } from "@/lib/omni/catalog";
import { useFleet } from "@/lib/omni/model";
import { useOmni } from "@/lib/omni/store";
import type { SiteKind } from "@/lib/omni/types";

export const Route = createFileRoute("/sites")({
  head: () => ({ meta: [{ title: "Sites · OmniCore" }] }),
  component: SitesPage,
});

const KINDS: SiteKind[] = ["homelab", "office", "edge", "datacenter"];

function SitesPage() {
  const fleet = useFleet();
  const addSite = useOmni((s) => s.addSite);
  const setScope = useOmni((s) => s.setScope);
  const alertState = useOmni((s) => s.alertState);
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ name: "", kind: "homelab" as SiteKind, place: "", rack: "" });

  const openFabric = (id: string) => {
    setScope(id);
    void navigate({ to: "/topology" });
  };

  return (
    <div>
      <PageHeader
        eyebrow="Sites"
        title="Places"
        lede="Define a site, then open its fabric to see what is down. Inventory and addressing follow the scope you set here."
        actions={
          <button type="button" className={btnSolid} onClick={() => setOpen((value) => !value)}>
            {open ? "Close" : "Define site"}
          </button>
        }
      />
      {open ? (
        <form
          className="mb-4 grid gap-3 rounded-lg bg-panel p-4 shadow-ring sm:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault();
            const id = addSite(form);
            if (!id) {
              setError("Name the site. It cannot match one that already exists.");
              return;
            }
            setError("");
            setForm({ name: "", kind: "homelab", place: "", rack: "" });
            setOpen(false);
            openFabric(id);
          }}
        >
          <FieldLabel label="Name" hint="Shown in the scope control and on the fleet map. Must be unique.">
            <input className={fieldClass} value={form.name} aria-label="Name" placeholder="Denver lab" onChange={(event) => setForm({ ...form, name: event.target.value })} />
          </FieldLabel>
          <FieldLabel label="Kind" hint="Homelab, office, edge, or datacenter. Used as a label, not a permission.">
            <select className={fieldClass} value={form.kind} aria-label="Kind" onChange={(event) => setForm({ ...form, kind: event.target.value as SiteKind })}>
              {KINDS.map((kind) => (
                <option key={kind} value={kind}>
                  {KIND_LABEL[kind]}
                </option>
              ))}
            </select>
          </FieldLabel>
          <FieldLabel label="Place" hint="City or room so operators know where to go when something is down.">
            <input className={fieldClass} value={form.place} aria-label="Place" placeholder="Denver" onChange={(event) => setForm({ ...form, place: event.target.value })} />
          </FieldLabel>
          <FieldLabel label="Rack" hint="Rack or closet name. Empty sites start unracked.">
            <input className={fieldClass} value={form.rack} aria-label="Rack" placeholder="A1" onChange={(event) => setForm({ ...form, rack: event.target.value })} />
          </FieldLabel>
          {error ? <p className="text-sm text-crit sm:col-span-2">{error}</p> : null}
          <div className="flex gap-2 sm:col-span-2">
            <button type="submit" className={btnSolid}>
              Add site
            </button>
            <button type="button" className={btnGhost} onClick={() => { setOpen(false); setError(""); }}>
              Cancel
            </button>
          </div>
        </form>
      ) : null}
      <div className="grid gap-3">
        {fleet.allSites.map((site) => {
          const nodes = fleet.allDevices.filter((device) => device.siteId === site.id);
          const down = nodes.filter((device) => device.effective === "down");
          const alerts = ALERTS.filter((alert) => alert.siteId === site.id && (alertState[alert.id] ?? alert.state) === "open");
          return (
            <article key={site.id} className="rounded-lg bg-panel p-4 shadow-ring">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-medium text-fg">{site.name}</h2>
                  <p className="mt-1 text-xs text-faint">
                    {KIND_LABEL[site.kind]} · {site.place} · {site.rack}
                  </p>
                </div>
                <button type="button" className={btnGhost} onClick={() => openFabric(site.id)}>
                  Open fabric
                </button>
              </div>
              <p className="mt-3 text-sm text-muted">
                {nodes.length} nodes · {alerts.length} open alerts · {down.length} down
              </p>
              {down.length ? (
                <ul className="mt-2">
                  {down.map((device) => (
                    <li key={device.id} className="flex flex-wrap items-center gap-2 border-t border-line py-2 text-sm">
                      <StatusPill value={device.effective} />
                      <Link to="/node/$id" params={{ id: device.id }} className="font-mono text-copper">
                        {device.name}
                      </Link>
                      <span className="text-xs text-faint">{device.mgmtIp}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-muted">Nothing down at this site.</p>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
