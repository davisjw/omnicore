import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { KIND_LABEL, LANES, ROLE_LABEL, laneOf } from "@/lib/omni/catalog";
import { layoutFabric, siteCircuits, useFleet, type DeviceView, type LinkView } from "@/lib/omni/model";
import { useOmni } from "@/lib/omni/store";
import { Meter, PageHeader, StatusPill } from "@/components/omni/bits";
import type { Health } from "@/lib/omni/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/topology")({
  head: () => ({ meta: [{ title: "Topology · OmniCore" }] }),
  component: TopologyPage,
});

const FLEET_POS: Record<string, { x: number; y: number }> = {
  ridge: { x: 190, y: 140 },
  loft: { x: 190, y: 340 },
  atx: { x: 630, y: 140 },
  ash: { x: 630, y: 340 },
};

function TopologyPage() {
  const fleet = useFleet();
  const setScope = useOmni((s) => s.setScope);
  const circuits = siteCircuits(fleet.links, fleet.allDevices);
  const fabric = fleet.scope !== "all";
  const [selected, setSelected] = useState<string | null>(null);
  const picked =
    fleet.devices.find((device) => device.id === selected) ??
    fleet.devices.find((device) => device.effective === "down") ??
    fleet.devices.find((device) => device.effective === "degraded") ??
    fleet.devices[0];

  return (
    <div>
      <PageHeader
        eyebrow="Topology"
        title={fabric ? `${fleet.scopeSite?.name ?? "Site"} fabric` : "Fleet map"}
        lede={
          fabric
            ? "Lanes run edge to facility. Select a node for its links and live load. Change scope to return to the fleet map."
            : "Four sites, three circuits. Open a site from the scope control to see its fabric."
        }
      />

      {fabric ? (
        <Fabric devices={fleet.devices} links={fleet.links} selectedId={picked?.id} onSelect={setSelected} />
      ) : (
        <FleetMap circuits={circuits} devices={fleet.allDevices} sites={fleet.allSites} onOpen={setScope} />
      )}

      <div className="mt-4 flex flex-col gap-4 lg:flex-row">
        <section className="min-w-0 flex-1 rounded-lg bg-panel p-4 shadow-ring">
          <h2 className="text-sm font-medium text-fg">{fabric ? "Links in this fabric" : "Circuits"}</h2>
          <ul className="mt-2">
            {(fabric ? internalLinks(fleet.links, fleet.devices) : circuits.map((circuit) => ({
              id: circuit.id,
              status: circuit.status,
              medium: circuit.medium,
              util: circuit.util,
              capacityGbps: circuit.capacityGbps,
              label: `${circuit.a.name} — ${circuit.b.name}`,
            }))).map((item) => (
              <li key={item.id} className="flex flex-wrap items-center gap-2 border-b border-line py-3 text-sm last:border-b-0">
                <StatusPill value={item.status} />
                <span className="text-fg">{item.label}</span>
                <span className="font-mono text-xs text-faint">
                  {item.medium} · {item.util}% of {item.capacityGbps} Gbps
                </span>
              </li>
            ))}
          </ul>
        </section>
        <Inspector device={picked} links={fleet.links} devices={fleet.allDevices} />
      </div>
    </div>
  );
}

