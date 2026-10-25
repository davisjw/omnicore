import { useEffect } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DEVICES, LINKS, SITES } from "./catalog";
import {
  describeFacts,
  emptyNetConfig,
  isAddr,
  isCidr,
  isIpv4,
  isNetworkRole,
  matchEventType,
  parseAssertion,
  parseOidcClaims,
  parseOidPack,
  parseVars,
  renderTemplate,
  resolveTransport,
  seedAgents,
  seedClusters,
  seedCredentials,
  seedEvents,
  seedJobs,
  seedNetConfigs,
  seedOperators,
  seedProviders,
  repairProviders,
  roleFromGroups,
  seedRoles,
  seedRules,
  seedRuns,
  seedSchedules,
  seedTemplates,
  seedTokens,
  seedWorkflows,
  shellReply,
  snmpRows,
  configDiff,
  driftDiff,
  interfaceDiff,
  type AcsReceipt,
  type Agent,
  type ApiToken,
  type AuthProvider,
  type ConfigProposal,
  type Credential,
  type DeviceFacts,
  type FactPeer,
  type FactSource,
  type FleetEvent,
  type InterfaceFact,
  type InterfaceMode,
  type Job,
  type JobStatus,
  type LocalUser,
  type NetConfig,
  type OidRow,
  type Operator,
  type ProxmoxCluster,
  type Role,
  type Rule,
  type RunningConfig,
  type Schedule,
  type ShellSession,
  type ShellTransport,
  type Template,
  type Transport,
  type WorkflowDef,
  type WorkflowRun,
  type WorkflowStep,
} from "./ops";
import type { Activity, AlertLifecycle, Device, EnrollInput, Link, Runbook, Site, SiteKind } from "./types";

type Persisted = {
  scope: string;
  alertState: Record<string, AlertLifecycle>;
  maintenance: Record<string, boolean>;
  notes: Record<string, string>;
  customDevices: Device[];
  customLinks: Link[];
  customSites: Site[];
  customRunbooks: Runbook[];
  activity: Activity[];
  jobs: Job[];
  agents: Agent[];
  events: FleetEvent[];
  rules: Rule[];
  schedules: Schedule[];
  templates: Template[];
  workflows: WorkflowDef[];
  runs: WorkflowRun[];
  credentials: Credential[];
  operators: Operator[];
  roles: Role[];
  tokens: ApiToken[];
  facts: Record<string, DeviceFacts>;
  providers: AuthProvider[];
  acsLog: AcsReceipt[];
  oidcLog: AcsReceipt[];
  oidPack: OidRow[];
  netbox: { seenDevices: string[]; ifaceSig: Record<string, string>; last: { ago: string; created: number; updated: number; unchanged: number; lines: string[] } | null };
  sessions: ShellSession[];
  clusters: ProxmoxCluster[];
  netConfigs: Record<string, NetConfig>;
  running: Record<string, RunningConfig>;
  proposals: ConfigProposal[];
};

type State = Persisted & {
  setScope: (scope: string) => void;
  setAlert: (id: string, state: AlertLifecycle) => void;
  toggleMaintenance: (id: string) => void;
  setNote: (id: string, note: string) => void;
  enroll: (input: EnrollInput) => string;
  addSite: (input: { name: string; kind: SiteKind; place: string; rack: string }) => string;
  applyRunbook: (book: Runbook) => void;
  createRunbook: (input: { title: string; summary: string; steps: string }) => string;
  probeAgent: (id: string) => string;
  testRule: (id: string) => string;
  dispatchJob: (input: { deviceId: string; command: string; transport: Transport; timeoutSeconds?: number }) => string;
  cancelJob: (id: string) => void;
  issueRegistration: (deviceId: string) => string;
  addCredential: (input: { deviceId: string; label: string; kind: Credential["kind"] }) => void;
  removeCredential: (id: string) => void;
  retireDevice: (id: string) => boolean;
  createRule: (input: { name: string; eventType: string; action: string }) => void;
  toggleRule: (id: string) => void;
  deleteRule: (id: string) => void;
  createSchedule: (input: { name: string; kind: Schedule["kind"]; expression: string; eventType: string }) => void;
  toggleSchedule: (id: string) => void;
  deleteSchedule: (id: string) => void;
  fireSchedule: (id: string) => void;
  createTemplate: (input: { name: string; kind: Template["kind"]; description: string; body: string }) => string;
  saveTemplateBody: (id: string, body: string) => void;
  applyTemplate: (id: string, deviceId: string) => string;
  createWorkflow: (name: string) => string;
  saveWorkflow: (id: string, patch: { name?: string; enabled?: boolean; steps?: WorkflowStep[] }) => void;
  deleteWorkflow: (id: string) => void;
  startWorkflow: (id: string, deviceId: string, varsText: string, fanout?: string[]) => string;
  collectFacts: (deviceId: string, source: FactSource) => string;
  saveProvider: (id: string, patch: Partial<AuthProvider>) => void;
  postAcs: (providerId: string, assertion: string) => string;
  postOidc: (providerId: string, claims: string) => string;
  importOidPack: (text: string) => number;
  syncNetbox: () => void;
  openShell: (deviceId: string, preference: "auto" | ShellTransport) => string;
  writeShell: (sessionId: string, command: string) => string;
  closeShell: (sessionId: string) => void;
  saveClusterToken: (clusterId: string, secret: string) => string;
  syncProxmox: (clusterId: string) => string;
  stageRoute: (deviceId: string, input: { prefix: string; nextHop: string }) => string;
  stageAcl: (deviceId: string, input: { action: "permit" | "deny"; proto: string; src: string; dst: string; comment: string }) => string;
  stageWithdrawRoute: (deviceId: string, input: { prefix: string; nextHop: string; protocol: string }) => string;
  stageWithdrawAcl: (deviceId: string, input: { name: string; seq: number }) => string;
  stageUpdateRoute: (deviceId: string, input: { prefix: string; nextHop: string; protocol: string; prefixNext: string; nextHopNext: string }) => string;
  stageUpdateAcl: (deviceId: string, input: { name: string; seq: number; action: "permit" | "deny"; proto: string; src: string; dst: string; comment: string }) => string;
  stageInterface: (deviceId: string, input: { name: string; admin: "up" | "down"; mode: InterfaceMode; vlan: string; allowed: string; descr: string; poe: "on" | "off" | "none" }) => string;
  stageVlan: (deviceId: string, input: { from: number; to: string }) => string;
  stageAddLocalUser: (deviceId: string, input: { username: string; role: LocalUser["role"]; password: string }) => string;
  stageUpdateLocalUser: (deviceId: string, input: { username: string; role: LocalUser["role"]; password: string }) => string;
  stageRemoveLocalUser: (deviceId: string, username: string) => string;
  commitProposal: (id: string) => string;
  discardProposal: (id: string) => void;
  createOperator: (input: { username: string; email: string; roleId: string }) => void;
  setOperatorRole: (id: string, roleId: string) => void;
  createRole: (name: string, permissions: string[]) => void;
  createToken: (name: string) => string;
  revokeToken: (id: string) => void;
  reset: () => void;
};

const timers = new Map<string, number[]>();

function fresh(): Persisted {
  return {
    scope: "all",
    alertState: {},
    maintenance: {},
    notes: {},
    customDevices: [],
    customLinks: [],
    customSites: [],
    customRunbooks: [],
    activity: [],
    jobs: seedJobs(),
    agents: seedAgents(),
    events: seedEvents(),
    rules: seedRules(),
    schedules: seedSchedules(),
    templates: seedTemplates(),
    workflows: seedWorkflows(),
    runs: seedRuns(),
    credentials: seedCredentials(),
    operators: seedOperators(),
    roles: seedRoles(),
    tokens: seedTokens(),
    facts: seedFacts(),
    providers: seedProviders(),
    acsLog: [],
    oidcLog: [],
    oidPack: [],
    netbox: { seenDevices: [], ifaceSig: {}, last: null },
    sessions: [],
    clusters: seedClusters(),
    netConfigs: seedNetConfigs(),
    running: seedRunning(),
    proposals: seedProposals(),
  };
}

function deviceRecord(state: Persisted, id: string) {
  return state.customDevices.find((item) => item.id === id) ?? DEVICES.find((item) => item.id === id);
}

function peersOf(state: Persisted, id: string): FactPeer[] {
  return [...LINKS, ...state.customLinks].flatMap((link) => {
    const otherId = link.a === id ? link.b : link.b === id ? link.a : null;
    if (!otherId) return [];
    const other = deviceRecord(state, otherId);
    return [{ name: other?.name ?? otherId, medium: link.medium, capacityGbps: link.capacityGbps, util: link.util, status: link.status }];
  });
}

