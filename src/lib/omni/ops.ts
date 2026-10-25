import { DEVICES, PREFIXES } from "./catalog";

export type JobStatus = "pending" | "running" | "success" | "failed" | "cancelled" | "timeout";
export type Transport = "auto" | "agent" | "ssh" | "ansible" | "snmp";

export type Job = {
  id: string;
  deviceId: string;
  command: string;
  requested: Transport;
  transport: Transport;
  status: JobStatus;
  exitCode: number | null;
  stdout: string;
  stderr: string;
  ago: string;
  timeoutSeconds: number;
};

export type Agent = {
  id: string;
  deviceId: string;
  language: "go" | "python";
  version: string;
  status: "online" | "offline";
  heartbeat: string;
  buffer: number;
};

export type FleetEvent = {
  id: string;
  type: string;
  source: string;
  payload: string;
  ago: string;
};

export type Rule = {
  id: string;
  name: string;
  description: string;
  eventType: string;
  action: string;
  enabled: boolean;
  priority: number;
};

export type Schedule = {
  id: string;
  name: string;
  kind: "cron" | "interval" | "once";
  expression: string;
  eventType: string;
  enabled: boolean;
  last: string;
};

export type Template = {
  id: string;
  name: string;
  kind: "config" | "script" | "snmp";
  description: string;
  body: string;
  lastApplied: string;
};

export type WorkflowStep = { id: string; type: string; extras: string };

export type WorkflowDef = {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  steps: WorkflowStep[];
};

export type WorkflowRun = {
  id: string;
  workflowId: string;
  deviceId: string;
  vars: string;
  status: JobStatus;
  log: string[];
  ago: string;
};

export type Credential = {
  id: string;
  deviceId: string;
  label: string;
  kind: "ssh_password" | "ssh_key" | "snmp_community";
};

export type Operator = {
  id: string;
  username: string;
  email: string;
  roleId: string;
};

export type Role = {
  id: string;
  name: string;
  permissions: string[];
};

export type ApiToken = {
  id: string;
  name: string;
  preview: string;
  created: string;
};

export type FactSource = "agent" | "ssh" | "snmp";

export type InterfaceMode = "access" | "trunk" | "routed" | "mgmt";

export type InterfaceFact = {
  name: string;
  descr: string;
  speed: string;
  oper: "up" | "down";
  address: string;
  vlan: number | null;
  mode: InterfaceMode;
  admin: "up" | "down";
  util: number;
  allowed: number[];
  poe?: "on" | "off" | "none";
};

export type DeviceFacts = {
  deviceId: string;
  source: FactSource;
  profile: string;
  collectedAt: string;
  sysDescr: string;
  sysName: string;
  sysObjectId: string;
  serial: string;
  os: string;
  interfaces: InterfaceFact[];
};

export type AuthProvider = {
  id: string;
  slug: string;
  name: string;
  kind: "oidc" | "saml" | "local";
  enabled: boolean;
  entityId: string;
  acsUrl: string;
  metadataUrl: string;
  cert: string;
  groupRoleMap: string;
  issuer: string;
  clientId: string;
  scopes: string;
  redirectUri: string;
  claims: string;
};

export type AcsReceipt = {
  id: string;
  providerId: string;
  status: "accepted" | "rejected";
  nameId: string;
  detail: string;
  ago: string;
};

export type OidKind = "scalar" | "walk";

export type OidRow = {
  oid: string;
  name: string;
  profile: string;
  kind: OidKind;
};

export type SnmpProfile = {
  name: string;
  description: string;
  sysObjectPrefix: string;
  oids: { oid: string; name: string; kind: OidKind }[];
};

export const EVENT_CATALOG: { type: string; description: string }[] = [
  { type: "job.finished", description: "A job reached a terminal status" },
  { type: "job.failed", description: "A job failed or timed out" },
  { type: "job.cancelled", description: "An operator cancelled a job" },
  { type: "device.created", description: "A node was enrolled" },
  { type: "device.deleted", description: "A node was removed" },
  { type: "agent.registered", description: "An agent presented a registration token" },
  { type: "template.applied", description: "A Jinja template was rendered onto a node" },
  { type: "config.drifted", description: "Rendered config differs from the last apply" },
  { type: "workflow.started", description: "A workflow run began" },
  { type: "workflow.finished", description: "A workflow run finished" },
  { type: "rule.matched", description: "A rule action fired" },
  { type: "schedule.fired", description: "A schedule emitted its event" },
  { type: "inventory.collected", description: "Local facts were collected from a node" },
  { type: "netbox.synced", description: "Inventory was pushed to NetBox" },
  { type: "proxmox.synced", description: "A Proxmox cluster was read for guests" },
  { type: "auth.saml", description: "A SAML assertion was posted to the ACS" },
  { type: "auth.oidc", description: "An OpenID Connect callback mapped a user" },
  { type: "session.opened", description: "An operator opened a console" },
  { type: "session.closed", description: "An operator closed a console" },
  { type: "config.staged", description: "A route or ACL change is waiting on a diff" },
  { type: "config.committed", description: "A staged route or ACL change was committed" },
];

export const PERMISSIONS: { codename: string; description: string }[] = [
  { codename: "device.read", description: "List and view nodes" },
  { codename: "device.write", description: "Enroll and edit nodes" },
  { codename: "job.read", description: "View job output" },
  { codename: "job.run", description: "Dispatch and cancel jobs" },
  { codename: "template.write", description: "Edit and apply templates" },
  { codename: "workflow.run", description: "Start workflow runs" },
  { codename: "event.read", description: "Read the event stream" },
  { codename: "admin.users", description: "Manage users, roles, and API tokens" },
];

export const PLAYBOOKS = ["hello.yml", "ping.yml", "gather-facts.yml"];

const MIB2: SnmpProfile["oids"] = [
  { name: "sysDescr", oid: "1.3.6.1.2.1.1.1.0", kind: "scalar" },
  { name: "sysObjectID", oid: "1.3.6.1.2.1.1.2.0", kind: "scalar" },
  { name: "sysUpTime", oid: "1.3.6.1.2.1.1.3.0", kind: "scalar" },
  { name: "sysContact", oid: "1.3.6.1.2.1.1.4.0", kind: "scalar" },
  { name: "sysName", oid: "1.3.6.1.2.1.1.5.0", kind: "scalar" },
  { name: "sysLocation", oid: "1.3.6.1.2.1.1.6.0", kind: "scalar" },
];