function FleetMap({
  circuits,
  devices,
  sites,
  onOpen,
}: {
  circuits: ReturnType<typeof siteCircuits>;
  devices: DeviceView[];
  sites: { id: string; name: string; kind: DeviceView["site"]["kind"] }[];
  onOpen: (siteId: string) => void;
}) {
  const known = ["ridge", "loft", "atx", "ash"];
  return (
    <div>
      <div className="hidden overflow-hidden rounded-lg bg-panel shadow-ring md:block">
        <svg viewBox="0 0 820 470" className="h-auto w-full">
          {circuits.map((circuit) => {
            const a = FLEET_POS[circuit.a.id];
            const b = FLEET_POS[circuit.b.id];
            if (!a || !b) return null;
            return (
              <line
                key={circuit.id}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                className={strokeFor(circuit.status)}
                strokeWidth="1.5"
                strokeDasharray={circuit.status === "degraded" ? "5 4" : undefined}
              />
            );
          })}
          {known.map((id) => {
            const siteDevices = devices.filter((device) => device.siteId === id);
            const site = siteDevices[0]?.site ?? sites.find((item) => item.id === id);
            const pos = FLEET_POS[id];
            if (!site || !pos) return null;
            const down = siteDevices.filter((device) => device.effective === "down").length;
            const degraded = siteDevices.filter((device) => device.effective === "degraded").length;
            return (
              <g key={id} className="cursor-pointer" onClick={() => onOpen(id)}>
                <rect x={pos.x - 96} y={pos.y - 36} width="192" height="72" rx="10" className="fill-canvas stroke-line" />
                <text x={pos.x - 80} y={pos.y - 10} fontSize="14" className="fill-fg">
                  {site.name}
                </text>
                <text x={pos.x - 80} y={pos.y + 10} fontSize="11" className="fill-faint">
                  {KIND_LABEL[site.kind]} · {siteDevices.length} nodes
                </text>
                <text x={pos.x - 80} y={pos.y + 26} fontSize="11" className={down ? "fill-crit" : degraded ? "fill-warn" : "fill-ok"}>
                  {down ? `${down} down` : degraded ? `${degraded} degraded` : "Healthy"}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <div className="grid grid-cols-2 gap-3 md:hidden">
        {known.map((id) => {
          const siteDevices = devices.filter((device) => device.siteId === id);
          const site = siteDevices[0]?.site ?? sites.find((item) => item.id === id);
          if (!site) return null;
          return (
            <button key={id} type="button" className="rounded-lg bg-panel p-3 text-left shadow-ring" onClick={() => onOpen(id)}>
              <h2 className="text-sm font-medium text-fg">{site.name}</h2>
              <p className="mt-1 text-xs text-faint">{KIND_LABEL[site.kind]}</p>
              <p className="mt-2 text-xs text-muted">{siteDevices.length} nodes</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Fabric({
  devices,
  links,
  selectedId,
  onSelect,
}: {
  devices: DeviceView[];
  links: LinkView[];
  selectedId?: string;
  onSelect: (id: string) => void;
}) {
  const layout = layoutFabric(devices);
  const visible = new Set(devices.map((device) => device.id));
  const drawn = links.filter((link) => visible.has(link.a) && visible.has(link.b));

  return (
    <div>
      <div className="hidden overflow-hidden rounded-lg bg-panel shadow-ring md:block">
        <svg viewBox={`0 0 ${layout.width} ${layout.height}`} className="h-auto w-full">
          {LANES.map((lane, index) => (
            <text key={lane.id} x={28 + index * 168} y={28} fontSize="11" className="fill-faint">
              {lane.label}
            </text>
          ))}
          {drawn.map((link) => {
            const a = layout.pos.get(link.a);
            const b = layout.pos.get(link.b);
            if (!a || !b) return null;
            return (
              <line
                key={link.id}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                className={strokeFor(link.status)}
                strokeWidth="1.5"
                strokeDasharray={link.status === "degraded" || link.medium === "virtual" ? "4 3" : undefined}
              />
            );
          })}
          {devices.map((device) => {
            const pos = layout.pos.get(device.id);
            if (!pos) return null;
            const selected = device.id === selectedId;
            return (
              <g
                key={device.id}
                role="button"
                tabIndex={0}
                className="cursor-pointer"
                onClick={() => onSelect(device.id)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onSelect(device.id);
                  }
                }}
              >
                <rect
                  x={pos.x - 66}
                  y={pos.y - 24}
                  width="132"
                  height="48"
                  rx="8"
                  className={cn("fill-canvas", selected ? "stroke-copper" : "stroke-line")}
                  strokeWidth={selected ? 1.75 : 1}
                />
                <circle cx={pos.x - 50} cy={pos.y - 8} r="4" className={fillFor(device.effective)} />
                <text x={pos.x - 40} y={pos.y - 4} fontSize="12" className="fill-fg">
                  {device.name}
                </text>
                <text x={pos.x - 50} y={pos.y + 14} fontSize="11" className="fill-faint">
                  {device.mgmtIp}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <div className="grid gap-4 md:hidden">
        {LANES.map((lane) => {
          const group = devices.filter((device) => laneOf(device.role) === lane.id);
          if (!group.length) return null;
          return (
            <section key={lane.id}>
              <h2 className="text-xs tracking-widest text-faint uppercase">{lane.label}</h2>
              <div className="mt-2 grid gap-2">
                {group.map((device) => (
                  <button
                    key={device.id}
                    type="button"
                    onClick={() => onSelect(device.id)}
                    className={cn(
                      "flex h-14 items-center justify-between rounded-lg bg-panel px-3 text-left shadow-ring",
                      device.id === selectedId && "shadow-ring-strong",
                    )}
                  >
                    <span>
                      <span className="block text-sm text-fg">{device.name}</span>
                      <span className="font-mono text-xs text-faint">{device.mgmtIp}</span>
                    </span>
                    <StatusPill value={device.effective} />
                  </button>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

function Inspector({ device, links, devices }: { device?: DeviceView; links: LinkView[]; devices: DeviceView[] }) {
  if (!device) {
    return (
      <aside className="w-full rounded-lg bg-panel p-4 shadow-ring lg:w-80 lg:shrink-0">
        <p className="text-sm text-muted">No nodes in this scope.</p>
      </aside>
    );
  }
  const peers = links.flatMap((link) => {
    const otherId = link.a === device.id ? link.b : link.b === device.id ? link.a : null;
    if (!otherId) return [];
    const other = devices.find((item) => item.id === otherId);
    return [{ link, other }];
  });
  return (
    <aside className="w-full rounded-lg bg-panel p-4 shadow-ring lg:w-80 lg:shrink-0">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-mono text-sm text-fg">{device.name}</h2>
          <p className="mt-1 text-xs text-faint">
            {ROLE_LABEL[device.role]} · {device.site.name}
          </p>
        </div>
        <StatusPill value={device.effective} />
      </div>
      <p className="mt-3 font-mono text-xs text-muted">{device.mgmtIp}</p>
      <div className="mt-4 grid gap-3">
        <Meter value={device.cpuLive} label={device.role === "ups" ? "Load" : "CPU"} />
        {device.role !== "ups" ? <Meter value={device.memLive} label="Memory" /> : null}
        {device.diskLive != null ? <Meter value={device.diskLive} label="Disk" /> : null}
      </div>
      <ul className="mt-4">
        {peers.map(({ link, other }) => (
          <li key={link.id} className="border-t border-line py-2 text-xs text-muted">
            <span className="text-fg">{other?.name ?? "peer"}</span>
            <span className="text-faint">
              {" "}
              · {link.medium} · {link.utilLive}%
            </span>
          </li>
        ))}
      </ul>
      <Link to="/node/$id" params={{ id: device.id }} className="mt-4 inline-flex h-11 items-center text-sm text-copper">
        Open node
      </Link>
    </aside>
  );
}

function internalLinks(links: LinkView[], devices: DeviceView[]) {
  const ids = new Set(devices.map((device) => device.id));
  const names = new Map(devices.map((device) => [device.id, device.name]));
  return links
    .filter((link) => ids.has(link.a) && ids.has(link.b))
    .map((link) => ({
      id: link.id,
      status: link.status,
      medium: link.medium,
      util: link.utilLive,
      capacityGbps: link.capacityGbps,
      label: `${names.get(link.a)} — ${names.get(link.b)}`,
    }));
}

function strokeFor(status: Health | "up" | "degraded" | "down") {
  if (status === "down") return "stroke-crit";
  if (status === "degraded") return "stroke-warn";
  return "stroke-line";
}

function fillFor(status: Health) {
  if (status === "down") return "fill-crit";
  if (status === "degraded") return "fill-warn";
  if (status === "maintenance") return "fill-info";
  return "fill-ok";
}