function seedFacts(): Record<string, DeviceFacts> {
  const facts: Record<string, DeviceFacts> = {};
  for (const device of DEVICES) {
    const network = device.role === "switch" || device.role === "ap" || device.role === "router" || device.role === "firewall";
    if (!network && device.id !== "ridge-hv") continue;
    const peers = LINKS.flatMap((link) => {
      const otherId = link.a === device.id ? link.b : link.b === device.id ? link.a : null;
      if (!otherId) return [];
      const other = DEVICES.find((item) => item.id === otherId);
      return [{ name: other?.name ?? otherId, medium: link.medium, capacityGbps: link.capacityGbps, util: link.util, status: link.status }];
    });
    facts[device.id] = describeFacts(device, device.id === "ridge-hv" ? "agent" : "snmp", peers);
    facts[device.id] = { ...facts[device.id], collectedAt: device.id === "ridge-hv" ? "18m" : "2h" };
  }
  return facts;
}

function pushEvent(state: Persisted, event: FleetEvent): Pick<Persisted, "events" | "activity"> {
  const hits = state.rules.filter((rule) => rule.enabled && matchEventType(rule.eventType, event.type));
  const matched: FleetEvent[] = hits.map((rule) => ({
    id: `ev-${event.id}-${rule.id}`,
    type: "rule.matched",
    source: "rules",
    payload: `${rule.name} → ${rule.action}`,
    ago: "just now",
  }));
  return {
    events: [event, ...matched, ...state.events].slice(0, 48),
    activity: [{ id: `act-${event.id}`, ago: "just now", text: event.type }, ...state.activity].slice(0, 12),
  };
}

function finishJob(id: string) {
  const state = useOmni.getState();
  const job = state.jobs.find((item) => item.id === id);
  if (!job || job.status === "cancelled" || job.status === "success" || job.status === "failed") return;
  const device = deviceRecord(state, job.deviceId);
  const down = !device || device.status === "down";
  const failed = down || job.command.toLowerCase().includes("fail");
  const status: JobStatus = failed ? "failed" : "success";
  const stdout = failed ? "" : job.command.startsWith("snmp") ? snmpRows(device?.name ?? job.deviceId, job.command) : `ok ${job.command}\n${device?.name ?? job.deviceId}`;
  const stderr = failed ? (down ? "host unreachable" : "command returned failure") : "";
  useOmni.setState((current) => {
    const jobs = current.jobs.map((item) =>
      item.id === id && item.status !== "cancelled" ? { ...item, status, exitCode: failed ? 255 : 0, stdout, stderr, ago: "just now" } : item,
    );
    const event: FleetEvent = {
      id: `ev-${id}`,
      type: failed ? "job.failed" : "job.finished",
      source: "jobs",
      payload: `${id} ${status} via ${job.transport}`,
      ago: "just now",
    };
    return { jobs, ...pushEvent({ ...current, jobs }, event) };
  });
}

function armJob(id: string) {
  const running = window.setTimeout(() => {
    useOmni.setState((current) => ({
      jobs: current.jobs.map((job) => (job.id === id && job.status === "pending" ? { ...job, status: "running" } : job)),
    }));
  }, 450);
  const done = window.setTimeout(() => finishJob(id), 1200);
  timers.set(id, [running, done]);
}

function clearTimers() {
  for (const handles of timers.values()) handles.forEach((handle) => window.clearTimeout(handle));
  timers.clear();
}

function repairFacts(saved: Record<string, DeviceFacts> | undefined, fallback: Record<string, DeviceFacts>) {
  if (!saved) return fallback;
  const next: Record<string, DeviceFacts> = { ...saved };
  for (const [id, fact] of Object.entries(fallback)) {
    const current = next[id];
    if (!current || current.interfaces.some((item) => item.mode == null)) next[id] = fact;
  }
  return next;
}

function repairNetConfigs(saved: Record<string, NetConfig> | undefined, fallback: Record<string, NetConfig>) {
  if (!saved) return fallback;
  const next = { ...saved };
  for (const [id, config] of Object.entries(fallback)) {
    const current = next[id];
    if (!current) next[id] = config;
    else if (!current.users?.length) next[id] = { ...current, users: config.users };
  }
  return next;
}

function cloneIface(item: InterfaceFact): InterfaceFact {
  return { ...item, allowed: [...(item.allowed ?? [])] };
}

function snapshotFrom(facts: DeviceFacts | undefined, net: NetConfig | undefined, collectedAt: string): RunningConfig {
  return {
    interfaces: (facts?.interfaces ?? []).map(cloneIface),
    routes: (net?.routes ?? []).map((route) => ({ ...route })),
    acls: (net?.acls ?? []).map((acl) => ({ ...acl, entries: acl.entries.map((entry) => ({ ...entry })) })),
    users: (net?.users ?? []).map((user) => ({ ...user })),
    collectedAt: facts?.collectedAt || collectedAt,
  };
}

function seedRunning(): Record<string, RunningConfig> {
  return mirrorRunning(seedFacts(), seedNetConfigs());
}

function mirrorRunning(facts: Record<string, DeviceFacts>, nets: Record<string, NetConfig>): Record<string, RunningConfig> {
  const out: Record<string, RunningConfig> = {};
  for (const id of new Set([...Object.keys(facts), ...Object.keys(nets)])) out[id] = snapshotFrom(facts[id], nets[id], "seed");
  return out;
}

function repairRunning(
  saved: Record<string, RunningConfig> | undefined,
  facts: Record<string, DeviceFacts>,
  nets: Record<string, NetConfig>,
): Record<string, RunningConfig> {
  const mirrored = mirrorRunning(facts, nets);
  if (!saved || Object.keys(saved).length === 0) return mirrored;
  const next = { ...saved };
  for (const [id, snap] of Object.entries(mirrored)) {
    const current = next[id];
    if (!current?.interfaces) next[id] = snap;
    else if (!current.users) next[id] = { ...current, users: snap.users };
  }
  return next;
}

function cloneConfig(config: NetConfig): NetConfig {
  return {
    deviceId: config.deviceId,
    routes: config.routes.map((route) => ({ ...route })),
    acls: config.acls.map((acl) => ({ ...acl, entries: acl.entries.map((entry) => ({ ...entry })) })),
    users: (config.users ?? []).map((user) => ({ ...user })),
  };
}

function seedProposals(): ConfigProposal[] {
  const current = seedNetConfigs()["ridge-fw"];
  if (!current) return [];
  const next = cloneConfig(current);
  next.routes = [...next.routes, { prefix: "10.10.50.0/24", nextHop: "10.10.0.1", protocol: "static", distance: 5, iface: "wan0" }];
  return [
    {
      id: "chg-seed",
      deviceId: "ridge-fw",
      kind: "route",
      summary: "static 10.10.50.0/24 via 10.10.0.1",
      diff: configDiff("route", current, next),
      next,
      status: "staged",
      ago: "12m",
      seq: 1,
    },
  ];
}

function stageProposal(device: Device, kind: "route" | "acl" | "user", summary: string, before: NetConfig, next: NetConfig) {
  const proposal: ConfigProposal = {
    id: `chg-${Date.now().toString(36)}`,
    deviceId: device.id,
    kind,
    summary,
    diff: configDiff(kind, before, next),
    next,
    status: "staged",
    ago: "just now",
    seq: Date.now(),
  };
  const event: FleetEvent = { id: `ev-${proposal.id}`, type: "config.staged", source: "config", payload: `${device.name} ${summary}`, ago: "just now" };
  useOmni.setState((current) => ({ proposals: [proposal, ...(current.proposals ?? [])].slice(0, 40), ...pushEvent(current, event) }));
  return "";
}

function pendingNet(state: Persisted, deviceId: string): NetConfig {
  const staged = (state.proposals ?? []).find((item) => item.deviceId === deviceId && item.status === "staged" && item.kind !== "interface");
  if (staged) return cloneConfig(staged.next);
  return cloneConfig(state.netConfigs?.[deviceId] ?? emptyNetConfig(deviceId));
}

function pendingInterfaces(state: Persisted, deviceId: string): InterfaceFact[] | null {
  const staged = (state.proposals ?? []).find((item) => item.deviceId === deviceId && item.status === "staged" && item.kind === "interface" && item.interfaces);
  if (staged?.interfaces) return staged.interfaces.map(cloneIface);
  const facts = state.facts?.[deviceId];
  return facts ? facts.interfaces.map(cloneIface) : null;
}

function readyToStage(state: Persisted, deviceId: string): string | { device: Device; current: NetConfig } {
  const device = deviceRecord(state, deviceId);
  if (!device) return "Node is not in inventory.";
  if (device.status === "down") return "Host unreachable.";
  if (!isNetworkRole(device.role)) return "Only routers, firewalls, and switches take config changes.";
  return { device, current: pendingNet(state, deviceId) };
}

function parseVlan(value: string) {
  const id = Number(value.trim());
  if (!Number.isInteger(id) || id < 1 || id > 4094) return null;
  return id;
}

const USER_NAME = /^[A-Za-z][A-Za-z0-9._-]{0,31}$/;

function applySecret(password: string, previous: "set" | "unset", required: boolean): { secret: "set" | "unset" } | { error: string } {
  const secret = password.trim();
  if (!secret) return required ? { error: "A new local user needs a password of at least 8 characters." } : { secret: previous };
  if (secret.length < 8) return { error: "Password must be at least 8 characters. It is not stored." };
  return { secret: "set" };
}

