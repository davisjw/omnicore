import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { FieldLabel, PageHeader, fieldClass } from "@/components/omni/bits";
import { ROLE_LABEL } from "@/lib/omni/catalog";
import { useFleet } from "@/lib/omni/model";
import { useOmni } from "@/lib/omni/store";
import type { DeviceRole } from "@/lib/omni/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/interfaces")({
  head: () => ({ meta: [{ title: "Interfaces · OmniCore" }] }),
  component: InterfacesPage,
});

type RoleFilter = "all" | "switch" | "ap" | "router" | "firewall";

function InterfacesPage() {
  const fleet = useFleet();
  const facts = useOmni((s) => s.facts);
  const [role, setRole] = useState<RoleFilter>("all");
  const [state, setState] = useState<"all" | "down" | "admin-down">("all");
  const [query, setQuery] = useState("");

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return fleet.devices.flatMap((device) => {
      if (role !== "all" && device.role !== role) return [];
      const interfaces = facts?.[device.id]?.interfaces ?? [];
      return interfaces.flatMap((iface) => {
        const adminDown = (iface.admin ?? iface.oper) === "down";
        const down = iface.oper === "down" || adminDown;
        if (state === "down" && iface.oper !== "down") return [];
        if (state === "admin-down" && !adminDown) return [];
        const blob = `${device.name} ${iface.name} ${iface.descr} ${device.vendor} ${facts?.[device.id]?.profile ?? ""}`.toLowerCase();
        if (q && !blob.includes(q)) return [];
        return [{ device, iface, down, adminDown }];
      });
    });
  }, [facts, fleet.devices, query, role, state]);

  const downCount = rows.filter((row) => row.down).length;

  return (
    <div>
      <PageHeader
        eyebrow="Interfaces"
        title="Ports"
        lede={`${rows.length} interfaces in this view. ${downCount} are down or admin-down. Cisco, Arista, and Aruba switches and access points use the same editor.`}
      />
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <FieldLabel label="Search" hint="Match a node, interface name, description, vendor, or SNMP profile.">
          <input className={fieldClass} value={query} aria-label="Search" placeholder="Search port or node" onChange={(event) => setQuery(event.target.value)} />
        </FieldLabel>
        <FieldLabel label="Role" hint="Limit the list to switches, access points, routers, or firewalls.">
          <select className={fieldClass} value={role} aria-label="Role" onChange={(event) => setRole(event.target.value as RoleFilter)}>
            <option value="all">All roles</option>
            <option value="switch">Switch</option>
            <option value="ap">Access point</option>
            <option value="router">Router</option>
            <option value="firewall">Firewall</option>
          </select>
        </FieldLabel>
        <FieldLabel label="State" hint="Down is operationally down. Admin-down was shut by an operator.">
          <select className={fieldClass} value={state} aria-label="State" onChange={(event) => setState(event.target.value as "all" | "down" | "admin-down")}>
            <option value="all">All states</option>
            <option value="down">Oper down</option>
            <option value="admin-down">Admin down</option>
          </select>
        </FieldLabel>
      </div>
      <div className="overflow-hidden rounded-lg bg-panel shadow-ring">
        {rows.length === 0 ? <p className="px-4 py-8 text-sm text-muted">No interfaces match. Collect facts from the node if a switch has none yet.</p> : null}
        {rows.map((row) => {
          const hash = row.device.role === "switch" || row.device.role === "ap" ? "ports" : "interfaces";
          return (
            <Link
              key={`${row.device.id}-${row.iface.name}`}
              to="/node/$id"
              params={{ id: row.device.id }}
              hash={hash}
              className="grid gap-1 border-b border-line px-4 py-3 last:border-b-0 hover:bg-raised md:grid-cols-[9rem_minmax(0,1.2fr)_minmax(0,1fr)_8rem] md:items-center"
            >
              <span className="font-mono text-sm text-copper">{row.device.name}</span>
              <span className="min-w-0">
                <span className={cn("block font-mono text-sm", row.down ? "text-crit" : "text-fg")}>{row.iface.name}</span>
                <span className="block truncate text-xs text-faint">{row.iface.descr}</span>
              </span>
              <span className="text-xs text-muted">
                {row.iface.mode ?? "unknown"}
                {row.iface.vlan != null ? ` · vlan ${row.iface.vlan}` : ""}
                {row.iface.poe && row.iface.poe !== "none" ? ` · poe ${row.iface.poe}` : ""}
                <span className="mt-1 block text-faint">
                  {row.device.vendor} · {ROLE_LABEL[row.device.role as DeviceRole]} · {facts?.[row.device.id]?.profile}
                </span>
              </span>
              <span className={cn("text-xs", row.down ? "text-crit" : "text-muted")}>
                {row.iface.admin ?? row.iface.oper}/{row.iface.oper}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
