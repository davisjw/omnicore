import { useEffect, useMemo, useState } from "react";
import { ACTIVITY, ALERTS, DEVICES, LINKS, SERVICES, SITES, laneOf } from "./catalog";
import { useOmni } from "./store";
import type { Activity, Alert, AlertLifecycle, Device, Health, Link, Service, ServiceStatus, Site } from "./types";

export type DeviceView = Device & {
  site: Site;
  effective: Health;
  cpuLive: number;
  memLive: number;
  diskLive: number | null;
};

export type LinkView = Link & { utilLive: number };

export type ServiceView = Service & {
  device: DeviceView;
  effective: ServiceStatus;
};

export type AlertView = Alert & {
  lifecycle: AlertLifecycle;
  site: Site;
  device?: DeviceView;
};

export type Circuit = {
  id: string;
  a: Site;
  b: Site;
  medium: Link["medium"];
  status: Link["status"];
  util: number;
  capacityGbps: number;
};

export type Fleet = {
  scope: string;
  scopeSite?: Site;
  sites: Site[];
  devices: DeviceView[];
  links: LinkView[];
  services: ServiceView[];
  alerts: AlertView[];
  activity: Activity[];
  openAlerts: number;
  critical: number;
  availability: number;
  watts: number;
  wanUtil: number | null;
  traffic: { i: number; gbps: number }[];
  allDevices: DeviceView[];
  allSites: Site[];
};

const RANK: Record<Health, number> = { down: 0, degraded: 1, maintenance: 2, up: 3 };

export function useNow(ms = 2000) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), ms);
    return () => window.clearInterval(id);
  }, [ms]);
  return now;
}

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function liveValue(base: number, key: string, now: number | null, amp: number) {
  if (now == null) return base;
  const phase = (hash(key) % 628) / 100;
  const wave = Math.sin(now / 4200 + phase) * amp + Math.sin(now / 1700 + phase * 1.7) * amp * 0.35;
  return Math.round(Math.min(99, Math.max(0, base + wave)));
}

function liveUtil(base: number, id: string, status: Link["status"], now: number | null) {
  if (status === "down") return 0;
  return liveValue(base, id, now, status === "degraded" ? 2 : 4);
}

export function series(base: number, key: string, now: number | null, amp: number) {
  const t0 = now ?? 1_700_000_000_000;
  return Array.from({ length: 20 }, (_, i) => {
    const t = t0 - (19 - i) * 60_000;
    return { i, v: liveValue(base, key, now == null ? null : t, amp) };
  });
}

