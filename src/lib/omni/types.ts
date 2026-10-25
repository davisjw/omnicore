export type SiteKind = "homelab" | "office" | "edge" | "datacenter";

export type DeviceRole =
  | "router"
  | "firewall"
  | "switch"
  | "hypervisor"
  | "server"
  | "nas"
  | "vm"
  | "ap"
  | "ups"
  | "workstation";

export type Health = "up" | "degraded" | "down" | "maintenance";

export type Lane = "edge" | "fabric" | "compute" | "access" | "facility";

export type Site = {
  id: string;
  name: string;
  kind: SiteKind;
  place: string;
  rack: string;
};

export type Device = {
  id: string;
  siteId: string;
  name: string;
  role: DeviceRole;
  vendor: string;
  model: string;
  mgmtIp: string;
  status: Exclude<Health, "maintenance">;
  cpu: number;
  mem: number;
  disk: number | null;
  watts: number;
  uptimeHours: number;
  tags: string[];
};

export type Medium = "fiber" | "copper" | "wireless" | "vpn" | "wan" | "virtual";

export type Link = {
  id: string;
  a: string;
  b: string;
  medium: Medium;
  capacityGbps: number;
  util: number;
  status: "up" | "degraded" | "down";
};

export type ServiceStatus = "healthy" | "degraded" | "down";

export type Service = {
  id: string;
  name: string;
  kind: string;
  deviceId: string;
  port: number;
  status: ServiceStatus;
  version: string;
};

export type Prefix = {
  id: string;
  siteId: string;
  name: string;
  cidr: string;
  vlan: number | null;
  gateway: string;
  description: string;
  allocated: number;
  capacity: number;
};

export type AlertSeverity = "critical" | "warning" | "info";
export type AlertLifecycle = "open" | "acked" | "resolved";

export type Alert = {
  id: string;
  severity: AlertSeverity;
  title: string;
  detail: string;
  siteId: string;
  deviceId?: string;
  ago: string;
  source: string;
  state: AlertLifecycle;
};

export type RunbookEffect =
  | { type: "maintenance"; deviceId: string }
  | { type: "resolve"; alertId: string }
  | { type: "ack"; alertId: string };

export type Runbook = {
  id: string;
  title: string;
  summary: string;
  applies: string;
  minutes: number;
  steps: { title: string; detail: string }[];
  effect?: RunbookEffect;
};

export type Activity = { id: string; ago: string; text: string };

export type EnrollInput = {
  name: string;
  siteId: string;
  role: DeviceRole;
  mgmtIp: string;
};