function stageInterfaces(device: Device, summary: string, before: InterfaceFact[], after: InterfaceFact[], net: NetConfig) {
  const proposal: ConfigProposal = {
    id: `chg-${Date.now().toString(36)}`,
    deviceId: device.id,
    kind: "interface",
    summary,
    diff: interfaceDiff(before, after),
    next: net,
    interfaces: after,
    status: "staged",
    ago: "just now",
    seq: Date.now(),
  };
  const event: FleetEvent = { id: `ev-${proposal.id}`, type: "config.staged", source: "config", payload: `${device.name} ${summary}`, ago: "just now" };
  useOmni.setState((current) => ({ proposals: [proposal, ...(current.proposals ?? [])].slice(0, 40), ...pushEvent(current, event) }));
  return "";
}

export const useOmni = create<State>()(
  persist(
    (set, get) => ({
      ...fresh(),
      setScope: (scope) => set({ scope }),
      setAlert: (id, state) =>
        set((current) => ({
          alertState: { ...current.alertState, [id]: state },
          activity: [{ id: `act-${Date.now()}`, ago: "just now", text: `Alert marked ${state}` }, ...current.activity].slice(0, 12),
        })),
      toggleMaintenance: (id) =>
        set((current) => {
          const next = !current.maintenance[id];
          return {
            maintenance: { ...current.maintenance, [id]: next },
            activity: [
              { id: `act-${Date.now()}`, ago: "just now", text: next ? `${id} set to maintenance` : `${id} returned to service` },
              ...current.activity,
            ].slice(0, 12),
          };
        }),
      setNote: (id, note) => set((current) => ({ notes: { ...current.notes, [id]: note } })),
      enroll: (input) => {
        const id = `node-${Date.now().toString(36)}`;
        const device: Device = {
          id,
          siteId: input.siteId,
          name: input.name.trim(),
          role: input.role,
          vendor: "Enrolled",
          model: "Operator added",
          mgmtIp: input.mgmtIp.trim(),
          status: "up",
          cpu: 8,
          mem: 22,
          disk: input.role === "ap" || input.role === "switch" || input.role === "ups" ? null : 12,
          watts: 15,
          uptimeHours: 0,
          tags: ["enrolled"],
        };
        const anchor =
          DEVICES.find((item) => item.siteId === input.siteId && item.role === "switch") ??
          DEVICES.find((item) => item.siteId === input.siteId && (item.role === "firewall" || item.role === "router"));
        const link: Link | null = anchor
          ? { id: `link-${id}`, a: anchor.id, b: id, medium: "copper", capacityGbps: 1, util: 2, status: "up" }
          : null;
        set((current) => {
          const event: FleetEvent = { id: `ev-${id}`, type: "device.created", source: "inventory", payload: device.name, ago: "just now" };
          return {
            customDevices: [...current.customDevices, device],
            customLinks: link ? [...current.customLinks, link] : current.customLinks,
            ...pushEvent(current, event),
          };
        });
        return id;
      },
      addSite: (input) => {
        const name = input.name.trim();
        if (!name) return "";
        const id = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || `site-${Date.now().toString(36)}`;
        const state = get();
        if ([...SITES, ...(state.customSites ?? [])].some((site) => site.id === id || site.name.toLowerCase() === name.toLowerCase())) return "";
        const site: Site = { id, name, kind: input.kind, place: input.place.trim() || "Unplaced", rack: input.rack.trim() || "Unracked" };
        set((current) => ({ customSites: [...(current.customSites ?? []), site] }));
        return id;
      },
      applyRunbook: (book) =>
        set((current) => {
          const alertState = { ...current.alertState };
          const maintenance = { ...current.maintenance };
          if (book.effect?.type === "resolve") alertState[book.effect.alertId] = "resolved";
          if (book.effect?.type === "ack") alertState[book.effect.alertId] = "acked";
          if (book.effect?.type === "maintenance") maintenance[book.effect.deviceId] = true;
          return {
            alertState,
            maintenance,
            activity: [{ id: `act-${Date.now()}`, ago: "just now", text: `Ran runbook: ${book.title}` }, ...current.activity].slice(0, 12),
          };
        }),
      createRunbook: (input) => {
        const title = input.title.trim();
        const steps = input.steps
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean)
          .map((line) => {
            const [head, ...rest] = line.split(":");
            return { title: head.trim(), detail: rest.join(":").trim() || head.trim() };
          });
        if (!title || steps.length === 0) return "Give the play a title and one step per line.";
        const book: Runbook = { id: `rb-${Date.now().toString(36)}`, title, summary: input.summary.trim() || title, applies: "Custom", minutes: Math.max(1, steps.length), steps };
        set((current) => ({ customRunbooks: [book, ...(current.customRunbooks ?? [])] }));
        return "";
      },
      probeAgent: (id) => {
        const state = get();
        const agent = state.agents.find((item) => item.id === id);
        if (!agent) return "Agent not found.";
        const device = deviceRecord(state, agent.deviceId);
        const name = device?.name ?? agent.deviceId;
        if (agent.status !== "online" || device?.status === "down") {
          const event: FleetEvent = { id: `ev-agent-${id}`, type: "agent.offline", source: "agents", payload: `${name} missed heartbeat (${agent.heartbeat})`, ago: "just now" };
          set((current) => pushEvent(current, event));
          return `${name} is offline. Last heartbeat ${agent.heartbeat}.`;
        }
        set((current) => ({ agents: current.agents.map((item) => (item.id === id ? { ...item, heartbeat: "just now" } : item)) }));
        return `${name} answered. Heartbeat refreshed.`;
      },
      testRule: (id) => {
        const state = get();
        const rule = state.rules.find((item) => item.id === id);
        if (!rule) return "Rule not found.";
        const hits = state.events.filter((event) => matchEventType(rule.eventType, event.type));
        if (!rule.enabled) return `Disabled. ${hits.length} stored events would match ${rule.eventType}.`;
        return hits.length ? `${hits.length} stored events match ${rule.eventType}. Latest: ${hits[0].type}.` : `No stored events match ${rule.eventType}.`;
      },
      dispatchJob: (input) => {
        const current = get();
        const device = deviceRecord(current, input.deviceId);
        const agentOnline = current.agents.some((agent) => agent.deviceId === input.deviceId && agent.status === "online");
        const hasSsh = current.credentials.some((item) => item.deviceId === input.deviceId && item.kind.startsWith("ssh"));
        const resolved = resolveTransport(input.transport, agentOnline, hasSsh);
        const id = `job-${Date.now().toString(36)}`;
        const down = !device || device.status === "down";
        const immediateFail = Boolean(resolved.fail) || down;
        const job: Job = {
          id,
          deviceId: input.deviceId,
          command: input.command.trim(),
          requested: input.transport,
          transport: resolved.transport,
          status: immediateFail ? "failed" : "pending",
          exitCode: immediateFail ? 255 : null,
          stdout: "",
          stderr: immediateFail ? resolved.fail || "host unreachable" : "",
          ago: "just now",
          timeoutSeconds: input.timeoutSeconds ?? 30,
        };
        set((state) => {
          const event: FleetEvent = {
            id: `ev-${id}`,
            type: immediateFail ? "job.failed" : "job.finished",
            source: "jobs",
            payload: immediateFail ? `${id} ${job.stderr}` : `${id} queued`,
            ago: "just now",
          };
          return {
            jobs: [job, ...state.jobs].slice(0, 40),
            ...(immediateFail ? pushEvent(state, event) : { activity: [{ id: `act-${id}`, ago: "just now", text: `Queued ${job.command}` }, ...state.activity].slice(0, 12) }),
          };
        });
        if (!immediateFail) armJob(id);
        return id;
      },
      cancelJob: (id) => {
        timers.get(id)?.forEach((handle) => window.clearTimeout(handle));
        timers.delete(id);
        set((current) => {
          const jobs = current.jobs.map((job) =>
            job.id === id && (job.status === "pending" || job.status === "running")
              ? { ...job, status: "cancelled" as const, exitCode: null, stderr: "cancelled by operator", ago: "just now" }
              : job,
          );
          const event: FleetEvent = { id: `ev-cancel-${id}`, type: "job.cancelled", source: "jobs", payload: id, ago: "just now" };
          return { jobs, ...pushEvent(current, event) };
        });
      },
      issueRegistration: (deviceId) => {
        const token = `oc_reg_${deviceId.replace(/[^a-z0-9]/gi, "").slice(0, 8)}_${Math.random().toString(36).slice(2, 8)}`;
        set((current) => {
          const existing = current.agents.find((agent) => agent.deviceId === deviceId);
          const agents = existing
            ? current.agents.map((agent) =>
                agent.deviceId === deviceId ? { ...agent, status: "online" as const, heartbeat: "just now", version: "0.5.0", buffer: 0 } : agent,
              )
            : [
                { id: `ag-${Date.now().toString(36)}`, deviceId, language: "go" as const, version: "0.5.0", status: "online" as const, heartbeat: "just now", buffer: 0 },
                ...current.agents,
              ];
          const event: FleetEvent = { id: `ev-reg-${deviceId}`, type: "agent.registered", source: "agents", payload: deviceId, ago: "just now" };
          return { agents, ...pushEvent(current, event) };
        });
        return token;
      },
      addCredential: (input) =>
        set((current) => ({
          credentials: [
            { id: `cred-${Date.now().toString(36)}`, deviceId: input.deviceId, label: input.label.trim(), kind: input.kind },
            ...current.credentials,
          ],
        })),
      removeCredential: (id) => set((current) => ({ credentials: current.credentials.filter((item) => item.id !== id) })),
      retireDevice: (id) => {
        const current = get();
        if (!current.customDevices.some((item) => item.id === id)) return false;
        const name = current.customDevices.find((item) => item.id === id)?.name ?? id;
        set((state) => {
          const event: FleetEvent = { id: `ev-del-${id}`, type: "device.deleted", source: "inventory", payload: name, ago: "just now" };
          return {
            customDevices: state.customDevices.filter((item) => item.id !== id),
            customLinks: state.customLinks.filter((link) => link.a !== id && link.b !== id),
            credentials: state.credentials.filter((item) => item.deviceId !== id),
            ...pushEvent(state, event),
          };
        });
        return true;
      },
      createRule: (input) =>
        set((current) => ({
          rules: [
            { id: `rule-${Date.now().toString(36)}`, name: input.name.trim(), description: "", eventType: input.eventType.trim(), action: input.action.trim(), enabled: true, priority: 100 },
            ...current.rules,
          ],
        })),
      toggleRule: (id) => set((current) => ({ rules: current.rules.map((rule) => (rule.id === id ? { ...rule, enabled: !rule.enabled } : rule)) })),
      deleteRule: (id) => set((current) => ({ rules: current.rules.filter((rule) => rule.id !== id) })),
      createSchedule: (input) =>
        set((current) => ({
          schedules: [
            { id: `sch-${Date.now().toString(36)}`, name: input.name.trim(), kind: input.kind, expression: input.expression.trim(), eventType: input.eventType.trim(), enabled: true, last: "—" },
            ...current.schedules,
          ],
        })),
      toggleSchedule: (id) =>
        set((current) => ({ schedules: current.schedules.map((item) => (item.id === id ? { ...item, enabled: !item.enabled } : item)) })),
      deleteSchedule: (id) => set((current) => ({ schedules: current.schedules.filter((item) => item.id !== id) })),
      fireSchedule: (id) =>
        set((current) => {
          const schedule = current.schedules.find((item) => item.id === id);
          if (!schedule) return current;
          const event: FleetEvent = { id: `ev-${id}-${Date.now()}`, type: "schedule.fired", source: "schedules", payload: `${schedule.name} → ${schedule.eventType}`, ago: "just now" };
          return {
            schedules: current.schedules.map((item) => (item.id === id ? { ...item, last: "just now" } : item)),
            ...pushEvent(current, event),
          };
        }),
      createTemplate: (input) => {
        const id = `tpl-${Date.now().toString(36)}`;
        set((current) => ({
          templates: [{ id, name: input.name.trim(), kind: input.kind, description: input.description.trim(), body: input.body, lastApplied: "" }, ...current.templates],
        }));
        return id;
      },
      saveTemplateBody: (id, body) => set((current) => ({ templates: current.templates.map((item) => (item.id === id ? { ...item, body } : item)) })),
      applyTemplate: (id, deviceId) => {
        const current = get();
        const template = current.templates.find((item) => item.id === id);
        const device = deviceRecord(current, deviceId);
        if (!template || !device) return "";
        const rendered = renderTemplate(template.body, { name: device.name, ip: device.mgmtIp }, {});
        const drifted = Boolean(template.lastApplied) && template.lastApplied !== rendered;
        set((state) => {
          const applied: FleetEvent = { id: `ev-tpl-${id}`, type: "template.applied", source: "templates", payload: `${template.name} → ${device.name}`, ago: "just now" };
          const next = { ...state, templates: state.templates.map((item) => (item.id === id ? { ...item, lastApplied: rendered } : item)) };
          const pushed = pushEvent(next, applied);
          if (!drifted) return { ...next, ...pushed };
          const drift: FleetEvent = { id: `ev-drift-${id}`, type: "config.drifted", source: "templates", payload: `${template.name} on ${device.name}`, ago: "just now" };
          return { ...next, events: [drift, ...pushed.events].slice(0, 48), activity: pushed.activity };
        });
        return rendered;
      },
      createWorkflow: (name) => {
        const id = `wf-${Date.now().toString(36)}`;
        set((current) => ({
          workflows: [
            {
              id,
              name: name.trim(),
              description: "Created from the console",
              enabled: true,
              steps: [
                { id: "notify", type: "notify", extras: '{"channel":"log","message":"Workflow started on {{ device.name }}"}' },
                { id: "event", type: "emit_event", extras: '{"event_type":"workflow.demo"}' },
              ],
            },
            ...current.workflows,
          ],
        }));
        return id;
      },
      saveWorkflow: (id, patch) =>
        set((current) => ({
          workflows: current.workflows.map((item) => (item.id === id ? { ...item, ...patch } : item)),
        })),
      deleteWorkflow: (id) => set((current) => ({ workflows: current.workflows.filter((item) => item.id !== id) })),
      startWorkflow: (id, deviceId, varsText, fanout = []) => {
        const current = get();
        const workflow = current.workflows.find((item) => item.id === id);
        if (!workflow) return "";
        const vars = parseVars(varsText);
        const targets = [...new Set([deviceId, ...fanout].filter(Boolean))];
        const records: WorkflowRun[] = [];
        const children: WorkflowRun[] = [];
        const spawned: { deviceId: string; command: string; transport: Transport }[] = [];
        const applies: { templateId: string; deviceId: string }[] = [];
        let seq = 0;
        const runId = (suffix: string) => `run-${Date.now().toString(36)}-${seq++}-${suffix}`;

        const runOne = (step: WorkflowStep, extras: Record<string, unknown>, stepDevice: Device, depth: number, log: string[], prefix: string) => {
          const ctx = { name: stepDevice.name, ip: stepDevice.mgmtIp };
          if (step.type === "create_job") {
            const command = String(extras.command || "true");
            spawned.push({ deviceId: stepDevice.id, command, transport: "auto" });
            log.push(`${prefix}create_job: ${command}`);
            return false;
          }
          if (step.type === "template_apply") {
            const templateId = String(extras.template_id || "");
            const template = current.templates.find((item) => item.id === templateId);
            if (template) applies.push({ templateId, deviceId: stepDevice.id });
            log.push(template ? `${prefix}template_apply: ${template.name}` : `${prefix}template_apply: missing template`);
            return false;
          }
          if (step.type === "snmp_get" || step.type === "snmp_walk") {
            const oid = String(extras.oid || (Array.isArray(extras.oids) ? extras.oids[0] : "1.3.6.1.2.1.1.5.0"));
            log.push(`${prefix}${step.type}: ${snmpRows(stepDevice.name, oid).split("\n")[0]}`);
            return false;
          }
          if (step.type === "ansible_playbook") {
            const playbook = String(extras.playbook || "hello.yml");
            spawned.push({ deviceId: stepDevice.id, command: `ansible:${playbook}`, transport: "ansible" });
            log.push(`${prefix}ansible_playbook: ${playbook}`);
            return false;
          }
          if (step.type === "start_workflow") {
            const child = current.workflows.find((item) => item.id === String(extras.workflow_id || ""));
            if (!child) {
              log.push(`${prefix}start_workflow: missing workflow`);
              return true;
            }
            if (depth > 0) {
              log.push(`${prefix}start_workflow: ${child.name} skipped (nested)`);
              return false;
            }
            const childLog: string[] = [];
            const childFailed = !child.enabled || runSteps(child.steps, stepDevice, depth + 1, childLog);
            if (!child.enabled) childLog.unshift("workflow disabled");
            const childRun: WorkflowRun = {
              id: runId(stepDevice.id),
              workflowId: child.id,
              deviceId: stepDevice.id,
              vars: varsText || "{}",
              status: childFailed ? "failed" : "success",
              log: childLog,
              ago: "just now",
            };
            children.push(childRun);
            log.push(`${prefix}start_workflow: ${child.name} → ${childRun.id} ${childRun.status}`);
            return childFailed;
          }
          if (step.type === "emit_event") {
            log.push(`${prefix}emit_event: ${String(extras.event_type || "workflow.demo")}`);
            return false;
          }
          if (step.type === "notify") {
            log.push(`${prefix}notify: ${renderTemplate(String(extras.message || "ok"), ctx, vars)}`);
            return false;
          }
          log.push(`${prefix}${step.type}: ok`);
          return false;
        };

        const runSteps = (steps: WorkflowStep[], device: Device, depth: number, log: string[]) => {
          for (const step of steps) {
            const ctx = { name: device.name, ip: device.mgmtIp };
            let extras: Record<string, unknown> = {};
            try {
              const parsed: unknown = step.extras.trim() ? JSON.parse(renderTemplate(step.extras, ctx, vars)) : {};
              if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
                log.push(`${step.id}: extras must be a JSON object`);
                return true;
              }
              extras = parsed as Record<string, unknown>;
            } catch {
              log.push(`${step.id}: extras are not valid JSON`);
              return true;
            }
            if (extras.error === true) {
              log.push(`${step.id}: step error`);
              return true;
            }
            const listed = Array.isArray(extras.device_ids) ? extras.device_ids.map(String).filter(Boolean) : [];
            const bound = extras.device_id ? String(extras.device_id) : "";
            const primary = bound ? deviceRecord(current, bound) ?? device : device;
            if (listed.length) {
              const resolved = listed.map((target) => deviceRecord(current, target));
              if (resolved.some((item) => !item)) {
                log.push(`${step.id}: device_ids missing from inventory`);
                return true;
              }
              for (const stepDevice of resolved) {
                if (!stepDevice) continue;
                if (runOne(step, extras, stepDevice, depth, log, `${stepDevice.name}: `)) return true;
              }
              continue;
            }
            if (runOne(step, extras, primary, depth, log, "")) return true;
          }
          return false;
        };

        for (const targetId of targets) {
          const device = deviceRecord(current, targetId);
          const log: string[] = [];
          let failed = !device || !workflow.enabled;
          if (!workflow.enabled) log.push("workflow disabled");
          else if (!device) log.push("device missing");
          else failed = runSteps(workflow.steps, device, 0, log);
          const status: JobStatus = failed ? "failed" : "success";
          records.push({
            id: runId(targetId),
            workflowId: id,
            deviceId: targetId,
            vars: varsText || "{}",
            status,
            log,
            ago: "just now",
          });
        }

        const written = [...records, ...children];
        set((state) => {
          let next: Persisted = state;
          for (const run of written) {
            const name = state.workflows.find((item) => item.id === run.workflowId)?.name ?? workflow.name;
            const started: FleetEvent = {
              id: `ev-wfs-${run.id}`,
              type: "workflow.started",
              source: "workflows",
              payload: `${name} → ${run.deviceId}`,
              ago: "just now",
            };
            next = { ...next, ...pushEvent(next, started) };
            const finished: FleetEvent = {
              id: `ev-wff-${run.id}`,
              type: "workflow.finished",
              source: "workflows",
              payload: `${name} ${run.status}`,
              ago: "just now",
            };
            next = { ...next, ...pushEvent(next, finished) };
          }
          return { ...next, runs: [...written, ...state.runs].slice(0, 24) };
        });
        for (const job of spawned) get().dispatchJob(job);
        for (const apply of applies) get().applyTemplate(apply.templateId, apply.deviceId);
        return records[0]?.id ?? "";
      },
      collectFacts: (deviceId, source) => {
        const state = get();
        const device = deviceRecord(state, deviceId);
        if (!device) return "Node is not in inventory.";
        if (device.status === "down") return "Host unreachable.";
        const agent = state.agents.find((item) => item.deviceId === deviceId);
        const hasSsh = state.credentials.some((item) => item.deviceId === deviceId && (item.kind === "ssh_password" || item.kind === "ssh_key"));
        if (source === "agent" && agent?.status !== "online") return "No agent is online on this node.";
        if (source === "ssh" && !hasSsh) return "No SSH credential is stored for this node.";
        const facts = describeFacts(device, source, peersOf(state, deviceId));
        if ((state.proposals ?? []).some((item) => item.deviceId === deviceId && item.status === "staged")) return "Commit or discard staged changes before collecting.";
        const existing = state.facts?.[deviceId] ?? facts;
        const interfaces = existing.interfaces.map((item) => ({
          ...item,
          allowed: [...(item.allowed ?? [])],
          util: item.oper === "down" ? 0 : Math.max(1, Math.min(98, Math.round((item.util ?? 12) + ((item.name.length + Date.now()) % 5) - 2))),
        }));
        const nextFacts: DeviceFacts = { ...existing, source, interfaces, collectedAt: "just now" };
        const net = state.netConfigs?.[deviceId] ?? emptyNetConfig(deviceId);
        const running = snapshotFrom(nextFacts, net, "just now");
        running.collectedAt = "just now";
        const event: FleetEvent = {
          id: `ev-facts-${deviceId}-${Date.now().toString(36)}`,
          type: "inventory.collected",
          source,
          payload: `${device.name} · ${nextFacts.profile} · running matches saved`,
          ago: "just now",
        };
        set((current) => ({
          facts: { ...current.facts, [deviceId]: nextFacts },
          running: { ...(current.running ?? {}), [deviceId]: running },
          ...pushEvent(current, event),
        }));
        return "";
      },
      saveProvider: (id, patch) =>
        set((current) => ({
          providers: current.providers.map((provider) => (provider.id === id ? { ...provider, ...patch } : provider)),
        })),
      postAcs: (providerId, assertion) => {
        const state = get();
        const provider = state.providers.find((item) => item.id === providerId);
        const stamp = Date.now().toString(36);
        const reject = (detail: string, nameId = "") => {
          const receipt: AcsReceipt = { id: `acs-${stamp}`, providerId, status: "rejected", nameId, detail, ago: "just now" };
          set((current) => ({ acsLog: [receipt, ...current.acsLog].slice(0, 12) }));
          return detail;
        };
        if (!provider) return reject("Provider not found.");
        if (provider.kind !== "saml") return reject("This provider is not SAML. Local sign-in does not use the ACS.");
        if (!provider.enabled) return reject("Provider is disabled.");
        if (!provider.cert.trim()) return reject("ACS refused the assertion. The IdP certificate is not configured.");
        let parsed: ReturnType<typeof parseAssertion>;
        try {
          parsed = parseAssertion(assertion);
        } catch (err) {
          return reject(err instanceof Error ? err.message : "Assertion rejected.");
        }
        const resolved = roleFromGroups(parsed.groups, provider.groupRoleMap, state.roles);
        if ("error" in resolved) return reject(resolved.error, parsed.nameId);
        const { role, preferred } = resolved;
        set((current) => {
          const existing = current.operators.find((user) => user.username === parsed.nameId);
          const operators = existing
            ? current.operators.map((user) =>
                user.username === parsed.nameId ? { ...user, email: parsed.email, roleId: preferred ? role.id : user.roleId } : user,
              )
            : [...current.operators, { id: `user-${stamp}`, username: parsed.nameId, email: parsed.email, roleId: role.id }];
          const kept = state.roles.find((item) => item.id === existing?.roleId)?.name ?? "current role";
          const detail = existing
            ? preferred
              ? `Updated ${parsed.nameId}. Mapped role ${role.name}.`
              : `Updated ${parsed.nameId}. Groups did not map. Kept ${kept}.`
            : `Created ${parsed.nameId} as ${role.name}.`;
          const receipt: AcsReceipt = { id: `acs-${stamp}`, providerId, status: "accepted", nameId: parsed.nameId, detail, ago: "just now" };
          const event: FleetEvent = { id: `ev-${receipt.id}`, type: "auth.saml", source: "acs", payload: detail, ago: "just now" };
          return { operators, acsLog: [receipt, ...current.acsLog].slice(0, 12), ...pushEvent({ ...current, operators }, event) };
        });
        return "";
      },
      postOidc: (providerId, claims) => {
        const state = get();
        const provider = state.providers.find((item) => item.id === providerId);
        const stamp = Date.now().toString(36);
        const reject = (detail: string, nameId = "") => {
          const receipt: AcsReceipt = { id: `oidc-${stamp}`, providerId, status: "rejected", nameId, detail, ago: "just now" };
          set((current) => ({ oidcLog: [receipt, ...(current.oidcLog ?? [])].slice(0, 12) }));
          return detail;
        };
        if (!provider) return reject("Provider not found.");
        if (provider.kind !== "oidc") return reject("This provider is not OpenID Connect.");
        if (!provider.enabled) return reject("Provider is disabled.");
        const issuer = provider.issuer.trim().replace(/\/+$/, "");
        if (!/^https?:\/\//i.test(issuer)) return reject("Issuer must be an http(s) URL.");
        const clientId = provider.clientId.trim();
        if (!clientId) return reject("Client id is required.");
        if (!provider.redirectUri.trim()) return reject("Redirect URI is required.");
        if (!provider.scopes.trim().split(/\s+/).includes("openid")) return reject("Scopes must include openid.");
        let parsed: ReturnType<typeof parseOidcClaims>;
        try {
          parsed = parseOidcClaims(claims, provider.claims || "");
        } catch (err) {
          return reject(err instanceof Error ? err.message : "Claims rejected.");
        }
        if (parsed.iss && parsed.iss.replace(/\/+$/, "") !== issuer) return reject("Issuer claim does not match this provider.", parsed.username);
        if (parsed.aud.length && !parsed.aud.includes(clientId)) return reject("Audience does not match the client id.", parsed.username);
        const resolved = roleFromGroups(parsed.groups, provider.groupRoleMap, state.roles);
        if ("error" in resolved) return reject(resolved.error, parsed.username);
        const { role, preferred } = resolved;
        set((current) => {
          const existing = current.operators.find((user) => user.username === parsed.username);
          const operators = existing
            ? current.operators.map((user) =>
                user.username === parsed.username ? { ...user, email: parsed.email, roleId: preferred ? role.id : user.roleId } : user,
              )
            : [...current.operators, { id: `user-${stamp}`, username: parsed.username, email: parsed.email, roleId: role.id }];
          const kept = state.roles.find((item) => item.id === existing?.roleId)?.name ?? "current role";
          const detail = existing
            ? preferred
              ? `Updated ${parsed.username}. Mapped role ${role.name}.`
              : `Updated ${parsed.username}. Groups did not map. Kept ${kept}.`
            : `Created ${parsed.username} as ${role.name}.`;
          const receipt: AcsReceipt = { id: `oidc-${stamp}`, providerId, status: "accepted", nameId: parsed.username, detail, ago: "just now" };
          const event: FleetEvent = { id: `ev-${receipt.id}`, type: "auth.oidc", source: "oidc", payload: detail, ago: "just now" };
          return { operators, oidcLog: [receipt, ...(current.oidcLog ?? [])].slice(0, 12), ...pushEvent({ ...current, operators }, event) };
        });
        return "";
      },
      importOidPack: (text) => {
        const rows = parseOidPack(text);
        set((current) => {
          const merged = [...current.oidPack];
          for (const row of rows) {
            const index = merged.findIndex((item) => item.profile === row.profile && item.oid === row.oid);
            if (index >= 0) merged[index] = row;
            else merged.push(row);
          }
          return { oidPack: merged };
        });
        return rows.length;
      },
      syncNetbox: () => {
        const state = get();
        const devices = [...DEVICES, ...state.customDevices];
        const seen = new Set(state.netbox.seenDevices);
        const previous = state.netbox.ifaceSig;
        const lines: string[] = [];
        let created = 0;
        let updated = 0;
        let unchanged = 0;
        const nextSig: Record<string, string> = {};
        for (const siteId of [...new Set(devices.map((device) => device.siteId))]) {
          const key = `site:${siteId}`;
          const site = SITES.find((item) => item.id === siteId);
          if (!seen.has(key)) {
            created += 1;
            lines.push(`create site ${site?.name ?? siteId}`);
            seen.add(key);
          } else unchanged += 1;
        }
        for (const device of devices) {
          const facts = state.facts[device.id];
          const sig = facts ? facts.interfaces.map((item) => `${item.name}:${item.oper}:${item.address}:${item.vlan ?? ""}:${item.mode ?? ""}`).join("|") : "";
          nextSig[device.id] = sig;
          if (!seen.has(device.id)) {
            created += 1;
            lines.push(`create device ${device.name}${facts ? ` · ${facts.interfaces.length} interfaces` : " · no facts"}`);
            seen.add(device.id);
          } else if ((previous[device.id] ?? "") !== sig) {
            updated += 1;
            lines.push(`update interfaces ${device.name}`);
          } else unchanged += 1;
        }
        const event: FleetEvent = {
          id: `ev-nb-${Date.now().toString(36)}`,
          type: "netbox.synced",
          source: "netbox",
          payload: `created ${created} · updated ${updated} · unchanged ${unchanged}`,
          ago: "just now",
        };
        set((current) => ({
          netbox: { seenDevices: [...seen], ifaceSig: nextSig, last: { ago: "just now", created, updated, unchanged, lines } },
          ...pushEvent(current, event),
        }));
      },
      openShell: (deviceId, preference) => {
        const state = get();
        const device = deviceRecord(state, deviceId);
        if (!device) return "Node is not in inventory.";
        if (device.status === "down") return "Host unreachable.";
        if ((state.sessions ?? []).some((item) => item.deviceId === deviceId && item.status === "open")) return "A console is already open on this node.";
        const agent = state.agents.find((item) => item.deviceId === deviceId);
        const hasSsh = state.credentials.some((item) => item.deviceId === deviceId && (item.kind === "ssh_password" || item.kind === "ssh_key"));
        let transport: ShellTransport;
        if (preference === "agent") {
          if (agent?.status !== "online") return "No agent is online on this node.";
          transport = "agent";
        } else if (preference === "ssh") {
          if (!hasSsh) return "No SSH credential is stored for this node.";
          transport = "ssh";
        } else if (agent?.status === "online") transport = "agent";
        else if (hasSsh) transport = "ssh";
        else return "No agent is online and no SSH credential is stored.";
        const id = `sh-${Date.now().toString(36)}`;
        const session: ShellSession = {
          id,
          deviceId,
          transport,
          status: "open",
          openedAt: "just now",
          closedAt: "",
          lines: [
            {
              id: `${id}-0`,
              kind: "sys",
              text: `OmniCore console · ${transport === "agent" ? "agent pty" : "ssh pty"} · ${device.name}\nType help. exit closes the session.`,
            },
          ],
        };
        const event: FleetEvent = { id: `ev-${id}`, type: "session.opened", source: transport, payload: `${device.name} via ${transport}`, ago: "just now" };
        set((current) => ({ sessions: [session, ...(current.sessions ?? [])].slice(0, 12), ...pushEvent(current, event) }));
        return "";
      },
      writeShell: (sessionId, command) => {
        const state = get();
        const session = (state.sessions ?? []).find((item) => item.id === sessionId);
        if (!session) return "Session not found.";
        if (session.status !== "open") return "Session is closed.";
        const device = deviceRecord(state, session.deviceId);
        if (!device) return "Node is not in inventory.";
        const facts = state.facts?.[session.deviceId];
        const config = state.netConfigs?.[session.deviceId] ?? emptyNetConfig(session.deviceId);
        const reply = shellReply(
          { name: device.name, role: device.role, os: facts?.os ?? device.model, ip: device.mgmtIp, interfaces: facts?.interfaces ?? [], routes: config.routes, acls: config.acls, users: config.users ?? [] },
          command,
        );
        const stamp = Date.now().toString(36);
        const extra: ShellSession["lines"] = [];
        if (command.trim()) extra.push({ id: `${sessionId}-in-${stamp}`, kind: "in", text: command.trim() });
        if (reply.text) extra.push({ id: `${sessionId}-out-${stamp}`, kind: reply.failed ? "err" : reply.close ? "sys" : "out", text: reply.text });
        const closed = Boolean(reply.close);
        const event: FleetEvent | null = closed
          ? { id: `ev-close-${sessionId}-${stamp}`, type: "session.closed", source: session.transport, payload: device.name, ago: "just now" }
          : null;
        set((current) => {
          const sessions = (current.sessions ?? []).map((item) =>
            item.id === sessionId
              ? { ...item, status: closed ? ("closed" as const) : item.status, closedAt: closed ? "just now" : item.closedAt, lines: [...item.lines, ...extra].slice(-80) }
              : item,
          );
          return event ? { sessions, ...pushEvent({ ...current, sessions }, event) } : { sessions };
        });
        return "";
      },
      closeShell: (sessionId) => {
        const state = get();
        const session = (state.sessions ?? []).find((item) => item.id === sessionId);
        if (!session || session.status !== "open") return;
        const device = deviceRecord(state, session.deviceId);
        const event: FleetEvent = { id: `ev-close-${sessionId}`, type: "session.closed", source: session.transport, payload: device?.name ?? session.deviceId, ago: "just now" };
        set((current) => ({
          sessions: (current.sessions ?? []).map((item) =>
            item.id === sessionId
              ? { ...item, status: "closed" as const, closedAt: "just now", lines: [...item.lines, { id: `${sessionId}-end`, kind: "sys" as const, text: "session closed" }].slice(-80) }
              : item,
          ),
          ...pushEvent(current, event),
        }));
      },
      saveClusterToken: (clusterId, secret) => {
        const trimmed = secret.trim();
        if (trimmed.length < 8) return "Token is too short.";
        const preview = `${trimmed.slice(0, 3)}…${trimmed.slice(-4)}`;
        const state = get();
        if (!(state.clusters ?? []).some((cluster) => cluster.id === clusterId)) return "Cluster not found.";
        set((current) => ({
          clusters: (current.clusters ?? []).map((cluster) => (cluster.id === clusterId ? { ...cluster, tokenPreview: preview, connected: true } : cluster)),
        }));
        return "";
      },
      syncProxmox: (clusterId) => {
        const state = get();
        const cluster = (state.clusters ?? []).find((item) => item.id === clusterId);
        if (!cluster) return "Cluster not found.";
        if (!cluster.connected || !cluster.tokenPreview) return "Store an API token before syncing.";
        const known = new Set([...DEVICES, ...state.customDevices].flatMap((device) => [device.id, device.name, device.mgmtIp]));
        const matched = cluster.guests.filter((guest) => known.has(guest.name) || (guest.ip !== "" && known.has(guest.ip))).length;
        const event: FleetEvent = {
          id: `ev-pve-${Date.now().toString(36)}`,
          type: "proxmox.synced",
          source: "proxmox",
          payload: `${cluster.name} · ${cluster.guests.length} guests · ${matched} in inventory · ${cluster.guests.length - matched} not enrolled`,
          ago: "just now",
        };
        set((current) => ({
          clusters: (current.clusters ?? []).map((item) => (item.id === clusterId ? { ...item, lastSync: "just now" } : item)),
          ...pushEvent(current, event),
        }));
        return "";
      },
      stageRoute: (deviceId, input) => {
        const prefix = input.prefix.trim();
        const nextHop = input.nextHop.trim();
        if (!isCidr(prefix)) return "Prefix must be an IPv4 CIDR.";
        if (!isIpv4(nextHop)) return "Next hop must be an IPv4 address.";
        const state = get();
        const device = deviceRecord(state, deviceId);
        if (!device) return "Node is not in inventory.";
        if (device.status === "down") return "Host unreachable.";
        if (!isNetworkRole(device.role)) return "Routes are collected on routers, firewalls, and switches.";
        const current = pendingNet(state, deviceId);
        if (current.routes.some((route) => route.prefix === prefix)) return "That prefix is already in the table.";
        const iface = state.facts?.[deviceId]?.interfaces.find((item) => item.mode === "routed" || item.mode === "mgmt")?.name ?? "mgmt0";
        const next = cloneConfig(current);
        next.routes = [...next.routes, { prefix, nextHop, protocol: "static", distance: 5, iface }];
        return stageProposal(device, "route", `static ${prefix} via ${nextHop}`, current, next);
      },
      stageAcl: (deviceId, input) => {
        const src = input.src.trim() || "any";
        const dst = input.dst.trim() || "any";
        if (!isAddr(src) || !isAddr(dst)) return "Source and destination must be any, an address, or a CIDR.";
        const state = get();
        const device = deviceRecord(state, deviceId);
        if (!device) return "Node is not in inventory.";
        if (device.status === "down") return "Host unreachable.";
        if (!isNetworkRole(device.role)) return "Access lists are collected on routers, firewalls, and switches.";
        const current = pendingNet(state, deviceId);
        const next = cloneConfig(current);
        if (next.acls.length === 0) next.acls = [{ name: "local-filter", iface: "mgmt0", direction: "in", entries: [] }];
        const acl = next.acls[0];
        const catchAll = acl.entries.find((entry) => entry.action === "permit" && entry.proto === "ip" && entry.src === "any" && entry.dst === "any");
        const used = new Set(acl.entries.map((entry) => entry.seq));
        let seq = catchAll ? catchAll.seq - 1 : acl.entries.reduce((max, entry) => Math.max(max, entry.seq), 0) + 10;
        while (used.has(seq) && seq > 1) seq -= 1;
        if (seq < 1) seq = acl.entries.reduce((max, entry) => Math.max(max, entry.seq), 0) + 10;
        acl.entries = [...acl.entries, { seq, action: input.action, proto: input.proto, src, dst, comment: input.comment.trim() }].sort((a, b) => a.seq - b.seq);
        return stageProposal(device, "acl", `${input.action} ${input.proto} ${src} ${dst}`, current, next);
      },
      stageWithdrawRoute: (deviceId, input) => {
        const ready = readyToStage(get(), deviceId);
        if (typeof ready === "string") return ready;
        const hit = ready.current.routes.find((route) => route.prefix === input.prefix && route.nextHop === input.nextHop && route.protocol === input.protocol);
        if (!hit) return "That route is not in the running table.";
        const next = cloneConfig(ready.current);
        next.routes = next.routes.filter((route) => route !== hit && !(route.prefix === hit.prefix && route.nextHop === hit.nextHop && route.protocol === hit.protocol));
        return stageProposal(ready.device, "route", `withdraw ${hit.protocol} ${hit.prefix}`, ready.current, next);
      },
      stageWithdrawAcl: (deviceId, input) => {
        const ready = readyToStage(get(), deviceId);
        if (typeof ready === "string") return ready;
        const acl = ready.current.acls.find((item) => item.name === input.name);
        const entry = acl?.entries.find((item) => item.seq === input.seq);
        if (!acl || !entry) return "That access-list line is not in the running config.";
        const next = cloneConfig(ready.current);
        next.acls = next.acls.map((item) => (item.name === acl.name ? { ...item, entries: item.entries.filter((line) => line.seq !== entry.seq) } : item));
        return stageProposal(ready.device, "acl", `withdraw ${acl.name} ${entry.seq} ${entry.action} ${entry.proto}`, ready.current, next);
      },
      stageUpdateRoute: (deviceId, input) => {
        const ready = readyToStage(get(), deviceId);
        if (typeof ready === "string") return ready;
        const hit = ready.current.routes.find((route) => route.prefix === input.prefix && route.nextHop === input.nextHop && route.protocol === input.protocol);
        if (!hit) return "That route is not in the running table.";
        const prefix = input.prefixNext.trim();
        const nextHop = input.nextHopNext.trim();
        if (!isCidr(prefix)) return "Prefix must be an IPv4 CIDR.";
        if (nextHop !== "direct" && nextHop !== "dhcp" && !isIpv4(nextHop)) return "Next hop must be an IPv4 address, direct, or dhcp.";
        if (prefix === hit.prefix && nextHop === hit.nextHop) return "Nothing changed.";
        if (ready.current.routes.some((route) => route.prefix === prefix && route.nextHop === nextHop && route.protocol === hit.protocol)) return "That route is already in the table.";
        const next = cloneConfig(ready.current);
        next.routes = next.routes.map((route) => (route.prefix === hit.prefix && route.nextHop === hit.nextHop && route.protocol === hit.protocol ? { ...route, prefix, nextHop } : route));
        return stageProposal(ready.device, "route", `update ${hit.protocol} ${hit.prefix} → ${prefix} via ${nextHop}`, ready.current, next);
      },
      stageUpdateAcl: (deviceId, input) => {
        const ready = readyToStage(get(), deviceId);
        if (typeof ready === "string") return ready;
        const src = input.src.trim() || "any";
        const dst = input.dst.trim() || "any";
        if (!isAddr(src) || !isAddr(dst)) return "Source and destination must be any, an address, or a CIDR.";
        const acl = ready.current.acls.find((item) => item.name === input.name);
        const entry = acl?.entries.find((item) => item.seq === input.seq);
        if (!acl || !entry) return "That access-list line is not in the running config.";
        if (entry.action === input.action && entry.proto === input.proto && entry.src === src && entry.dst === dst && entry.comment === input.comment.trim()) return "Nothing changed.";
        const next = cloneConfig(ready.current);
        next.acls = next.acls.map((item) =>
          item.name === acl.name ? { ...item, entries: item.entries.map((line) => (line.seq === entry.seq ? { ...line, action: input.action, proto: input.proto, src, dst, comment: input.comment.trim() } : line)) } : item,
        );
        return stageProposal(ready.device, "acl", `update ${acl.name} ${entry.seq} ${input.action} ${input.proto}`, ready.current, next);
      },
      stageInterface: (deviceId, input) => {
        const state = get();
        const device = deviceRecord(state, deviceId);
        if (!device) return "Node is not in inventory.";
        if (device.status === "down") return "Host unreachable.";
        const before = pendingInterfaces(state, deviceId);
        if (!before) return "Collect facts before editing interfaces.";
        const current = before.find((item) => item.name === input.name);
        if (!current) return "That interface is not on this node.";
        const access = input.mode === "access" || input.mode === "mgmt";
        const vlan = access ? parseVlan(input.vlan) : null;
        if (access && vlan == null) return "VLAN must be 1–4094.";
        let allowed: number[] = [];
        if (input.mode === "trunk") {
          const parts = input.allowed.split(/[,\s]+/).filter(Boolean);
          if (parts.length === 0) return "List the allowed VLANs.";
          const ids = parts.map(parseVlan);
          if (ids.some((id) => id == null)) return "Allowed VLANs must be 1–4094.";
          allowed = [...new Set(ids.filter((id): id is number => id != null))].sort((a, b) => a - b);
        }
        const nextIface: InterfaceFact = {
          ...current,
          descr: input.descr.trim() || current.descr,
          admin: input.admin,
          mode: input.mode,
          vlan,
          allowed,
          poe: input.poe,
          oper: input.admin === "down" ? "down" : current.admin === "down" ? "up" : current.oper,
        };
        const after = before.map((item) => (item.name === current.name ? nextIface : item));
        if (interfaceDiff(before, after).includes("(no change)")) return "Nothing changed.";
        const summary = `${current.name} ${input.mode}${access ? ` vlan ${vlan}` : input.mode === "trunk" ? ` allowed ${allowed.join(",")}` : ""}`;
        return stageInterfaces(device, summary.trim(), before, after, pendingNet(state, deviceId));
      },
      stageVlan: (deviceId, input) => {
        const state = get();
        const device = deviceRecord(state, deviceId);
        if (!device) return "Node is not in inventory.";
        if (device.status === "down") return "Host unreachable.";
        const before = pendingInterfaces(state, deviceId);
        if (!before) return "Collect facts before editing VLANs.";
        const to = parseVlan(input.to);
        if (to == null) return "VLAN must be 1–4094.";
        if (to === input.from) return "That is already the VLAN id.";
        const used = before.some((item) => item.vlan === input.from || (item.allowed ?? []).includes(input.from));
        if (!used) return "That VLAN is not on this node.";
        const after = before.map((item) => ({
          ...item,
          vlan: item.vlan === input.from ? to : item.vlan,
          allowed: [...new Set((item.allowed ?? []).map((id) => (id === input.from ? to : id)))].sort((a, b) => a - b),
        }));
        return stageInterfaces(device, `vlan ${input.from} → ${to}`, before, after, pendingNet(state, deviceId));
      },
      stageAddLocalUser: (deviceId, input) => {
        const ready = readyToStage(get(), deviceId);
        if (typeof ready === "string") return ready;
        const username = input.username.trim();
        if (!USER_NAME.test(username)) return "Username must start with a letter and stay within 32 characters (letters, digits, . _ -).";
        if (ready.current.users.some((user) => user.username === username)) return "That username is already on the device.";
        const applied = applySecret(input.password, "unset", true);
        if ("error" in applied) return applied.error;
        const next = cloneConfig(ready.current);
        next.users = [...next.users, { username, role: input.role, secret: applied.secret }];
        return stageProposal(ready.device, "user", `add local user ${username} role ${input.role}`, ready.current, next);
      },
      stageUpdateLocalUser: (deviceId, input) => {
        const ready = readyToStage(get(), deviceId);
        if (typeof ready === "string") return ready;
        const hit = ready.current.users.find((user) => user.username === input.username);
        if (!hit) return "That local user is not on the device.";
        if (hit.role === "admin" && input.role !== "admin" && ready.current.users.filter((user) => user.role === "admin").length < 2) {
          return "The device needs one local admin.";
        }
        const applied = applySecret(input.password, hit.secret, false);
        if ("error" in applied) return applied.error;
        if (hit.role === input.role && hit.secret === applied.secret) return "Nothing changed.";
        const next = cloneConfig(ready.current);
        next.users = next.users.map((user) => (user.username === hit.username ? { ...user, role: input.role, secret: applied.secret } : user));
        const secretNote = hit.secret === applied.secret ? "" : " secret rotated";
        return stageProposal(ready.device, "user", `update local user ${hit.username} role ${input.role}${secretNote}`, ready.current, next);
      },
      stageRemoveLocalUser: (deviceId, username) => {
        const ready = readyToStage(get(), deviceId);
        if (typeof ready === "string") return ready;
        const hit = ready.current.users.find((user) => user.username === username);
        if (!hit) return "That local user is not on the device.";
        if (hit.role === "admin" && ready.current.users.filter((user) => user.role === "admin").length < 2) return "The device needs one local admin.";
        const next = cloneConfig(ready.current);
        next.users = next.users.filter((user) => user.username !== hit.username);
        return stageProposal(ready.device, "user", `remove local user ${hit.username}`, ready.current, next);
      },
      commitProposal: (id) => {
        const state = get();
        const proposal = (state.proposals ?? []).find((item) => item.id === id);
        if (!proposal) return "Change not found.";
        if (proposal.status !== "staged") return "Only a staged change can be committed.";
        const device = deviceRecord(state, proposal.deviceId);
        if (proposal.kind === "interface" && (!state.facts?.[proposal.deviceId] || !proposal.interfaces)) return "No interface facts to update.";
        const committed: FleetEvent = {
          id: `ev-commit-${id}`,
          type: "config.committed",
          source: "config",
          payload: `${device?.name ?? proposal.deviceId} ${proposal.summary}`,
          ago: "just now",
        };
        const plane = proposal.kind === "interface" ? "interface" : "net";
        const seq = proposal.seq ?? 0;
        set((current) => {
          const factsNow = current.facts?.[proposal.deviceId];
          let next: Persisted = {
            ...current,
            proposals: (current.proposals ?? []).map((item) => {
              if (item.id === id) return { ...item, status: "committed" as const, ago: "just now" };
              const same = item.deviceId === proposal.deviceId && item.status === "staged" && (item.kind === "interface" ? "interface" : "net") === plane;
              if (same && (item.seq ?? 0) < seq) return { ...item, status: "discarded" as const, ago: "just now" };
              return item;
            }),
          };
          if (proposal.kind === "interface" && factsNow && proposal.interfaces) {
            next = { ...next, facts: { ...current.facts, [proposal.deviceId]: { ...factsNow, interfaces: proposal.interfaces.map(cloneIface) } } };
          } else if (proposal.kind !== "interface") {
            next = { ...next, netConfigs: { ...(current.netConfigs ?? {}), [proposal.deviceId]: cloneConfig(proposal.next) } };
          }
          next = { ...next, ...pushEvent(next, committed) };
          const savedFacts = next.facts?.[proposal.deviceId];
          const savedNet = next.netConfigs?.[proposal.deviceId];
          const runningSnap = (next.running ?? {})[proposal.deviceId] ?? snapshotFrom(current.facts?.[proposal.deviceId], current.netConfigs?.[proposal.deviceId], "unknown");
          if (driftDiff(runningSnap, snapshotFrom(savedFacts, savedNet, savedFacts?.collectedAt ?? "committed"))) {
            const drift: FleetEvent = {
              id: `ev-drift-${id}`,
              type: "config.drifted",
              source: "config",
              payload: `${device?.name ?? proposal.deviceId} saved differs from last collect`,
              ago: "just now",
            };
            next = { ...next, ...pushEvent(next, drift) };
          }
          return next;
        });
        return "";
      },
      discardProposal: (id) =>
        set((current) => ({
          proposals: (current.proposals ?? []).map((item) => (item.id === id && item.status === "staged" ? { ...item, status: "discarded" as const, ago: "just now" } : item)),
        })),
      createOperator: (input) =>
        set((current) => ({
          operators: [...current.operators, { id: `user-${Date.now().toString(36)}`, username: input.username.trim(), email: input.email.trim(), roleId: input.roleId }],
        })),
      setOperatorRole: (id, roleId) => set((current) => ({ operators: current.operators.map((user) => (user.id === id ? { ...user, roleId } : user)) })),
      createRole: (name, permissions) =>
        set((current) => ({ roles: [...current.roles, { id: `role-${Date.now().toString(36)}`, name: name.trim(), permissions }] })),
      createToken: (name) => {
        const raw = `oc_${Math.random().toString(36).slice(2, 10)}${Math.random().toString(36).slice(2, 6)}`;
        const preview = `${raw.slice(0, 6)}…${raw.slice(-4)}`;
        set((current) => ({ tokens: [{ id: `tok-${Date.now().toString(36)}`, name: name.trim(), preview, created: "just now" }, ...current.tokens] }));
        return raw;
      },
      revokeToken: (id) => set((current) => ({ tokens: current.tokens.filter((token) => token.id !== id) })),
      reset: () => {
        clearTimers();
        set(fresh());
      },
    }),
    {
      name: "omnicore",
      skipHydration: true,
      partialize: (state) => ({
        scope: state.scope,
        alertState: state.alertState,
        maintenance: state.maintenance,
        notes: state.notes,
        customDevices: state.customDevices,
        customLinks: state.customLinks,
        customSites: state.customSites,
        customRunbooks: state.customRunbooks,
        activity: state.activity,
        jobs: state.jobs,
        agents: state.agents,
        events: state.events,
        rules: state.rules,
        schedules: state.schedules,
        templates: state.templates,
        workflows: state.workflows,
        runs: state.runs,
        credentials: state.credentials,
        operators: state.operators,
        roles: state.roles,
        tokens: state.tokens,
        facts: state.facts,
        providers: state.providers,
        acsLog: state.acsLog,
        oidcLog: state.oidcLog,
        oidPack: state.oidPack,
        netbox: state.netbox,
        sessions: state.sessions,
        clusters: state.clusters,
        netConfigs: state.netConfigs,
        proposals: state.proposals,
        running: state.running,
      }),
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<Persisted>;
        const base = current as Persisted;
        const facts = repairFacts(saved.facts, base.facts);
        const netConfigs = repairNetConfigs(saved.netConfigs, base.netConfigs);
        return {
          ...current,
          ...saved,
          sessions: saved.sessions ?? base.sessions,
          clusters: saved.clusters ?? base.clusters,
          netConfigs,
          proposals: saved.proposals ?? base.proposals,
          facts,
          running: repairRunning(saved.running, facts, netConfigs),
          customSites: saved.customSites ?? base.customSites,
          customRunbooks: saved.customRunbooks ?? base.customRunbooks,
          providers: repairProviders(saved.providers, base.providers),
          acsLog: saved.acsLog ?? base.acsLog,
          oidcLog: saved.oidcLog ?? base.oidcLog,
          oidPack: saved.oidPack ?? base.oidPack,
          netbox: saved.netbox ?? base.netbox,
        };
      },
    },
  ),
);

export function useOmniReady() {
  useEffect(() => {
    void useOmni.persist.rehydrate();
  }, []);
}