const IF_WALKS: SnmpProfile["oids"] = [
  { name: "ifTable", oid: "1.3.6.1.2.1.2.2", kind: "walk" },
  { name: "ifXTable", oid: "1.3.6.1.2.1.31.1.1", kind: "walk" },
  { name: "ifDescr", oid: "1.3.6.1.2.1.2.2.1.2", kind: "walk" },
  { name: "ifName", oid: "1.3.6.1.2.1.31.1.1.1.1", kind: "walk" },
  { name: "ifSpeed", oid: "1.3.6.1.2.1.2.2.1.5", kind: "walk" },
];

export const SNMP_PROFILES: SnmpProfile[] = [
  {
    name: "generic",
    description: "MIB-2 system and interfaces",
    sysObjectPrefix: "1.3.6.1.2.1.1",
    oids: [...MIB2, ...IF_WALKS],
  },
  {
    name: "cisco",
    description: "Cisco IOS and IOS-XE",
    sysObjectPrefix: "1.3.6.1.4.1.9",
    oids: [
      ...MIB2,
      { name: "ciscoImageVersion", oid: "1.3.6.1.4.1.9.9.25.1.1.1.2.5", kind: "scalar" },
      { name: "cpmCPUTotal5minRev", oid: "1.3.6.1.4.1.9.9.109.1.1.1.1.8.1", kind: "scalar" },
      { name: "ciscoMemoryPoolUsed", oid: "1.3.6.1.4.1.9.9.48.1.1.1.5.1", kind: "scalar" },
      { name: "ciscoMemoryPoolFree", oid: "1.3.6.1.4.1.9.9.48.1.1.1.6.1", kind: "scalar" },
      ...IF_WALKS,
      { name: "cdpCacheTable", oid: "1.3.6.1.4.1.9.9.23.1.2.1", kind: "walk" },
    ],
  },
  {
    name: "arista",
    description: "Arista EOS",
    sysObjectPrefix: "1.3.6.1.4.1.30065",
    oids: [
      ...MIB2,
      { name: "entPhysicalDescr", oid: "1.3.6.1.2.1.47.1.1.1.1.2.1", kind: "scalar" },
      ...IF_WALKS,
      { name: "ifHCInOctets", oid: "1.3.6.1.2.1.31.1.1.1.6", kind: "walk" },
      { name: "ifHCOutOctets", oid: "1.3.6.1.2.1.31.1.1.1.10", kind: "walk" },
    ],
  },
  {
    name: "aruba",
    description: "Aruba AOS-CX and Instant",
    sysObjectPrefix: "1.3.6.1.4.1.14823",
    oids: [
      ...MIB2,
      ...IF_WALKS,
      { name: "wlsxWlanAPMacAddress", oid: "1.3.6.1.4.1.14823.2.2.1.5.2.1.4.1.1", kind: "walk" },
    ],
  },
  {
    name: "juniper",
    description: "Juniper Junos",
    sysObjectPrefix: "1.3.6.1.4.1.2636",
    oids: [
      ...MIB2,
      { name: "jnxOperatingDescr", oid: "1.3.6.1.4.1.2636.3.1.13.1.5.1", kind: "scalar" },
      { name: "jnxOperatingCPU", oid: "1.3.6.1.4.1.2636.3.1.13.1.8.9.1.0.0", kind: "scalar" },
      { name: "jnxBoxDescr", oid: "1.3.6.1.4.1.2636.3.1.2.0", kind: "scalar" },
      { name: "jnxBoxSerialNo", oid: "1.3.6.1.4.1.2636.3.1.3.0", kind: "scalar" },
      ...IF_WALKS,
      { name: "jnxOperatingTable", oid: "1.3.6.1.4.1.2636.3.1.13", kind: "walk" },
    ],
  },
];

