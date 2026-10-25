import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { FieldLabel, PageHeader, StatusPill, btnGhost, btnSolid, fieldClass } from "@/components/omni/bits";
import { ROLE_LABEL } from "@/lib/omni/catalog";
import { ipv4ToInt, useFleet } from "@/lib/omni/model";
import { useOmni } from "@/lib/omni/store";
import type { DeviceRole, Health } from "@/lib/omni/types";

export const Route = createFileRoute("/inventory")({
  head: () => ({ meta: [{ title: "Inventory · OmniCore" }] }),
  component: InventoryPage,
});

const ROLES = Object.keys(ROLE_LABEL) as DeviceRole[];

function InventoryPage() {
  const fleet = useFleet();
  const enroll = useOmni((s) => s.enroll);
  const facts = useOmni((s) => s.facts);
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [role, setRole] = useState<DeviceRole | "all">("all");
  const [status, setStatus] = useState<Health | "all">("all");
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ name: "", siteId: fleet.scopeSite?.id ?? "ridge", role: "server" as DeviceRole, mgmtIp: "" });

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return fleet.devices.filter((device) => {
      if (role !== "all" && device.role !== role) return false;
      if (status !== "all" && device.effective !== status) return false;
      if (!q) return true;
      return [device.name, device.mgmtIp, device.vendor, device.model, device.site.name, ...device.tags].join(" ").toLowerCase().includes(q);
    });
  }, [fleet.devices, query, role, status]);

  return (
    <div>
      <PageHeader
        eyebrow="Inventory"
        title="Nodes"
        lede="Firewalls, hypervisors, storage, and the access layer. Switches and access points list ports you can edit on the node."
        actions={
          <button type="button" className={btnSolid} onClick={() => setOpen((value) => !value)}>
            {open ? "Close" : "Enroll node"}
          </button>
        }
      />

      {open ? (
        <form
          className="mb-4 grid gap-3 rounded-lg bg-panel p-4 shadow-ring sm:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault();
            const name = form.name.trim();
            const ip = form.mgmtIp.trim();
            if (!name) {
              setError("Name the node.");
              return;
            }
            if (ipv4ToInt(ip) == null) {
              setError("Management address must be an IPv4 address.");
              return;
            }
            if (fleet.allDevices.some((device) => device.mgmtIp === ip)) {
              setError("That address is already in the inventory.");
              return;
            }
            const id = enroll({ name, siteId: form.siteId, role: form.role, mgmtIp: ip });
            setError("");
            void navigate({ to: "/node/$id", params: { id } });
          }}
        >
          <FieldLabel label="Name" hint="Hostname as operators will see it. Must be unique in this browser.">
            <input className={fieldClass} value={form.name} aria-label="Name" onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="ridge-pi" />
          </FieldLabel>
          <FieldLabel label="Management IP" hint="IPv4 address used for SNMP, SSH, and the agent. It cannot already be in inventory.">
            <input className={fieldClass} value={form.mgmtIp} aria-label="Management IP" onChange={(event) => setForm({ ...form, mgmtIp: event.target.value })} placeholder="10.10.20.50" />
          </FieldLabel>
          <FieldLabel label="Site" hint="Where the node lives. New sites come from the Sites page.">
            <select className={fieldClass} value={form.siteId} aria-label="Site" onChange={(event) => setForm({ ...form, siteId: event.target.value })}>
              {fleet.allSites.map((site) => (
                <option key={site.id} value={site.id}>
                  {site.name}
                </option>
              ))}
            </select>
          </FieldLabel>
          <FieldLabel label="Role" hint="Switch and access point roles expose port and radio settings after enrollment.">
            <select className={fieldClass} value={form.role} aria-label="Role" onChange={(event) => setForm({ ...form, role: event.target.value as DeviceRole })}>
              {ROLES.map((item) => (
                <option key={item} value={item}>
                  {ROLE_LABEL[item]}
                </option>
              ))}
            </select>
          </FieldLabel>
          {error ? <p className="text-sm text-crit sm:col-span-2">{error}</p> : null}
          <div className="flex gap-2 sm:col-span-2">
            <button type="submit" className={btnSolid}>
              Add to inventory
            </button>
            <button type="button" className={btnGhost} onClick={() => { setOpen(false); setError(""); }}>
              Cancel
            </button>
          </div>
        </form>
      ) : null}

      <div className="mb-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_11rem_11rem]">
        <input className={fieldClass} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, IP, vendor" />
        <select className={fieldClass} value={role} onChange={(event) => setRole(event.target.value as DeviceRole | "all")}>
          <option value="all">All roles</option>
          {ROLES.map((item) => (
            <option key={item} value={item}>
              {ROLE_LABEL[item]}
            </option>
          ))}
        </select>
        <select className={fieldClass} value={status} onChange={(event) => setStatus(event.target.value as Health | "all")}>
          <option value="all">All states</option>
          <option value="down">Down</option>
          <option value="degraded">Degraded</option>
          <option value="maintenance">Maintenance</option>
          <option value="up">Up</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-lg bg-panel shadow-ring">
        <div className="hidden grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,0.8fr)_7rem_6rem] gap-3 border-b border-line px-4 py-2 text-xs tracking-wide text-faint uppercase md:grid">
          <span>Node</span>
          <span>Site</span>
          <span>Address</span>
          <span>Role</span>
          <span>State</span>
        </div>
        {rows.length === 0 ? <p className="px-4 py-8 text-sm text-muted">No nodes match that filter.</p> : null}
        {rows.map((device) => {
          const ports = device.role === "switch" || device.role === "ap";
          const ifaces = facts?.[device.id]?.interfaces ?? [];
          const up = ifaces.filter((item) => item.oper === "up").length;
          const down = ifaces.filter((item) => item.oper === "down" || item.admin === "down").length;
          const poe = ifaces.filter((item) => item.poe === "on").length;
          return (
            <div
              key={device.id}
              className="grid gap-1 border-b border-line px-4 py-3 last:border-b-0 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,0.8fr)_7rem_6rem] md:items-center md:gap-3"
            >
              <span className="min-w-0">
                <Link to="/node/$id" params={{ id: device.id }} className="block truncate font-mono text-sm text-copper">
                  {device.name}
                </Link>
                <span className="block truncate text-xs text-faint">
                  {device.vendor} {device.model}
                  {facts?.[device.id] ? ` · ${facts[device.id].profile}` : ""}
                </span>
                {ports ? (
                  <Link to="/node/$id" params={{ id: device.id }} hash="ports" className="mt-1 block text-xs text-copper">
                    {ifaces.length ? `${up} up · ${down} down${poe ? ` · PoE ${poe}` : ""}` : "Collect ports"}
                  </Link>
                ) : null}
              </span>
              <span className="text-sm text-muted">{device.site.name}</span>
              <span className="font-mono text-sm text-muted">{device.mgmtIp}</span>
              <span className="text-sm text-muted">{ROLE_LABEL[device.role]}</span>
              <StatusPill value={device.effective} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