export function ipv4ToInt(ip: string) {
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return null;
  return (((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0) as number;
}

export function inCidr(ip: string, cidr: string) {
  const [base, bitsStr] = cidr.split("/");
  const ipInt = ipv4ToInt(ip);
  const baseInt = base ? ipv4ToInt(base) : null;
  const bits = Number(bitsStr);
  if (ipInt == null || baseInt == null || Number.isNaN(bits)) return false;
  const mask = bits === 0 ? 0 : bits === 32 ? 0xffffffff : (~0 << (32 - bits)) >>> 0;
  return (ipInt & mask) === (baseInt & mask);
}

export function formatUptime(hours: number) {
  if (hours <= 0) return "—";
  if (hours < 48) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
}

export function formatWatts(watts: number) {
  if (watts >= 1000) return `${(watts / 1000).toFixed(2)} kW`;
  return `${watts} W`;
}

export function loadLabel(role: Device["role"]) {
  if (role === "ups") return "Load";
  return "CPU";
}

function effectiveStatus(device: Device, maintenance: Record<string, boolean>): Health {
  if (device.status === "down") return "down";
  if (maintenance[device.id]) return "maintenance";
  return device.status;
}

export function trafficSeries(now: number | null) {
  const t0 = now ?? 0;
  return Array.from({ length: 24 }, (_, i) => {
    const x = t0 - (23 - i) * 60_000;
    const gbps = 4.2 + Math.sin(x / 50000) * 1.1 + Math.sin(x / 13000) * 0.35;
    return { i, gbps: Math.round(gbps * 10) / 10 };
  });
}

export function assemble(input: {
  scope: string;
  customDevices: Device[];
  customLinks: Link[];
  customSites?: Site[];
  alertState: Record<string, AlertLifecycle>;
  maintenance: Record<string, boolean>;
  activity: Activity[];
  now: number | null;
}): Fleet {
  const sitesAll = [...SITES, ...(input.customSites ?? [])];
  const siteMap = new Map(sitesAll.map((site) => [site.id, site]));
  const allDevices: DeviceView[] = [...DEVICES, ...input.customDevices].map((device) => {
    const site = siteMap.get(device.siteId) ?? SITES[0];
    const effective = effectiveStatus(device, input.maintenance);
    const live = effective !== "down";
    return {
      ...device,
      site,
      effective,
      cpuLive: live ? liveValue(device.cpu, `${device.id}:cpu`, input.now, 5) : 0,
      memLive: live && device.role !== "ups" ? liveValue(device.mem, `${device.id}:mem`, input.now, 3) : device.mem,
      diskLive: device.disk == null ? null : liveValue(device.disk, `${device.id}:disk`, input.now, 1),
    };
  });
  const deviceMap = new Map(allDevices.map((device) => [device.id, device]));
  const links: LinkView[] = [...LINKS, ...input.customLinks].map((link) => ({
    ...link,
    utilLive: liveUtil(link.util, link.id, link.status, input.now),
  }));

  const inScope = (siteId: string) => input.scope === "all" || input.scope === siteId;
  const devices = allDevices
    .filter((device) => inScope(device.siteId))
    .sort((a, b) => RANK[a.effective] - RANK[b.effective] || a.name.localeCompare(b.name));
  const deviceIds = new Set(devices.map((device) => device.id));

  const services: ServiceView[] = SERVICES.flatMap((service) => {
    const device = deviceMap.get(service.deviceId);
    if (!device || !deviceIds.has(service.deviceId)) return [];
    const effective: ServiceStatus = device.effective === "down" ? "down" : service.status;
    return [{ ...service, device, effective }];
  });

  const alerts: AlertView[] = ALERTS.filter((alert) => inScope(alert.siteId)).map((alert) => ({
    ...alert,
    lifecycle: input.alertState[alert.id] ?? alert.state,
    site: siteMap.get(alert.siteId) ?? SITES[0],
    device: alert.deviceId ? deviceMap.get(alert.deviceId) : undefined,
  }));

  const open = alerts.filter((alert) => alert.lifecycle === "open");
  const score = devices.reduce((sum, device) => {
    if (device.effective === "up") return sum + 1;
    if (device.effective === "degraded" || device.effective === "maintenance") return sum + 0.5;
    return sum;
  }, 0);
  const uplinks = links.filter(
    (link) => (link.medium === "wan" || link.medium === "vpn") && (deviceIds.has(link.a) || deviceIds.has(link.b)),
  );
  const wanUtil = uplinks.length
    ? Math.round(uplinks.reduce((sum, link) => sum + link.utilLive, 0) / uplinks.length)
    : null;
  const watts = devices.reduce((sum, device) => (device.effective === "down" ? sum : sum + device.watts), 0);

  return {
    scope: input.scope,
    scopeSite: input.scope === "all" ? undefined : siteMap.get(input.scope),
    sites: sitesAll.filter((site) => inScope(site.id)),
    devices,
    links,
    services,
    alerts,
    activity: [...input.activity, ...ACTIVITY].slice(0, 7),
    openAlerts: open.length,
    critical: open.filter((alert) => alert.severity === "critical").length,
    availability: devices.length ? Math.round((score / devices.length) * 100) : 100,
    watts,
    wanUtil,
    traffic: trafficSeries(input.now),
    allDevices,
    allSites: sitesAll,
  };
}

export function useFleet() {
  const scope = useOmni((s) => s.scope);
  const customDevices = useOmni((s) => s.customDevices);
  const customLinks = useOmni((s) => s.customLinks);
  const alertState = useOmni((s) => s.alertState);
  const maintenance = useOmni((s) => s.maintenance);
  const activity = useOmni((s) => s.activity);
  const customSites = useOmni((s) => s.customSites);
  const now = useNow();
  return useMemo(
    () => assemble({ scope, customDevices, customLinks, customSites, alertState, maintenance, activity, now }),
    [scope, customDevices, customLinks, customSites, alertState, maintenance, activity, now],
  );
}

export function siteCircuits(links: LinkView[], devices: DeviceView[]): Circuit[] {
  const siteOf = new Map(devices.map((device) => [device.id, device.site]));
  const map = new Map<string, Circuit>();
  for (const link of links) {
    if (link.medium !== "wan" && link.medium !== "vpn") continue;
    const a = siteOf.get(link.a);
    const b = siteOf.get(link.b);
    if (!a || !b || a.id === b.id) continue;
    const key = [a.id, b.id].sort().join(":");
    const prev = map.get(key);
    if (!prev || link.utilLive > prev.util) {
      map.set(key, {
        id: link.id,
        a,
        b,
        medium: link.medium,
        status: link.status,
        util: link.utilLive,
        capacityGbps: link.capacityGbps,
      });
    }
  }
  return [...map.values()];
}

export function layoutFabric(devices: DeviceView[]) {
  const colW = 168;
  const rowH = 78;
  const padX = 28;
  const padY = 48;
  const groups = ["edge", "fabric", "compute", "access", "facility"].map((lane) =>
    devices.filter((device) => laneOf(device.role) === lane),
  );
  const maxRows = Math.max(1, ...groups.map((group) => group.length));
  const width = padX * 2 + 5 * colW;
  const height = padY + 28 + maxRows * rowH;
  const pos = new Map<string, { x: number; y: number }>();
  groups.forEach((group, col) => {
    group.forEach((device, row) => {
      pos.set(device.id, { x: padX + col * colW + 74, y: padY + row * rowH + 24 });
    });
  });
  return { width, height, pos };
}

export function hostsInPrefix(cidr: string, devices: DeviceView[]) {
  return devices.filter((device) => inCidr(device.mgmtIp, cidr));
}
