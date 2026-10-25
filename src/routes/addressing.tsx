import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Meter, PageHeader } from "@/components/omni/bits";
import { PREFIXES } from "@/lib/omni/catalog";
import { hostsInPrefix, useFleet } from "@/lib/omni/model";

export const Route = createFileRoute("/addressing")({
  head: () => ({ meta: [{ title: "Addressing · OmniCore" }] }),
  component: AddressingPage,
});

function AddressingPage() {
  const fleet = useFleet();
  const [open, setOpen] = useState<string | null>("p-ridge-srv");
  const prefixes = PREFIXES.filter((prefix) => fleet.scope === "all" || prefix.siteId === fleet.scope);

  return (
    <div>
      <PageHeader
        eyebrow="Addressing"
        title="Prefixes"
        lede="Management, compute, storage, and the documentation-range transit. Allocation is planned capacity, not just the hosts OmniCore polls."
      />
      <div className="grid gap-3">
        {prefixes.map((prefix) => {
          const site = fleet.sites.find((item) => item.id === prefix.siteId);
          const hosts = hostsInPrefix(prefix.cidr, fleet.allDevices);
          const expanded = open === prefix.id;
          const pct = Math.round((prefix.allocated / prefix.capacity) * 100);
          return (
            <section key={prefix.id} className="rounded-lg bg-panel p-4 shadow-ring">
              <button type="button" className="flex w-full flex-wrap items-start justify-between gap-3 text-left" onClick={() => setOpen(expanded ? null : prefix.id)}>
                <span>
                  <span className="block text-sm font-medium text-fg">{prefix.name}</span>
                  <span className="mt-1 block text-xs text-faint">
                    {site?.name ?? "Shared"} · {prefix.description}
                  </span>
                </span>
                <span className="text-right">
                  <span className="block font-mono text-sm text-fg">{prefix.cidr}</span>
                  <span className="mt-1 block text-xs text-faint">{prefix.vlan == null ? "No VLAN" : `VLAN ${prefix.vlan}`}</span>
                </span>
              </button>
              <div className="mt-3">
                <Meter value={pct} label={`${prefix.allocated} of ${prefix.capacity} allocated`} />
              </div>
              {expanded ? (
                <div className="mt-4 border-t border-line pt-3">
                  <p className="text-xs text-faint">Gateway {prefix.gateway}</p>
                  <ul className="mt-2">
                    {hosts.map((host) => (
                      <li key={host.id} className="flex items-center justify-between gap-3 border-b border-line py-2 text-sm last:border-b-0">
                        <Link to="/node/$id" params={{ id: host.id }} className="font-mono text-fg">
                          {host.name}
                        </Link>
                        <span className="font-mono text-muted">{host.mgmtIp}</span>
                      </li>
                    ))}
                    {hosts.length === 0 ? <li className="py-2 text-sm text-muted">No managed hosts in this prefix.</li> : null}
                  </ul>
                </div>
              ) : null}
            </section>
          );
        })}
      </div>
    </div>
  );
}