export function oidCatalog(extra: OidRow[] = []): OidRow[] {
  const base = SNMP_PROFILES.flatMap((profile) => profile.oids.map((row) => ({ ...row, profile: profile.name })));
  const seen = new Set(base.map((row) => `${row.profile}:${row.oid}`));
  const packed = extra.filter((row) => {
    const key = `${row.profile}:${row.oid}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return [...base, ...packed];
}

export function resolveProfile(vendor: string, model: string): string {
  const blob = `${vendor} ${model}`.toLowerCase();
  if (/juniper|junos|\bmx\d|\bqfx/.test(blob)) return "juniper";
  if (/aruba|aos-cx|instant|ap-515/.test(blob)) return "aruba";
  if (/arista|\beos\b|c-260/.test(blob)) return "arista";
  if (/cisco|catalyst|cw916|ios-xe|\bios\b/.test(blob)) return "cisco";
  return "generic";
}

export function profileBySysObject(sysObjectId: string): string | null {
  const hit = SNMP_PROFILES.find((profile) => profile.name !== "generic" && sysObjectId.startsWith(profile.sysObjectPrefix));
  return hit?.name ?? null;
}

export function parseOidPack(text: string): OidRow[] {
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#"));
  if (!lines.length) throw new Error("Pack is empty.");
  return lines.map((line, index) => {
    const parts = line.split(/\s+/);
    if (parts.length < 4) throw new Error(`Line ${index + 1} needs OID, name, profile, and scalar or walk.`);
    const [oid, name, profile, kind] = parts;
    if (!/^\d+(?:\.\d+)+$/.test(oid)) throw new Error(`Line ${index + 1} is not an OID.`);
    if (kind !== "scalar" && kind !== "walk") throw new Error(`Line ${index + 1} must say scalar or walk.`);
    return { oid, name, profile, kind };
  });
}

export const ACTION_TYPES = [
  "noop",
  "notify",
  "emit_event",
  "create_job",
  "ansible_playbook",
  "template_apply",
  "snmp_get",
  "snmp_walk",
  "start_workflow",
] as const;

export function netconfConfig(name: string, ip: string) {
  return `<rpc-reply>\n  <data>\n    <system>\n      <host-name>${name}</host-name>\n      <management-address>${ip}</management-address>\n    </system>\n  </data>\n</rpc-reply>`;
}

export function seedJobs(): Job[] {
  return [
    {
      id: "job-uname",
      deviceId: "ridge-hv",
      command: "uname -a",
      requested: "auto",
      transport: "agent",
      status: "success",
      exitCode: 0,
      stdout: "Linux ridge-hv 6.8.0-omnicore #1 SMP x86_64 GNU/Linux",
      stderr: "",
      ago: "18m",
      timeoutSeconds: 30,
    },
    {
      id: "job-walk",
      deviceId: "ash-rtr",
      command: "snmp_walk 1.3.6.1.2.1.2.2.1.2",
      requested: "snmp",
      transport: "snmp",
      status: "success",
      exitCode: 0,
      stdout: "ifDescr.1 = xe-0/0/0\nifDescr.2 = xe-0/0/1\nifDescr.3 = et-0/1/0",
      stderr: "",
      ago: "2h",
      timeoutSeconds: 60,
    },
    {
      id: "job-down",
      deviceId: "ash-hv2",
      command: "ip -br addr",
      requested: "agent",
      transport: "agent",
      status: "failed",
      exitCode: 255,
      stdout: "",
      stderr: "agent offline and host did not answer SSH",
      ago: "41m",
      timeoutSeconds: 30,
    },
  ];
}

export function seedAgents(): Agent[] {
  return [
    { id: "ag-ridge", deviceId: "ridge-hv", language: "go", version: "0.5.0", status: "online", heartbeat: "12s", buffer: 0 },
    { id: "ag-atx", deviceId: "atx-hv1", language: "go", version: "0.5.0", status: "online", heartbeat: "9s", buffer: 2 },
    { id: "ag-ash1", deviceId: "ash-hv1", language: "python", version: "0.5.0", status: "online", heartbeat: "4s", buffer: 0 },
    { id: "ag-ash3", deviceId: "ash-hv3", language: "python", version: "0.5.0", status: "online", heartbeat: "21s", buffer: 1 },
    { id: "ag-hv2", deviceId: "ash-hv2", language: "go", version: "0.4.2", status: "offline", heartbeat: "41m", buffer: 14 },
    { id: "ag-loft", deviceId: "loft-gw", language: "python", version: "0.5.0", status: "offline", heartbeat: "6h", buffer: 3 },
  ];
}

export function seedEvents(): FleetEvent[] {
  return [
    { id: "ev-job", type: "job.finished", source: "jobs", payload: "job-uname success via agent", ago: "18m" },
    { id: "ev-fail", type: "job.failed", source: "jobs", payload: "job-down agent offline", ago: "41m" },
    { id: "ev-agent", type: "agent.registered", source: "agents", payload: "ag-ash1 python 0.5.0", ago: "3h" },
    { id: "ev-drift", type: "config.drifted", source: "templates", payload: "edge-proxy on ash-hv1", ago: "3h" },
    { id: "ev-tpl", type: "template.applied", source: "templates", payload: "edge-proxy → ash-hv1", ago: "1d" },
    { id: "ev-wf", type: "workflow.finished", source: "workflows", payload: "edge-cert success", ago: "1d" },
  ];
}

export function seedRules(): Rule[] {
  return [
    { id: "rule-fail", name: "Page on job failure", description: "Any job.failed writes the on-call log.", eventType: "job.failed", action: "notify: on-call log", enabled: true, priority: 10 },
    { id: "rule-job", name: "Audit every job", description: "Keep a trail of job.* events.", eventType: "job.*", action: "notify: audit log", enabled: true, priority: 100 },
    { id: "rule-drift", name: "Drift opens a note", description: "config.drifted is recorded for the node owner.", eventType: "config.drifted", action: "notify: node owner", enabled: true, priority: 20 },
  ];
}

export function seedSchedules(): Schedule[] {
  return [
    { id: "sch-backup", name: "Nightly config backup", kind: "cron", expression: "0 2 * * *", eventType: "schedule.config_backup", enabled: true, last: "5h" },
    { id: "sch-beat", name: "Agent heartbeat gap", kind: "interval", expression: "60s", eventType: "schedule.heartbeat_check", enabled: true, last: "48s" },
    { id: "sch-cert", name: "Cert window reminder", kind: "once", expression: "2026-10-20T09:00", eventType: "schedule.cert_window", enabled: false, last: "—" },
  ];
}

export function seedTemplates(): Template[] {
  return [
    {
      id: "tpl-proxy",
      name: "edge-proxy",
      kind: "config",
      description: "Ashburn edge listener. Renders the node name and address.",
      body: "server {\n  listen 443;\n  server_name {{ device.name }};\n  # {{ device.ip }}\n}\n",
      lastApplied: "server {\n  listen 443;\n  server_name ash-hv1;\n  # 10.40.1.10\n}\n",
    },
    {
      id: "tpl-backup",
      name: "backup-script",
      kind: "script",
      description: "Nightly dump invoked by the config backup schedule.",
      body: "#!/bin/sh\n# backup {{ device.name }}\nrsync -a /etc/ rsync://ash-san/backups/{{ device.name }}/\n",
      lastApplied: "",
    },
  ];
}

export function seedWorkflows(): WorkflowDef[] {
  return [
    {
      id: "wf-cert",
      name: "edge-cert",
      description: "Notify, re-render the proxy template, then emit workflow.demo.",
      enabled: true,
      steps: [
        { id: "notify", type: "notify", extras: '{"channel":"log","message":"rotate cert on {{ device.name }}"}' },
        { id: "apply", type: "template_apply", extras: '{"template_id":"tpl-proxy"}' },
        { id: "event", type: "emit_event", extras: '{"event_type":"workflow.demo"}' },
      ],
    },
    {
      id: "wf-facts",
      name: "collect-facts",
      description: "SNMP sysName then a ping job. Blank device falls through to the run target.",
      enabled: true,
      steps: [
        { id: "snmp", type: "snmp_get", extras: '{"oids":["1.3.6.1.2.1.1.5.0"]}' },
        { id: "ping", type: "create_job", extras: '{"command":"ping -c 2 {{ device.ip }}"}' },
      ],
    },
  ];
}

export function seedRuns(): WorkflowRun[] {
  return [
    {
      id: "run-cert-1",
      workflowId: "wf-cert",
      deviceId: "ash-hv1",
      vars: "{}",
      status: "success",
      log: ["notify: rotate cert on ash-hv1", "template_apply: edge-proxy", "emit_event: workflow.demo"],
      ago: "1d",
    },
  ];
}

export function seedCredentials(): Credential[] {
  return [
    { id: "cred-ridge", deviceId: "ridge-fw", label: "root-ssh", kind: "ssh_password" },
    { id: "cred-rtr", deviceId: "ash-rtr", label: "netops", kind: "ssh_key" },
    { id: "cred-fw", deviceId: "ash-fw", label: "ro-snmp", kind: "snmp_community" },
  ];
}

export function seedOperators(): Operator[] {
  return [
    { id: "user-admin", username: "admin", email: "admin@omnicore.local", roleId: "role-admin" },
    { id: "user-noc", username: "noc", email: "noc@omnicore.local", roleId: "role-operator" },
  ];
}

export function seedRoles(): Role[] {
  return [
    { id: "role-admin", name: "admin", permissions: PERMISSIONS.map((item) => item.codename) },
    { id: "role-operator", name: "operator", permissions: ["device.read", "device.write", "job.read", "job.run", "workflow.run", "event.read"] },
    { id: "role-audit", name: "auditor", permissions: ["device.read", "job.read", "event.read"] },
  ];
}

export function seedTokens(): ApiToken[] {
  return [{ id: "tok-ci", name: "ci-deploy", preview: "oc_liv…c4e1", created: "6d" }];
}

export function matchEventType(pattern: string, type: string) {
  if (pattern.endsWith(".*")) return type.startsWith(pattern.slice(0, -1));
  return pattern === type;
}

export function renderTemplate(body: string, device: { name: string; ip: string }, vars: Record<string, string>) {
  return body.replace(/\{\{\s*([^}]+)\s*\}\}/g, (_, raw: string) => {
    const key = raw.trim();
    if (key === "device.name") return device.name;
    if (key === "device.ip") return device.ip;
    if (key.startsWith("vars.")) return vars[key.slice(5)] ?? "";
    return "";
  });
}

export function parseVars(raw: string): Record<string, string> {
  const text = raw.trim();
  if (!text) return {};
  const parsed: unknown = JSON.parse(text);
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) throw new Error("Vars must be a JSON object");
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(parsed)) out[key] = String(value);
  return out;
}

export function snmpRows(deviceName: string, oid: string) {
  if (oid.includes("1.3.6.1.2.1.2.2.1.2")) {
    return `ifDescr.1 = ${deviceName}-xe-0/0/0\nifDescr.2 = ${deviceName}-xe-0/0/1`;
  }
  if (oid.includes("1.3.6.1.2.1.1.5")) return `sysName.0 = ${deviceName}`;
  return `${oid} = ${deviceName}`;
}

export function resolveTransport(requested: Transport, agentOnline: boolean, hasSsh: boolean): { transport: Transport; fail?: string } {
  if (requested === "auto") {
    if (agentOnline) return { transport: "agent" };
    if (hasSsh) return { transport: "ssh" };
    return { transport: "auto", fail: "no agent online and no SSH credential" };
  }
  if (requested === "agent" && !agentOnline) return { transport: "agent", fail: "agent offline" };
  if (requested === "ssh" && !hasSsh) return { transport: "ssh", fail: "no SSH credential on this node" };
  return { transport: requested };
}

const GROUP_ROLE_MAP = '{"omnicore-admins":"admin","omnicore-operators":"operator","omnicore-auditors":"auditor"}';
const CLAIM_MAP = '{"email":"email","username":"preferred_username","groups":"groups"}';

function emptyProvider(partial: Pick<AuthProvider, "id" | "slug" | "name" | "kind"> & Partial<AuthProvider>): AuthProvider {
  return {
    enabled: true,
    entityId: "",
    acsUrl: "",
    metadataUrl: "",
    cert: "",
    groupRoleMap: "{}",
    issuer: "",
    clientId: "",
    scopes: "",
    redirectUri: "",
    claims: CLAIM_MAP,
    ...partial,
  };
}

export function seedProviders(): AuthProvider[] {
  return [
    emptyProvider({ id: "idp-local", slug: "local", name: "Local passwords", kind: "local" }),
    emptyProvider({
      id: "idp-oidc",
      slug: "authentik",
      name: "Authentik",
      kind: "oidc",
      groupRoleMap: GROUP_ROLE_MAP,
      issuer: "https://idp.omnicore.local/application/o/omnicore/",
      clientId: "omnicore",
      scopes: "openid profile email",
      redirectUri: "/api/v1/auth/oidc/callback/authentik",
    }),
    emptyProvider({
      id: "idp-saml",
      slug: "lab-saml",
      name: "Lab SAML",
      kind: "saml",
      entityId: "https://idp.omnicore.local/saml/metadata",
      acsUrl: "/api/v1/auth/saml/acs/lab",
      metadataUrl: "https://idp.omnicore.local/saml/metadata",
      groupRoleMap: GROUP_ROLE_MAP,
    }),
  ];
}

export function repairProviders(saved: AuthProvider[] | undefined, fallback: AuthProvider[]): AuthProvider[] {
  if (!saved?.length) return fallback;
  const next = saved.filter((item) => item && typeof item.id === "string").map((item) => normalizeProvider(item));
  const seedOidc = fallback.find((item) => item.kind === "oidc");
  const seedSaml = fallback.find((item) => item.kind === "saml");
  if (seedOidc && !next.some((item) => item.kind === "oidc" && item.issuer.trim()) && !next.some((item) => item.id === seedOidc.id)) next.push(seedOidc);
  if (seedSaml && !next.some((item) => item.kind === "saml") && !next.some((item) => item.id === seedSaml.id)) next.push(seedSaml);
  return next;
}

function normalizeProvider(provider: AuthProvider): AuthProvider {
  const kind = provider.id === "idp-local" ? "local" : provider.kind === "oidc" || provider.kind === "saml" ? provider.kind : "local";
  return emptyProvider({
    ...provider,
    kind,
    enabled: provider.enabled !== false,
    groupRoleMap: provider.groupRoleMap || "{}",
    claims: provider.claims || CLAIM_MAP,
  });
}

export function roleFromGroups(groups: string[], groupRoleMap: string, roles: Role[]): { role: Role; preferred: boolean } | { error: string } {
  let map: Record<string, string> = {};
  try {
    const raw: unknown = JSON.parse(groupRoleMap || "{}");
    if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return { error: "Group map is not an object." };
    map = Object.fromEntries(Object.entries(raw).map(([key, value]) => [key, String(value)]));
  } catch {
    return { error: "Group map is not valid JSON." };
  }
  const mapped = groups
    .map((group) => map[group])
    .filter((name): name is string => Boolean(name))
    .map((name) => roles.find((role) => role.name === name))
    .filter((role): role is Role => Boolean(role));
  const preferredRole = mapped.find((role) => role.name === "admin") ?? mapped[0];
  const fallback = roles.find((role) => role.name === "operator") ?? roles[0];
  const role = preferredRole ?? fallback;
  if (!role) return { error: "No roles exist to assign." };
  return { role, preferred: Boolean(preferredRole) };
}

export function parseOidcClaims(raw: string, claimMapJson: string): { username: string; email: string; groups: string[]; iss: string; aud: string[] } {
  const trimmed = raw.trim();
  if (!trimmed) throw new Error("Paste claims before posting the callback.");
  let body: Record<string, unknown>;
  if (trimmed.startsWith("{")) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      throw new Error("Claims are not valid JSON.");
    }
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) throw new Error("Claims must be a JSON object.");
    body = parsed as Record<string, unknown>;
  } else {
    const parts = trimmed.split(".");
    if (parts.length < 2 || !parts[1]) throw new Error("Paste claim JSON, or a three-part lab ID token.");
    body = decodeJwtPayload(parts[1]);
  }
  const map = readClaimMap(claimMapJson);
  const username = claimString(body, map.username) || claimString(body, "preferred_username") || claimString(body, "sub");
  if (!username) throw new Error("Claims have no username.");
  const email = claimString(body, map.email) || `${username}@omnicore.local`;
  return { username, email, groups: claimGroups(body, map.groups), iss: claimString(body, "iss"), aud: claimAudience(body.aud) };
}

function readClaimMap(raw: string): { email: string; username: string; groups: string } {
  const fallback = { email: "email", username: "preferred_username", groups: "groups" };
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw || "{}");
  } catch {
    throw new Error("Claim names are not valid JSON.");
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) throw new Error("Claim names must be a JSON object.");
  const record = parsed as Record<string, unknown>;
  const pick = (key: keyof typeof fallback) => {
    const value = record[key];
    return typeof value === "string" && value.trim() ? value.trim() : fallback[key];
  };
  return { email: pick("email"), username: pick("username"), groups: pick("groups") };
}

function claimString(body: Record<string, unknown>, key: string): string {
  const value = body[key];
  return typeof value === "string" ? value.trim() : "";
}

function claimGroups(body: Record<string, unknown>, key: string): string[] {
  const value = body[key];
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean);
  if (typeof value === "string" && value.trim()) return value.split(/[,\s]+/).map((item) => item.trim()).filter(Boolean);
  return [];
}

function claimAudience(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean);
  if (typeof value === "string" && value.trim()) return [value.trim()];
  return [];
}

function decodeJwtPayload(segment: string): Record<string, unknown> {
  try {
    const pad = segment.length % 4 === 0 ? "" : "=".repeat(4 - (segment.length % 4));
    const json = decodeURIComponent(
      [...atob(segment.replace(/-/g, "+").replace(/_/g, "/") + pad)]
        .map((char) => `%${char.charCodeAt(0).toString(16).padStart(2, "0")}`)
        .join(""),
    );
    const parsed: unknown = JSON.parse(json);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) throw new Error("bad");
    return parsed as Record<string, unknown>;
  } catch {
    throw new Error("ID token payload is not valid JSON.");
  }
}

export type ParsedAssertion = { nameId: string; email: string; groups: string[] };

export function parseAssertion(raw: string): ParsedAssertion {
  const nameId = raw.match(/NameID[^>]*>([^<]+)/i)?.[1]?.trim() ?? "";
  if (!nameId) throw new Error("Assertion has no NameID.");
  const email = raw.match(/Name="email"[^>]*>([^<]+)/i)?.[1]?.trim() || `${nameId}@omnicore.local`;
  const groups = [...raw.matchAll(/Name="groups"[^>]*>([^<]+)/gi)].map((match) => match[1].trim()).filter(Boolean);
  return { nameId, email, groups };
}

export function profileScalars(
  profileName: string,
  device: { name: string; vendor: string; model: string; mgmtIp: string },
  extra: OidRow[] = [],
) {
  const profile = SNMP_PROFILES.find((item) => item.name === profileName);
  const rows = [
    ...(profile ? profile.oids.filter((row) => row.kind === "scalar").map((row) => ({ ...row, profile: profile.name })) : []),
    ...extra.filter((row) => row.profile === profileName && row.kind === "scalar"),
  ];
  const prefix = profile?.sysObjectPrefix ?? "1.3.6.1.4.1.8072";
  return rows
    .map((row) => {
      if (row.name === "sysName") return `${row.name} = ${device.name}`;
      if (row.name === "sysDescr" || row.name === "jnxBoxDescr" || row.name === "entPhysicalDescr") return `${row.name} = ${device.vendor} ${device.model}`;
      if (row.name === "sysObjectID") return `${row.name} = ${prefix}.1`;
      if (row.name === "sysLocation") return `${row.name} = ${device.mgmtIp}`;
      if (row.name === "sysContact") return `${row.name} = noc@omnicore.local`;
      if (row.name === "sysUpTime") return `${row.name} = 42:10:00:00`;
      if (row.name === "jnxBoxSerialNo") return `${row.name} = ${serialOf(device.name)}`;
      if (row.name.toLowerCase().includes("cpu")) return `${row.name} = 14`;
      if (row.name.toLowerCase().includes("memory") || row.name.toLowerCase().includes("mem")) return `${row.name} = 33`;
      return `${row.name} = ${device.name}`;
    })
    .join("\n");
}

function serialOf(id: string) {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 33 + id.charCodeAt(i)) >>> 0;
  return `OC${hash.toString(16).toUpperCase().padStart(8, "0").slice(0, 8)}`;
}

function osOf(vendor: string, model: string, role: string) {
  const blob = `${vendor} ${model}`.toLowerCase();
  if (blob.includes("opnsense") || blob.includes("deciso")) return "OPNsense 24.7";
  if (blob.includes("pfsense") || blob.includes("netgate")) return "pfSense 2.7.2";
  if (blob.includes("palo")) return "PAN-OS 11.1";
  if (blob.includes("juniper")) return "Junos 23.4R2";
  if (blob.includes("cisco") || blob.includes("catalyst") || blob.includes("cw916")) return role === "ap" ? "Cisco IOS-XE 17.12 (AP)" : "Cisco IOS-XE 17.12";
  if (blob.includes("arista")) return role === "ap" ? "Arista Wi-Fi 3.1" : "Arista EOS 4.32";
  if (blob.includes("aruba")) return role === "ap" ? "Aruba Instant 8.12" : "Aruba AOS-CX 10.13";
  if (blob.includes("mikrotik")) return "RouterOS 7.15";
  if (blob.includes("ubiquiti") && role === "ap") return "UniFi OS 4.0";
  if (blob.includes("ubiquiti")) return "UniFi OS 4.0";
  if (blob.includes("proxmox")) return "Proxmox VE 8.2";
  if (blob.includes("truenas") || role === "nas") return "TrueNAS SCALE 24.04";
  if (role === "vm") return "Debian 12";
  if (role === "workstation") return "macOS 15";
  if (role === "ups") return "NMC 2.1";
  if (role === "hypervisor") return "Proxmox VE 8.2";
  return "Ubuntu 24.04";
}

function ifName(profile: string, index: number, medium: string) {
  if (medium === "virtual") return `vnet${index}`;
  if (profile === "juniper") return `xe-0/0/${index}`;
  if (profile === "cisco") return `Gi0/${index}`;
  if (profile === "arista") return `Ethernet${index + 1}`;
  if (profile === "aruba") return `1/1/${index + 1}`;
  return `eth${index}`;
}

export type FactPeer = { name: string; medium: string; capacityGbps: number; util: number; status: "up" | "degraded" | "down" };

function ipv4(ip: string) {
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return null;
  return (((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0) as number;
}

export function isIpv4(ip: string) {
  return ipv4(ip) != null;
}

export function isCidr(cidr: string) {
  const [base, bits] = cidr.split("/");
  if (!base || cidr.split("/").length !== 2) return false;
  const width = Number(bits);
  return isIpv4(base) && Number.isInteger(width) && width >= 0 && width <= 32;
}

export function isAddr(value: string) {
  return value === "any" || isIpv4(value) || isCidr(value);
}

function ipInCidr(ip: string, cidr: string) {
  const [base, bitsRaw] = cidr.split("/");
  const bits = Number(bitsRaw);
  const addr = ipv4(ip);
  const network = base ? ipv4(base) : null;
  if (addr == null || network == null || !Number.isInteger(bits) || bits < 0 || bits > 32) return false;
  if (bits === 0) return true;
  const mask = bits === 32 ? 0xffffffff : (~0 << (32 - bits)) >>> 0;
  return (addr & mask) === (network & mask);
}

export function isNetworkRole(role: string) {
  return role === "router" || role === "firewall" || role === "switch";
}

export function describeFacts(
  device: { id: string; name: string; vendor: string; model: string; role: string; mgmtIp: string; siteId?: string },
  source: FactSource,
  peers: FactPeer[],
): DeviceFacts {
  const profile = resolveProfile(device.vendor, device.model);
  const pack = SNMP_PROFILES.find((item) => item.name === profile) ?? SNMP_PROFILES[0];
  const mgmt = profile === "juniper" ? "fxp0" : profile === "cisco" ? "Mgmt0" : profile === "arista" ? "Management1" : profile === "aruba" ? "mgmt" : "mgmt0";
  const prefixes = PREFIXES.filter((prefix) => prefix.siteId === device.siteId);
  const mgmtPrefix = prefixes.find((prefix) => ipInCidr(device.mgmtIp, prefix.cidr));
  const mgmtVlan = mgmtPrefix?.vlan ?? null;
  const allowed = prefixes.flatMap((prefix) => (prefix.vlan == null ? [] : [prefix.vlan]));
  const serverVlan = prefixes.find((prefix) => prefix.vlan != null && prefix.id !== mgmtPrefix?.id && /server|compute|cmp/i.test(prefix.name))?.vlan ?? mgmtVlan;
  const interfaces: InterfaceFact[] = [
    {
      name: mgmt,
      descr: "management",
      speed: "1 Gbps",
      oper: "up",
      address: device.mgmtIp,
      vlan: mgmtVlan,
      mode: "mgmt",
      admin: "up",
      util: 4,
      allowed: [],
      poe: "none",
    },
    ...peers.map((peer, index) => {
      const down = peer.status === "down";
      const trunk = device.role === "switch" && peer.medium !== "virtual";
      const routed = device.role === "router" || device.role === "firewall" || peer.medium === "vpn" || peer.medium === "wan";
      const mode: InterfaceMode = trunk ? "trunk" : routed ? "routed" : "access";
      const vlan = mode === "access" ? (peer.medium === "virtual" ? serverVlan : mgmtVlan) : null;
      return {
        name: ifName(profile, index, peer.medium),
        descr: trunk ? `${peer.medium} to ${peer.name}` : `${peer.medium} to ${peer.name}`,
        speed: `${peer.capacityGbps} Gbps`,
        oper: down ? ("down" as const) : ("up" as const),
        address: "",
        vlan,
        mode,
        admin: down ? ("down" as const) : ("up" as const),
        util: down ? 0 : Math.max(2, Math.min(88, peer.util)),
        allowed: trunk ? allowed : [],
        poe: device.role === "switch" && peer.medium === "copper" ? ("on" as const) : ("none" as const),
      };
    }),
  ];
  if (device.role === "ap") {
    const radios = profile === "cisco" ? ["Dot11Radio0", "Dot11Radio1"] : profile === "aruba" ? ["radio0", "radio1"] : profile === "arista" ? ["Radio0", "Radio1"] : ["wlan0", "wlan1"];
    radios.forEach((name, index) => {
      interfaces.push({
        name,
        descr: index === 0 ? "5 GHz" : "2.4 GHz",
        speed: "wireless",
        oper: "up",
        address: "",
        vlan: serverVlan ?? mgmtVlan,
        mode: "access",
        admin: "up",
        util: 18 + index * 6,
        allowed: [],
        poe: "none",
      });
    });
  }
  return {
    deviceId: device.id,
    source,
    profile,
    collectedAt: "just now",
    sysDescr: `${device.vendor} ${device.model}`,
    sysName: device.name,
    sysObjectId: `${pack.sysObjectPrefix}.1`,
    serial: serialOf(device.id),
    os: osOf(device.vendor, device.model, device.role),
    interfaces,
  };
}

export type ShellTransport = "agent" | "ssh";

export type ShellLine = { id: string; kind: "in" | "out" | "err" | "sys"; text: string };

export type ShellSession = {
  id: string;
  deviceId: string;
  transport: ShellTransport;
  status: "open" | "closed";
  openedAt: string;
  closedAt: string;
  lines: ShellLine[];
};

export type ProxmoxGuest = {
  vmid: number;
  name: string;
  node: string;
  kind: "qemu" | "lxc";
  status: "running" | "stopped";
  vcpu: number;
  memMb: number;
  diskGb: number;
  ip: string;
};

export type ProxmoxCluster = {
  id: string;
  name: string;
  endpoint: string;
  tokenPreview: string;
  connected: boolean;
  lastSync: string;
  guests: ProxmoxGuest[];
};

export type RouteProtocol = "connected" | "static" | "ospf" | "bgp";

export type RouteEntry = {
  prefix: string;
  nextHop: string;
  protocol: RouteProtocol;
  distance: number;
  iface: string;
};

export type AclEntry = {
  seq: number;
  action: "permit" | "deny";
  proto: string;
  src: string;
  dst: string;
  comment: string;
};

export type Acl = {
  name: string;
  iface: string;
  direction: "in" | "out";
  entries: AclEntry[];
};

export type LocalRole = "admin" | "operator" | "readonly";

export type LocalUser = {
  username: string;
  role: LocalRole;
  secret: "set" | "unset";
};

export type NetConfig = {
  deviceId: string;
  routes: RouteEntry[];
  acls: Acl[];
  users: LocalUser[];
};

export type ConfigProposal = {
  id: string;
  deviceId: string;
  kind: "route" | "acl" | "interface" | "user";
  summary: string;
  diff: string;
  next: NetConfig;
  interfaces?: InterfaceFact[];
  status: "staged" | "committed" | "discarded";
  ago: string;
  seq: number;
};

export type ShellContext = {
  name: string;
  role: string;
  os: string;
  ip: string;
  interfaces: InterfaceFact[];
  routes: RouteEntry[];
  acls: Acl[];
  users: LocalUser[];
};

export function seedClusters(): ProxmoxCluster[] {
  return [
    {
      id: "pve-ridge",
      name: "ridge",
      endpoint: "https://10.10.20.10:8006",
      tokenPreview: "pve…4f2a",
      connected: true,
      lastSync: "18m",
      guests: [
        { vmid: 100, name: "ridge-dns", node: "ridge-hv", kind: "qemu", status: "running", vcpu: 2, memMb: 2048, diskGb: 32, ip: "10.10.20.31" },
        { vmid: 101, name: "ridge-k3s", node: "ridge-hv", kind: "qemu", status: "running", vcpu: 4, memMb: 8192, diskGb: 64, ip: "10.10.20.32" },
        { vmid: 200, name: "ridge-backup", node: "ridge-hv", kind: "lxc", status: "stopped", vcpu: 1, memMb: 512, diskGb: 8, ip: "" },
      ],
    },
  ];
}

export function seedNetConfigs(): Record<string, NetConfig> {
  const configs: Record<string, NetConfig> = {};
  for (const device of DEVICES) {
    if (!isNetworkRole(device.role)) continue;
    const prefixes = PREFIXES.filter((prefix) => prefix.siteId === device.siteId);
    const profile = resolveProfile(device.vendor, device.model);
    const lan = profile === "juniper" ? "xe-0/0/0" : profile === "cisco" ? "Gi0/0" : profile === "arista" ? "Ethernet1" : profile === "aruba" ? "1/1/1" : "eth0";
    const wan = profile === "juniper" ? "xe-0/0/1" : profile === "cisco" ? "Gi0/1" : profile === "arista" ? "Ethernet2" : profile === "aruba" ? "1/1/2" : "wan0";
    const routes: RouteEntry[] = [];
    for (const prefix of prefixes) {
      const owns = prefix.gateway === device.mgmtIp;
      const local = ipInCidr(device.mgmtIp, prefix.cidr);
      if (device.role === "switch" && !local) continue;
      if (!owns && !local && device.role === "switch") continue;
      if (!owns && !local && prefix.vlan == null && device.role !== "router") continue;
      if (!owns && !local && device.role !== "router" && device.role !== "firewall") continue;
      routes.push({
        prefix: prefix.cidr,
        nextHop: owns || local ? "direct" : prefix.gateway,
        protocol: owns || local ? "connected" : device.role === "router" ? "ospf" : "static",
        distance: owns || local ? 0 : device.role === "router" ? 110 : 5,
        iface: prefix.vlan == null ? wan : lan,
      });
    }
    if (device.role === "firewall" || device.role === "router") {
      routes.push({
        prefix: "0.0.0.0/0",
        nextHop: device.role === "router" ? "198.51.100.1" : "dhcp",
        protocol: "static",
        distance: 1,
        iface: wan,
      });
    }
    const iot = prefixes.find((prefix) => /iot/i.test(prefix.name));
    configs[device.id] = {
      deviceId: device.id,
      routes,
      acls: [
        {
          name: device.role === "switch" ? "port-filter" : "wan-in",
          iface: device.role === "switch" ? lan : wan,
          direction: "in",
          entries: [
            { seq: 10, action: "permit", proto: "icmp", src: "any", dst: "any", comment: "health checks" },
            { seq: 20, action: "permit", proto: "tcp", src: "any", dst: `${device.mgmtIp}/32`, comment: "management" },
            ...(iot ? [{ seq: 30, action: "deny" as const, proto: "ip", src: iot.cidr, dst: "any", comment: "iot stays local" }] : []),
            { seq: 100, action: "permit", proto: "ip", src: "any", dst: "any", comment: "established traffic" },
          ],
        },
      ],
      users: seedLocalUsers(profile),
    };
  }
  return configs;
}

export function emptyNetConfig(deviceId: string): NetConfig {
  return { deviceId, routes: [], acls: [], users: [] };
}

export function seedLocalUsers(profile: string): LocalUser[] {
  if (profile === "cisco") {
    return [
      { username: "admin", role: "admin", secret: "set" },
      { username: "oper", role: "operator", secret: "set" },
      { username: "helpdesk", role: "readonly", secret: "set" },
    ];
  }
  if (profile === "arista") {
    return [
      { username: "admin", role: "admin", secret: "set" },
      { username: "netops", role: "operator", secret: "set" },
    ];
  }
  if (profile === "aruba") {
    return [
      { username: "admin", role: "admin", secret: "set" },
      { username: "operators", role: "operator", secret: "set" },
    ];
  }
  if (profile === "juniper") {
    return [
      { username: "root", role: "admin", secret: "set" },
      { username: "netops", role: "operator", secret: "set" },
    ];
  }
  return [
    { username: "admin", role: "admin", secret: "set" },
    { username: "ops", role: "operator", secret: "set" },
  ];
}

export function userLine(user: LocalUser) {
  return `${user.username} role ${user.role} secret ${user.secret}`;
}

export function routeLine(route: RouteEntry) {
  const via = route.nextHop === "direct" ? "direct" : `via ${route.nextHop}`;
  return `${route.protocol} ${route.prefix} ${via} ${route.iface} [${route.distance}]`;
}

export function aclLines(config: NetConfig) {
  return config.acls.flatMap((acl) =>
    acl.entries.map(
      (entry) =>
        `${acl.name} ${acl.direction} ${acl.iface} ${entry.seq} ${entry.action} ${entry.proto} ${entry.src} ${entry.dst}${entry.comment ? `  # ${entry.comment}` : ""}`,
    ),
  );
}

export function interfaceLine(item: InterfaceFact) {
  const membership = item.mode === "trunk" ? `allowed ${(item.allowed ?? []).join(",") || "none"}` : `vlan ${item.vlan ?? "none"}`;
  const poe = item.poe && item.poe !== "none" ? ` poe ${item.poe}` : "";
  return `${item.name} "${item.descr}" admin ${item.admin} ${item.mode} ${membership}${poe}`;
}

export function interfaceDiff(before: InterfaceFact[], after: InterfaceFact[]) {
  const prev = before.map(interfaceLine);
  const next = after.map(interfaceLine);
  const lines = ["--- interfaces (running)", "+++ interfaces (staged)"];
  const kept = new Set(next);
  const prior = new Set(prev);
  for (const line of prev) if (!kept.has(line)) lines.push(`- ${line}`);
  for (const line of next) if (!prior.has(line)) lines.push(`+ ${line}`);
  if (prev.join("\n") === next.join("\n")) lines.push("(no change)");
  return lines.join("\n");
}

export function configDiff(kind: "route" | "acl" | "user", before: NetConfig, after: NetConfig) {
  const title = kind === "route" ? "routes" : kind === "acl" ? "access-lists" : "local-users";
  const prev = kind === "route" ? before.routes.map(routeLine) : kind === "acl" ? aclLines(before) : (before.users ?? []).map(userLine);
  const next = kind === "route" ? after.routes.map(routeLine) : kind === "acl" ? aclLines(after) : (after.users ?? []).map(userLine);
  const lines = [`--- ${title} (running)`, `+++ ${title} (staged)`];
  const kept = new Set(next);
  const prior = new Set(prev);
  for (const line of prev) if (!kept.has(line)) lines.push(`- ${line}`);
  for (const line of next) if (!prior.has(line)) lines.push(`+ ${line}`);
  const same = prev.filter((line) => kept.has(line));
  for (const line of same.slice(0, 6)) lines.push(`  ${line}`);
  if (same.length > 6) lines.push(`  … ${same.length - 6} unchanged`);
  if (prev.join("\n") === next.join("\n")) lines.push("(no change)");
  return lines.join("\n");
}

export type RunningConfig = {
  interfaces: InterfaceFact[];
  routes: RouteEntry[];
  acls: Acl[];
  users: LocalUser[];
  collectedAt: string;
};

export function driftDiff(running: RunningConfig, saved: RunningConfig) {
  const blocks = [
    ["interfaces", running.interfaces.map(interfaceLine), saved.interfaces.map(interfaceLine)],
    ["routes", running.routes.map(routeLine), saved.routes.map(routeLine)],
    ["access-lists", aclLines({ deviceId: "", routes: [], acls: running.acls, users: [] }), aclLines({ deviceId: "", routes: [], acls: saved.acls, users: [] })],
    ["local-users", (running.users ?? []).map(userLine), (saved.users ?? []).map(userLine)],
  ] as const;
  const lines = ["--- running (last collect)", "+++ saved (committed)"];
  let changed = false;
  for (const [title, prev, next] of blocks) {
    const kept = new Set(next);
    const prior = new Set(prev);
    const removed = prev.filter((line) => !kept.has(line));
    const added = next.filter((line) => !prior.has(line));
    if (removed.length === 0 && added.length === 0) continue;
    changed = true;
    lines.push(`# ${title}`);
    for (const line of removed) lines.push(`- ${line}`);
    for (const line of added) lines.push(`+ ${line}`);
  }
  return changed ? lines.join("\n") : "";
}

export function shellReply(ctx: ShellContext, command: string): { text: string; close?: boolean; failed?: boolean } {
  const cmd = command.trim();
  const lower = cmd.toLowerCase();
  if (!cmd) return { text: "" };
  if (lower === "exit" || lower === "quit" || lower === "logout") return { text: "session closed", close: true };
  if (lower === "help" || lower === "?") {
    return {
      text: isNetworkRole(ctx.role)
        ? "help   show interfaces   show vlan   show route   show access-lists   show users   exit"
        : "help   uname -a   hostname   ip addr   ip route   uptime   exit",
    };
  }
  if (lower === "hostname" || lower.startsWith("uname")) return { text: `${ctx.name} ${ctx.os}` };
  if (lower === "uptime") return { text: `${ctx.name} up, load as reported on the node` };
  if (lower === "ip addr" || lower === "ip -br addr" || lower === "ifconfig" || lower.startsWith("show interface")) {
    const body = ctx.interfaces
      .map((item) => `${item.name}  ${item.admin ?? item.oper}/${item.oper}  ${item.mode ?? "access"}${item.vlan != null ? ` vlan ${item.vlan}` : ""}  ${item.address || "unnumbered"}`)
      .join("\n");
    return { text: body || "no interfaces" };
  }
  if (lower.startsWith("show vlan")) {
    const rows = vlanRows(ctx.interfaces);
    return { text: rows.length ? rows.map((row) => `${row.id}  ${row.members.join(", ")}`).join("\n") : "no vlans" };
  }
  if (lower === "ip route" || lower.startsWith("show route") || lower.startsWith("show ip route")) {
    return { text: ctx.routes.length ? ctx.routes.map(routeLine).join("\n") : "no routes" };
  }
  if (lower.includes("access-list") || lower.endsWith(" acl") || lower === "show firewall") {
    const lines = aclLines({ deviceId: "", routes: [], acls: ctx.acls, users: [] });
    return { text: lines.length ? lines.join("\n") : "no access lists" };
  }
  if (lower.startsWith("show users") || lower.startsWith("show local-users") || lower === "show user") {
    const lines = (ctx.users ?? []).map(userLine);
    return { text: lines.length ? lines.join("\n") : "no local users" };
  }
  if (lower.startsWith("ping")) return { text: `64 bytes from ${ctx.ip}: icmp_seq=1 ttl=64 time=0.4 ms` };
  const word = cmd.split(/\s+/)[0] ?? cmd;
  if (isNetworkRole(ctx.role)) return { failed: true, text: `% unknown command: ${word}` };
  return { failed: true, text: `bash: ${word}: command not found` };
}

export function vlanRows(interfaces: InterfaceFact[]) {
  const map = new Map<number, string[]>();
  for (const item of interfaces) {
    const mode = item.mode ?? (item.vlan != null ? "access" : "routed");
    const ids = mode === "trunk" ? (item.allowed ?? []) : item.vlan != null ? [item.vlan] : [];
    for (const id of ids) {
      const members = map.get(id) ?? [];
      if (!members.includes(item.name)) members.push(item.name);
      map.set(id, members);
    }
  }
  return [...map.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([id, members]) => ({ id, members }));
}
