import { createFileRoute, Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { AlertRow, DiffTable, FieldLabel, Meter, MetricChart, PageHeader, StatusPill, btnGhost, btnSolid, fieldClass } from "@/components/omni/bits";
import { ALERTS, ROLE_LABEL, SERVICES } from "@/lib/omni/catalog";
import { formatUptime, liveValue, loadLabel, series, useFleet, useNow } from "@/lib/omni/model";
import type { ConfigProposal, Credential, DeviceFacts, FactSource, InterfaceMode, LocalUser, NetConfig, ProxmoxCluster, ProxmoxGuest, ShellSession, Transport } from "@/lib/omni/ops";
import { driftDiff, isNetworkRole, vlanRows } from "@/lib/omni/ops";
import { useOmni } from "@/lib/omni/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/node/$id")({
  head: () => ({ meta: [{ title: "Node · OmniCore" }] }),
  component: NodePage,
});

function NodePage() {
  const { id } = Route.useParams();
  const fleet = useFleet();
  const now = useNow();
  const note = useOmni((s) => s.notes[id] ?? "");
  const setNote = useOmni((s) => s.setNote);
  const toggleMaintenance = useOmni((s) => s.toggleMaintenance);
  const maintenance = useOmni((s) => Boolean(s.maintenance[id]));
  const alertState = useOmni((s) => s.alertState);
  const allJobs = useOmni((s) => s.jobs);
  const allCredentials = useOmni((s) => s.credentials);
  const jobs = useMemo(() => allJobs.filter((job) => job.deviceId === id), [allJobs, id]);
  const credentials = useMemo(() => allCredentials.filter((item) => item.deviceId === id), [allCredentials, id]);
  const agent = useOmni((s) => s.agents.find((item) => item.deviceId === id));
  const dispatchJob = useOmni((s) => s.dispatchJob);
  const issueRegistration = useOmni((s) => s.issueRegistration);
  const addCredential = useOmni((s) => s.addCredential);
  const removeCredential = useOmni((s) => s.removeCredential);
  const retireDevice = useOmni((s) => s.retireDevice);
  const facts = useOmni((s) => s.facts?.[id]);
  const collectFacts = useOmni((s) => s.collectFacts);
  const allSessions = useOmni((s) => s.sessions);
  const sessions = useMemo(() => (allSessions ?? []).filter((item) => item.deviceId === id), [allSessions, id]);
  const openShell = useOmni((s) => s.openShell);
  const writeShell = useOmni((s) => s.writeShell);
  const closeShell = useOmni((s) => s.closeShell);
  const clusters = useOmni((s) => s.clusters);
  const netConfigs = useOmni((s) => s.netConfigs);
  const allProposals = useOmni((s) => s.proposals);
  const proposals = useMemo(() => (allProposals ?? []).filter((item) => item.deviceId === id), [allProposals, id]);
  const stageRoute = useOmni((s) => s.stageRoute);
  const stageAcl = useOmni((s) => s.stageAcl);
  const stageWithdrawRoute = useOmni((s) => s.stageWithdrawRoute);
  const stageWithdrawAcl = useOmni((s) => s.stageWithdrawAcl);
  const stageUpdateRoute = useOmni((s) => s.stageUpdateRoute);
  const stageUpdateAcl = useOmni((s) => s.stageUpdateAcl);
  const stageInterface = useOmni((s) => s.stageInterface);
  const stageVlan = useOmni((s) => s.stageVlan);
  const stageAddLocalUser = useOmni((s) => s.stageAddLocalUser);
  const stageUpdateLocalUser = useOmni((s) => s.stageUpdateLocalUser);
  const stageRemoveLocalUser = useOmni((s) => s.stageRemoveLocalUser);
  const runningSnap = useOmni((s) => s.running?.[id]);
  const commitProposal = useOmni((s) => s.commitProposal);
  const discardProposal = useOmni((s) => s.discardProposal);
  const navigate = useNavigate();
  const hash = useRouterState({ select: (s) => s.location.hash });
  const device = fleet.allDevices.find((item) => item.id === id);

  useEffect(() => {
    if (!hash) return;
    document.getElementById(hash)?.scrollIntoView({ block: "start" });
  }, [hash, id]);

  if (!device) {
    return (
      <div className="py-10">
        <h1 className="text-2xl font-medium text-fg">Node not in inventory</h1>
        <Link to="/inventory" className="mt-4 inline-flex text-sm text-copper">
          Back to inventory
        </Link>
      </div>
    );
  }

  const services = SERVICES.filter((service) => service.deviceId === device.id).map((service) => ({
    ...service,
    effective: device.effective === "down" ? ("down" as const) : service.status,
  }));
  const alerts = ALERTS.filter((alert) => alert.deviceId === device.id).map((alert) => ({
    ...alert,
    lifecycle: alertState[alert.id] ?? alert.state,
    site: device.site,
    device,
  }));
  const peers = fleet.links.flatMap((link) => {
    const otherId = link.a === device.id ? link.b : link.b === device.id ? link.a : null;
    if (!otherId) return [];
    const other = fleet.allDevices.find((item) => item.id === otherId);
    return [{ link, other }];
  });

  return (
    <div>
      <PageHeader
        eyebrow={device.site.name}
        title={device.name}
        lede={`${device.vendor} ${device.model}. ${ROLE_LABEL[device.role]} at ${device.mgmtIp}.`}
        actions={
          <>
            <StatusPill value={device.effective} />
            <button type="button" className={btnGhost} onClick={() => toggleMaintenance(device.id)} disabled={device.status === "down"}>
              {maintenance ? "Return to service" : "Set maintenance"}
            </button>
            {device.tags.includes("enrolled") ? (
              <button
                type="button"
                className={btnGhost}
                onClick={() => {
                  if (retireDevice(device.id)) void navigate({ to: "/inventory" });
                }}
              >
                Remove node
              </button>
            ) : null}
          </>
        }
      />

      <DriftPanel facts={facts} net={netConfigs?.[device.id]} running={runningSnap} onCollect={(source) => collectFacts(device.id, source)} />

      {isNetworkRole(device.role) ? (
        <Policy
          config={netConfigs?.[device.id]}
          proposals={proposals}
          onRoute={(prefix, nextHop) => stageRoute(device.id, { prefix, nextHop })}
          onAcl={(entry) => stageAcl(device.id, entry)}
          onWithdrawRoute={(route) => stageWithdrawRoute(device.id, route)}
          onWithdrawAcl={(entry) => stageWithdrawAcl(device.id, entry)}
          onUpdateRoute={(route) => stageUpdateRoute(device.id, route)}
          onUpdateAcl={(entry) => stageUpdateAcl(device.id, entry)}
          onCommit={commitProposal}
          onDiscard={discardProposal}
        />
      ) : null}

      {isNetworkRole(device.role) ? (
        <LocalUsers
          config={netConfigs?.[device.id]}
          proposals={proposals}
          onAdd={(input) => stageAddLocalUser(device.id, input)}
          onUpdate={(input) => stageUpdateLocalUser(device.id, input)}
          onRemove={(username) => stageRemoveLocalUser(device.id, username)}
          onCommit={commitProposal}
          onDiscard={discardProposal}
        />
      ) : null}

      <Operate
        deviceId={device.id}
        jobs={jobs}
        credentials={credentials}
        agentStatus={agent?.status}
        onRun={(command, transport) => dispatchJob({ deviceId: device.id, command, transport })}
        onToken={() => issueRegistration(device.id)}
        onCredential={(label, kind) => addCredential({ deviceId: device.id, label, kind })}
        onRemoveCredential={removeCredential}
      />

      <Console
        name={device.name}
        role={device.role}
        sessions={sessions}
        onOpen={(preference) => openShell(device.id, preference)}
        onWrite={writeShell}
        onClose={closeShell}
      />

      <FactsPanel
        facts={facts}
        deviceId={device.id}
        role={device.role}
        now={now}
        proposals={proposals}
        onCollect={(source) => collectFacts(device.id, source)}
        onInterface={(input) => stageInterface(device.id, input)}
        onVlan={(from, to) => stageVlan(device.id, { from, to })}
        onCommit={commitProposal}
        onDiscard={discardProposal}
      />

      <Guests device={device} clusters={clusters ?? []} devices={fleet.allDevices} />

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="rounded-lg bg-panel p-4 shadow-ring lg:col-span-2">
          <div className="grid gap-4 sm:grid-cols-3">
            <Meter value={device.cpuLive} label={loadLabel(device.role)} />
            {device.role === "ups" ? null : <Meter value={device.memLive} label="Memory" />}
            {device.diskLive != null ? <Meter value={device.diskLive} label="Disk" /> : null}
          </div>
          <div className="mt-4">
            <p className="mb-2 text-xs tracking-wide text-faint uppercase">{loadLabel(device.role)} trend</p>
            <MetricChart data={series(device.cpu, `${device.id}:cpu`, now, 5)} label={loadLabel(device.role)} />
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <div>
              <dt className="text-xs text-faint">Uptime</dt>
              <dd className="font-mono text-fg">{formatUptime(device.uptimeHours)}</dd>
            </div>
            <div>
              <dt className="text-xs text-faint">Draw</dt>
              <dd className="font-mono text-fg">{device.effective === "down" ? "—" : `${device.watts} W`}</dd>
            </div>
            <div>
              <dt className="text-xs text-faint">Address</dt>
              <dd className="font-mono text-fg">{device.mgmtIp}</dd>
            </div>
            <div>
              <dt className="text-xs text-faint">Tags</dt>
              <dd className="text-fg">{device.tags.join(", ")}</dd>
            </div>
          </dl>
        </section>

        <section className="rounded-lg bg-panel p-4 shadow-ring">
          <h2 className="text-sm font-medium text-fg">Operator note</h2>
          <textarea
            className={cn(fieldClass, "mt-3 h-32 py-2")}
            value={note}
            onChange={(event) => setNote(device.id, event.target.value)}
            placeholder="What changed, and what to watch."
          />
          <p className="mt-2 text-xs text-faint">Saved in this browser.</p>
        </section>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <section className="rounded-lg bg-panel p-4 shadow-ring">
          <h2 className="text-sm font-medium text-fg">Links</h2>
          <ul className="mt-2">
            {peers.map(({ link, other }) => (
              <li key={link.id} className="flex items-center justify-between gap-3 border-b border-line py-3 text-sm last:border-b-0">
                <span>
                  {other ? (
                    <Link to="/node/$id" params={{ id: other.id }} className="font-mono text-fg">
                      {other.name}
                    </Link>
                  ) : (
                    <span className="text-muted">Unknown peer</span>
                  )}
                  <span className="mt-1 block text-xs text-faint">
                    {link.medium} · {link.capacityGbps} Gbps · {link.utilLive}%
                  </span>
                </span>
                <StatusPill value={link.status} />
              </li>
            ))}
            {peers.length === 0 ? <li className="py-3 text-sm text-muted">No links recorded.</li> : null}
          </ul>
        </section>

        <section className="rounded-lg bg-panel p-4 shadow-ring">
          <h2 className="text-sm font-medium text-fg">Services</h2>
          <ul className="mt-2">
            {services.map((service) => (
              <li key={service.id} className="flex items-center justify-between gap-3 border-b border-line py-3 text-sm last:border-b-0">
                <span>
                  <span className="text-fg">{service.name}</span>
                  <span className="mt-1 block font-mono text-xs text-faint">
                    {service.kind} · :{service.port} · {service.version}
                  </span>
                </span>
                <StatusPill value={service.effective} />
              </li>
            ))}
            {services.length === 0 ? <li className="py-3 text-sm text-muted">No managed services on this node.</li> : null}
          </ul>
        </section>
      </div>

      {alerts.length ? (
        <section className="mt-4 rounded-lg bg-panel p-4 shadow-ring">
          <h2 className="text-sm font-medium text-fg">Alerts</h2>
          {alerts.map((alert) => (
            <AlertRow key={alert.id} alert={alert} />
          ))}
        </section>
      ) : null}
    </div>
  );
}

function Operate({
  deviceId,
  jobs,
  credentials,
  agentStatus,
  onRun,
  onToken,
  onCredential,
  onRemoveCredential,
}: {
  deviceId: string;
  jobs: { id: string; command: string; status: string; ago: string }[];
  credentials: Credential[];
  agentStatus?: string;
  onRun: (command: string, transport: Transport) => void;
  onToken: () => string;
  onCredential: (label: string, kind: Credential["kind"]) => void;
  onRemoveCredential: (id: string) => void;
}) {
  const [command, setCommand] = useState("uname -a");
  const [transport, setTransport] = useState<Transport>("auto");
  const [token, setToken] = useState("");
  const [label, setLabel] = useState("");
  const [kind, setKind] = useState<Credential["kind"]>("ssh_password");

  return (
    <section className="mb-4 rounded-lg bg-panel p-4 shadow-ring">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-medium text-fg">Run a job</h2>
        <span className="text-xs text-faint">Agent {agentStatus ?? "not registered"} · {deviceId}</span>
      </div>
      <form
        className="mt-3 flex flex-col gap-2 sm:flex-row"
        onSubmit={(event) => {
          event.preventDefault();
          if (!command.trim()) return;
          onRun(command, transport);
        }}
      >
        <input className={fieldClass} value={command} onChange={(event) => setCommand(event.target.value)} />
        <select className={`${fieldClass} sm:w-40`} value={transport} onChange={(event) => setTransport(event.target.value as Transport)}>
          <option value="auto">auto</option>
          <option value="agent">agent</option>
          <option value="ssh">ssh</option>
          <option value="snmp">snmp</option>
        </select>
        <button type="submit" className={btnSolid}>
          Dispatch
        </button>
      </form>
      <ul className="mt-3">
        {jobs.slice(0, 3).map((job) => (
          <li key={job.id} className="flex items-center justify-between gap-3 border-t border-line py-2 text-sm">
            <Link to="/jobs/$id" params={{ id: job.id }} className="truncate font-mono text-xs text-copper">
              {job.command}
            </Link>
            <StatusPill value={job.status} />
          </li>
        ))}
      </ul>
      <div className="mt-4 grid gap-4 border-t border-line pt-4 md:grid-cols-2">
        <div>
          <h3 className="text-sm font-medium">Credentials</h3>
          <p className="mt-1 text-xs text-faint">Secrets are accepted once and never shown again.</p>
          <ul className="mt-2">
            {credentials.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-2 py-1 text-sm">
                <span>{item.label}</span>
                <span className="flex items-center gap-3">
                  <span className="font-mono text-xs text-faint">{item.kind}</span>
                  <button type="button" className="text-xs text-muted" onClick={() => onRemoveCredential(item.id)}>
                    Remove
                  </button>
                </span>
              </li>
            ))}
            {credentials.length === 0 ? <li className="py-1 text-sm text-muted">None stored.</li> : null}
          </ul>
          <form
            className="mt-2 flex flex-col gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              if (!label.trim()) return;
              onCredential(label, kind);
              setLabel("");
            }}
          >
            <input className={fieldClass} placeholder="Label" value={label} onChange={(event) => setLabel(event.target.value)} />
            <input className={fieldClass} type="password" placeholder="Secret" autoComplete="new-password" />
            <select className={fieldClass} value={kind} onChange={(event) => setKind(event.target.value as Credential["kind"])}>
              <option value="ssh_password">ssh_password</option>
              <option value="ssh_key">ssh_key</option>
              <option value="snmp_community">snmp_community</option>
            </select>
            <button type="submit" className={btnGhost}>
              Store credential
            </button>
          </form>
        </div>
        <div>
          <h3 className="text-sm font-medium">Agent registration</h3>
          <p className="mt-1 text-xs text-faint">One-time token. The agent comes online for this node.</p>
          <button type="button" className={`${btnGhost} mt-3`} onClick={() => setToken(onToken())}>
            Issue token
          </button>
          {token ? <p className="mt-3 break-all font-mono text-xs text-copper">{token}</p> : null}
        </div>
      </div>
    </section>
  );
}

function FactsPanel({
  facts,
  deviceId,
  role,
  now,
  proposals,
  onCollect,
  onInterface,
  onVlan,
  onCommit,
  onDiscard,
}: {
  facts?: DeviceFacts;
  deviceId: string;
  role: string;
  now: number | null;
  proposals: ConfigProposal[];
  onCollect: (source: FactSource) => string;
  onInterface: (input: { name: string; admin: "up" | "down"; mode: InterfaceMode; vlan: string; allowed: string; descr: string; poe: "on" | "off" | "none" }) => string;
  onVlan: (from: number, to: string) => string;
  onCommit: (id: string) => string;
  onDiscard: (id: string) => void;
}) {
  const [error, setError] = useState("");
  const [editName, setEditName] = useState<string | null>(null);
  const [admin, setAdmin] = useState<"up" | "down">("up");
  const [mode, setMode] = useState<InterfaceMode>("access");
  const [vlan, setVlan] = useState("");
  const [allowed, setAllowed] = useState("");
  const [descr, setDescr] = useState("");
  const [poe, setPoe] = useState<"on" | "off" | "none">("none");
  const [vlanFrom, setVlanFrom] = useState<number | null>(null);
  const [vlanTo, setVlanTo] = useState("");
  const collect = (source: FactSource) => setError(onCollect(source));
  const stale = facts?.interfaces.some((item) => item.mode == null) ?? false;
  const vlans = facts ? vlanRows(facts.interfaces) : [];
  const staged = proposals.filter((item) => item.status === "staged" && item.kind === "interface").sort((a, b) => (a.seq ?? 0) - (b.seq ?? 0));
  const ports = role === "switch" || role === "ap";
  const openEdit = (item: DeviceFacts["interfaces"][number]) => {
    setEditName(item.name);
    setAdmin(item.admin ?? item.oper);
    setMode(item.mode ?? "access");
    setVlan(item.vlan == null ? "" : String(item.vlan));
    setAllowed((item.allowed ?? []).join(","));
    setDescr(item.descr);
    setPoe(item.poe ?? "none");
    setVlanFrom(null);
    setError("");
  };
  const closeEdit = () => {
    setEditName(null);
    setVlanFrom(null);
    setError("");
  };

  return (
    <section id={ports ? "ports" : "interfaces"} className="mb-4 rounded-lg bg-panel p-4 shadow-ring">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-medium text-fg">{ports ? "Ports" : "Interfaces"}</h2>
          <p className="mt-1 text-xs text-faint">
            {ports ? "Port description, admin state, VLAN, and PoE. " : "Interface description, mode, and VLAN. "}
            Hover a field title for what it changes. Cancel leaves the running config alone.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={btnGhost} onClick={() => collect("agent")}>
            Agent
          </button>
          <button type="button" className={btnGhost} onClick={() => collect("ssh")}>
            SSH
          </button>
          <button type="button" className={btnSolid} onClick={() => collect("snmp")}>
            SNMP
          </button>
        </div>
      </div>
      {error ? <p className="mt-3 text-sm text-crit">{error}</p> : null}
      {staged.map((item) => (
        <DiffTable
          key={item.id}
          summary={`Staged · ${item.summary}`}
          diff={item.diff}
          onCommit={() => setError(onCommit(item.id))}
          onDiscard={() => {
            onDiscard(item.id);
            setError("");
          }}
        />
      ))}
      {!facts ? <p className="mt-4 text-sm text-muted">No facts stored for this node.</p> : null}
      {facts ? (
        <>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <Fact label="Profile" value={facts.profile} />
            <Fact label="Source" value={`${facts.source} · ${facts.collectedAt}`} />
            <Fact label="OS" value={facts.os} />
            <Fact label="Serial" value={facts.serial} />
            <Fact label="sysName" value={facts.sysName} mono />
            <Fact label="sysObjectID" value={facts.sysObjectId} mono />
            <Fact label="sysDescr" value={facts.sysDescr} />
          </dl>
          {stale ? <p className="mt-3 text-xs text-warn">Collect again to refresh VLAN membership.</p> : null}
          <ul className="mt-3">
            {facts.interfaces.map((item) => {
              const base = item.util ?? (item.oper === "down" ? 0 : 12);
              const util = item.oper === "down" ? 0 : liveValue(base, `${deviceId}:${item.name}`, now, 6);
              const open = editName === item.name;
              return (
                <li key={item.name} className="border-t border-line py-3 text-sm">
                  <div className="grid gap-2 sm:grid-cols-[6.5rem_minmax(0,1fr)_5.5rem_6.5rem_auto] sm:items-center">
                    <span className="font-mono text-xs text-fg">{item.name}</span>
                    <span className="min-w-0 text-xs text-muted">
                      <span className="block truncate">
                        {item.descr}
                        {item.address ? ` · ${item.address}` : ""} · {item.speed}
                      </span>
                      <span className="mt-1 block text-faint">
                        {item.mode ?? "unknown"}
                        {item.vlan != null ? ` · vlan ${item.vlan}` : ""}
                        {item.mode === "trunk" && item.allowed?.length ? ` · ${item.allowed.join(",")}` : ""}
                        {item.poe && item.poe !== "none" ? ` · poe ${item.poe}` : ""}
                      </span>
                    </span>
                    <span className="text-xs text-faint">
                      {item.admin ?? item.oper}/{item.oper}
                    </span>
                    <span className="text-xs text-muted">
                      <span className="font-mono tabular-nums text-fg">{util}%</span>
                      <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-ink">
                        <span className="block h-full rounded-full bg-copper" style={{ width: `${util}%` }} />
                      </span>
                    </span>
                    <button type="button" className="h-11 px-2 text-sm text-copper" onClick={() => openEdit(item)}>
                      Edit
                    </button>
                  </div>
                  {open ? (
                    <form
                      className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3"
                      onSubmit={(event) => {
                        event.preventDefault();
                        setError(onInterface({ name: item.name, admin, mode, vlan, allowed, descr, poe }));
                      }}
                    >
                      <FieldLabel label="Description" hint="Operator-facing name for this port. Shown in inventory and the interface diff.">
                        <input className={fieldClass} value={descr} aria-label="Description" onChange={(event) => setDescr(event.target.value)} />
                      </FieldLabel>
                      <FieldLabel label="Admin" hint="Administrative state. Down forces the operational state down until you bring it back up.">
                        <select className={fieldClass} value={admin} aria-label="Admin" onChange={(event) => setAdmin(event.target.value as "up" | "down")}>
                          <option value="up">admin up</option>
                          <option value="down">admin down</option>
                        </select>
                      </FieldLabel>
                      <FieldLabel label="Mode" hint="Access carries one VLAN. Trunk carries the allowed list. Routed and mgmt do not switch VLANs.">
                        <select className={fieldClass} value={mode} aria-label="Mode" onChange={(event) => setMode(event.target.value as InterfaceMode)}>
                          <option value="access">access</option>
                          <option value="trunk">trunk</option>
                          <option value="routed">routed</option>
                          <option value="mgmt">mgmt</option>
                        </select>
                      </FieldLabel>
                      {mode === "access" || mode === "mgmt" ? (
                        <FieldLabel label="VLAN" hint="Access or management VLAN, 1–4094. Cisco, Arista, and Aruba use the same id.">
                          <input className={fieldClass} value={vlan} aria-label="VLAN" placeholder="20" onChange={(event) => setVlan(event.target.value)} />
                        </FieldLabel>
                      ) : null}
                      {mode === "trunk" ? (
                        <FieldLabel label="Allowed VLANs" hint="Comma-separated VLAN ids permitted on this trunk.">
                          <input className={fieldClass} value={allowed} aria-label="Allowed VLANs" placeholder="10,20,40" onChange={(event) => setAllowed(event.target.value)} />
                        </FieldLabel>
                      ) : null}
                      {ports ? (
                        <FieldLabel label="PoE" hint="Power over Ethernet for a switch port. Radios stay none. Off stops powering the attached device.">
                          <select className={fieldClass} value={poe} aria-label="PoE" onChange={(event) => setPoe(event.target.value as "on" | "off" | "none")}>
                            <option value="none">poe none</option>
                            <option value="on">poe on</option>
                            <option value="off">poe off</option>
                          </select>
                        </FieldLabel>
                      ) : null}
                      <div className="flex gap-2 sm:col-span-2 lg:col-span-3">
                        <button type="submit" className={btnGhost}>
                          Stage interface
                        </button>
                        <button type="button" className={btnGhost} onClick={closeEdit}>
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : null}
                </li>
              );
            })}
          </ul>
          <h3 className="mt-4 text-sm font-medium text-fg">VLANs</h3>
          <ul className="mt-2">
            {vlans.map((row) => (
              <li key={row.id} className="border-t border-line py-2 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-fg">{row.id}</span>
                  <span className="min-w-0 flex-1 text-right text-xs text-muted">{row.members.join(", ")}</span>
                  <button
                    type="button"
                    className="h-11 shrink-0 px-2 text-sm text-copper"
                    onClick={() => {
                      setVlanFrom(row.id);
                      setVlanTo("");
                      setEditName(null);
                      setError("");
                    }}
                  >
                    Edit
                  </button>
                </div>
                {vlanFrom === row.id ? (
                  <form
                    className="mt-2 flex flex-wrap items-end gap-2"
                    onSubmit={(event) => {
                      event.preventDefault();
                      setError(onVlan(row.id, vlanTo));
                    }}
                  >
                    <FieldLabel label="New VLAN" hint="Renumbers this VLAN on every access port and trunk that carries it.">
                      <input className={`${fieldClass} max-w-40`} value={vlanTo} aria-label="New VLAN" placeholder="New id" onChange={(event) => setVlanTo(event.target.value)} />
                    </FieldLabel>
                    <button type="submit" className={btnGhost}>
                      Stage VLAN
                    </button>
                    <button type="button" className={btnGhost} onClick={closeEdit}>
                      Cancel
                    </button>
                  </form>
                ) : null}
              </li>
            ))}
            {vlans.length === 0 ? <li className="py-2 text-sm text-muted">No VLANs on this node.</li> : null}
          </ul>
        </>
      ) : null}
    </section>
  );
}

function Fact({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <dt className="text-xs text-faint">{label}</dt>
      <dd className={mono ? "font-mono text-xs text-fg" : "text-fg"}>{value}</dd>
    </div>
  );
}

function DriftPanel({
  facts,
  net,
  running,
  onCollect,
}: {
  facts?: DeviceFacts;
  net?: NetConfig;
  running?: { interfaces: DeviceFacts["interfaces"]; routes: NetConfig["routes"]; acls: NetConfig["acls"]; users: LocalUser[]; collectedAt: string };
  onCollect: (source: FactSource) => string;
}) {
  const [error, setError] = useState("");
  if (!facts) return null;
  const saved = {
    interfaces: facts.interfaces,
    routes: net?.routes ?? [],
    acls: net?.acls ?? [],
    users: net?.users ?? [],
    collectedAt: facts.collectedAt,
  };
  const diff = running ? driftDiff(running, saved) : "";
  return (
    <section className="mb-4 rounded-lg bg-panel p-4 shadow-ring">
      <h2 className="text-sm font-medium text-fg">Drift</h2>
      <p className="mt-1 text-xs text-faint">
        Running is the last collect ({running?.collectedAt ?? "never"}). Saved is what this console has committed. Collect again to confirm the device matches saved.
      </p>
      {error ? <p className="mt-3 text-sm text-crit">{error}</p> : null}
      {diff ? (
        <>
          <p className="mt-3 text-sm text-warn">Saved differs from the last collect. Collect facts to confirm.</p>
          <pre className="mt-3 overflow-x-auto rounded-md bg-ink px-3 py-2 font-mono text-xs whitespace-pre text-muted">{diff}</pre>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className={btnGhost} onClick={() => setError(onCollect("agent"))}>
              Agent
            </button>
            <button type="button" className={btnGhost} onClick={() => setError(onCollect("ssh"))}>
              SSH
            </button>
            <button type="button" className={btnSolid} onClick={() => setError(onCollect("snmp"))}>
              SNMP
            </button>
          </div>
        </>
      ) : (
        <p className="mt-3 text-sm text-muted">Running matches the last collect.</p>
      )}
    </section>
  );
}

function LocalUsers({
  config,
  proposals,
  onAdd,
  onUpdate,
  onRemove,
  onCommit,
  onDiscard,
}: {
  config?: NetConfig;
  proposals: ConfigProposal[];
  onAdd: (input: { username: string; role: LocalUser["role"]; password: string }) => string;
  onUpdate: (input: { username: string; role: LocalUser["role"]; password: string }) => string;
  onRemove: (username: string) => string;
  onCommit: (id: string) => string;
  onDiscard: (id: string) => void;
}) {
  const users = config?.users ?? [];
  const staged = proposals.filter((item) => item.status === "staged" && item.kind === "user").sort((a, b) => (a.seq ?? 0) - (b.seq ?? 0));
  const [editing, setEditing] = useState<string | null>(null);
  const [username, setUsername] = useState("");
  const [role, setRole] = useState<LocalUser["role"]>("operator");
  const [newRole, setNewRole] = useState<LocalUser["role"]>("operator");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState("");
  const open = (user: LocalUser) => {
    setEditing(user.username);
    setRole(user.role);
    setPassword("");
    setError("");
  };
  const close = () => {
    setEditing(null);
    setPassword("");
    setError("");
  };
  return (
    <section className="mb-4 rounded-lg bg-panel p-4 shadow-ring">
      <h2 className="text-sm font-medium text-fg">Local users</h2>
      <p className="mt-1 text-xs text-faint">Accounts on this device, not console logins. The password is checked, then discarded. The device only records whether a secret is set. The last local admin cannot be removed or demoted.</p>
      {staged.map((item) => (
        <DiffTable
          key={item.id}
          summary={`Staged · ${item.summary}`}
          diff={item.diff}
          onCommit={() => setError(onCommit(item.id))}
          onDiscard={() => {
            onDiscard(item.id);
            setError("");
          }}
        />
      ))}
      <ul className="mt-3">
        {users.map((user) => (
          <li key={user.username} className="border-t border-line py-2 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs text-fg">
                {user.username} <span className="text-muted">role {user.role}</span> <span className="text-faint">secret {user.secret}</span>
              </span>
              <span className="flex gap-1">
                <button type="button" className="h-11 px-2 text-sm text-copper" onClick={() => open(user)}>
                  Edit
                </button>
                <button type="button" className="h-11 px-2 text-sm text-copper" onClick={() => setError(onRemove(user.username))}>
                  Remove
                </button>
              </span>
            </div>
            {editing === user.username ? (
              <form
                className="mt-2 grid gap-2 sm:grid-cols-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  const message = onUpdate({ username: user.username, role, password });
                  setError(message);
                  if (!message) close();
                }}
              >
                <FieldLabel label="Role" hint="admin can change the device. operator runs it. readonly can look but not change. The last admin stays.">
                  <select className={fieldClass} value={role} aria-label="Role" onChange={(event) => setRole(event.target.value as LocalUser["role"])}>
                    <option value="admin">admin</option>
                    <option value="operator">operator</option>
                    <option value="readonly">readonly</option>
                  </select>
                </FieldLabel>
                <FieldLabel label="Password" hint="Leave blank to keep the current secret. Eight or more characters marks the secret set. The password is never stored.">
                  <input className={fieldClass} type="password" value={password} aria-label="Password" autoComplete="new-password" onChange={(event) => setPassword(event.target.value)} />
                </FieldLabel>
                <div className="flex gap-2 sm:col-span-2">
                  <button type="submit" className={btnGhost}>
                    Stage user
                  </button>
                  <button type="button" className={btnGhost} onClick={close}>
                    Cancel
                  </button>
                </div>
              </form>
            ) : null}
          </li>
        ))}
        {users.length === 0 ? <li className="py-2 text-sm text-muted">No local users on this device.</li> : null}
      </ul>
      <form
        className="mt-4 grid gap-2 border-t border-line pt-4 sm:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          const message = onAdd({ username, role: newRole, password: newPassword });
          setError(message);
          if (!message) {
            setUsername("");
            setNewPassword("");
            setNewRole("operator");
          }
        }}
      >
        <h3 className="text-sm font-medium sm:col-span-2">Add a local user</h3>
        <FieldLabel label="Username" hint="Device account. Starts with a letter, then letters, digits, dot, underscore, or hyphen, up to 32 characters.">
          <input className={fieldClass} value={username} aria-label="Username" onChange={(event) => setUsername(event.target.value)} />
        </FieldLabel>
        <FieldLabel label="Role" hint="admin can change the device. operator runs it. readonly can look but not change.">
          <select className={fieldClass} value={newRole} aria-label="New role" onChange={(event) => setNewRole(event.target.value as LocalUser["role"])}>
            <option value="operator">operator</option>
            <option value="readonly">readonly</option>
            <option value="admin">admin</option>
          </select>
        </FieldLabel>
        <FieldLabel label="Password" hint="Required for a new account, at least 8 characters. Checked here, then discarded. Only secret set is stored.">
          <input className={fieldClass} type="password" value={newPassword} aria-label="New password" autoComplete="new-password" onChange={(event) => setNewPassword(event.target.value)} />
        </FieldLabel>
        <div className="flex items-end">
          <button type="submit" className={btnGhost}>
            Stage user
          </button>
        </div>
      </form>
      {error ? <p className="mt-3 text-sm text-crit">{error}</p> : null}
    </section>
  );
}

function Console({
  name,
  role,
  sessions,
  onOpen,
  onWrite,
  onClose,
}: {
  name: string;
  role: string;
  sessions: ShellSession[];
  onOpen: (preference: "agent" | "ssh") => string;
  onWrite: (sessionId: string, command: string) => string;
  onClose: (sessionId: string) => void;
}) {
  const open = sessions.find((item) => item.status === "open");
  const shown = open ?? sessions[0];
  const [command, setCommand] = useState("");
  const [error, setError] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const prompt = isNetworkRole(role) ? `${name}> ` : `${name}:~$ `;
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [shown?.lines.length, shown?.id]);

  return (
    <section className="mb-4 rounded-lg bg-panel p-4 shadow-ring">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-medium text-fg">Console</h2>
          <p className="mt-1 text-xs text-faint">Agent PTY when the agent is online. SSH uses a stored key or password and is the fallback. exit closes the session.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={btnSolid}
            onClick={() => setError(onOpen("agent"))}
          >
            Open agent shell
          </button>
          <button type="button" className={btnGhost} onClick={() => setError(onOpen("ssh"))}>
            Open SSH shell
          </button>
          {open ? (
            <button type="button" className={btnGhost} onClick={() => onClose(open.id)}>
              Close session
            </button>
          ) : null}
        </div>
      </div>
      {error ? <p className="mt-3 text-sm text-crit">{error}</p> : null}
      {!shown ? <p className="mt-4 text-sm text-muted">No session yet.</p> : null}
      {shown ? (
        <div className="mt-3 overflow-hidden rounded-md bg-ink">
          <p className="border-b border-line px-3 py-2 text-xs text-faint">
            {shown.transport} · {shown.status} · opened {shown.openedAt}
            {shown.closedAt ? ` · closed ${shown.closedAt}` : ""}
          </p>
          <div className="h-64 overflow-y-auto px-3 py-2 font-mono text-xs leading-5">
            {shown.lines.map((line) => (
              <p key={line.id} className={line.kind === "err" ? "text-crit" : line.kind === "sys" ? "whitespace-pre-wrap text-info" : line.kind === "in" ? "text-fg" : "whitespace-pre-wrap text-muted"}>
                {line.kind === "in" ? <span className="text-copper">{prompt}</span> : null}
                {line.text}
              </p>
            ))}
            <div ref={end} />
          </div>
          {open ? (
            <form
              className="flex items-center gap-2 border-t border-line px-3"
              onSubmit={(event) => {
                event.preventDefault();
                const next = onWrite(open.id, command);
                setError(next);
                if (!next) setCommand("");
              }}
            >
              <span className="font-mono text-xs text-copper">{prompt}</span>
              <input
                className="h-11 min-w-0 flex-1 bg-transparent font-mono text-xs text-fg outline-none"
                value={command}
                onChange={(event) => setCommand(event.target.value)}
                aria-label="Console command"
                autoComplete="off"
                spellCheck={false}
              />
            </form>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

function guestRecord(guest: ProxmoxGuest, devices: { id: string; name: string; mgmtIp: string }[]) {
  return devices.find((item) => item.id === guest.name || item.name === guest.name || (guest.ip !== "" && item.mgmtIp === guest.ip));
}

function Guests({
  device,
  clusters,
  devices,
}: {
  device: { id: string; name: string; role: string; mgmtIp: string; model: string };
  clusters: ProxmoxCluster[];
  devices: { id: string; name: string; mgmtIp: string }[];
}) {
  const hosted = clusters.flatMap((cluster) => cluster.guests.filter((guest) => guest.node === device.id).map((guest) => ({ guest, cluster })));
  if (device.role === "hypervisor" && (/proxmox/i.test(device.model) || hosted.length > 0)) {
    return (
      <section className="mb-4 rounded-lg bg-panel p-4 shadow-ring">
        <h2 className="text-sm font-medium text-fg">Guests</h2>
        <p className="mt-1 text-xs text-faint">Read from the Proxmox API for this host. Start, stop, and delete stay on the cluster.</p>
        <ul className="mt-3">
          {hosted.map(({ guest, cluster }) => {
            const known = guestRecord(guest, devices);
            return (
              <li key={`${cluster.id}-${guest.vmid}`} className="grid gap-1 border-t border-line py-3 text-sm sm:grid-cols-[4.5rem_minmax(0,1fr)_6rem_8rem] sm:items-center">
                <span className="font-mono text-xs text-faint">{guest.vmid}</span>
                <span>
                  {known ? (
                    <Link to="/node/$id" params={{ id: known.id }} className="font-mono text-fg">
                      {guest.name}
                    </Link>
                  ) : (
                    <span className="font-mono text-fg">{guest.name}</span>
                  )}
                  <span className="mt-1 block text-xs text-faint">
                    {guest.kind} · {guest.vcpu} vCPU · {guest.memMb} MB · {guest.diskGb} GB
                    {guest.ip ? ` · ${guest.ip}` : ""}
                  </span>
                </span>
                <StatusPill value={guest.status === "running" ? "running" : "stopped"} />
                <span className="text-xs text-muted">{known ? cluster.name : "not in inventory"}</span>
              </li>
            );
          })}
          {hosted.length === 0 ? <li className="py-3 text-sm text-muted">No guests synced for this host.</li> : null}
        </ul>
      </section>
    );
  }
  const parent = clusters.flatMap((cluster) =>
    cluster.guests.filter((guest) => guest.name === device.name || (guest.ip !== "" && guest.ip === device.mgmtIp)).map((guest) => ({ guest, cluster })),
  );
  if (parent.length === 0) return null;
  const hit = parent[0];
  return (
    <section className="mb-4 rounded-lg bg-panel p-4 shadow-ring">
      <h2 className="text-sm font-medium text-fg">Hypervisor</h2>
      <p className="mt-2 text-sm text-muted">
        VMID {hit.guest.vmid} · {hit.guest.kind} · {hit.guest.status} on{" "}
        <Link to="/node/$id" params={{ id: hit.guest.node }} className="font-mono text-copper">
          {hit.guest.node}
        </Link>
        <span className="text-faint"> · {hit.cluster.name}</span>
      </p>
    </section>
  );
}

function Policy({
  config,
  proposals,
  onRoute,
  onAcl,
  onWithdrawRoute,
  onWithdrawAcl,
  onUpdateRoute,
  onUpdateAcl,
  onCommit,
  onDiscard,
}: {
  config?: NetConfig;
  proposals: ConfigProposal[];
  onRoute: (prefix: string, nextHop: string) => string;
  onAcl: (entry: { action: "permit" | "deny"; proto: string; src: string; dst: string; comment: string }) => string;
  onWithdrawRoute: (route: { prefix: string; nextHop: string; protocol: string }) => string;
  onWithdrawAcl: (entry: { name: string; seq: number }) => string;
  onUpdateRoute: (route: { prefix: string; nextHop: string; protocol: string; prefixNext: string; nextHopNext: string }) => string;
  onUpdateAcl: (entry: { name: string; seq: number; action: "permit" | "deny"; proto: string; src: string; dst: string; comment: string }) => string;
  onCommit: (id: string) => string;
  onDiscard: (id: string) => void;
}) {
  const running = config ?? { deviceId: "", routes: [], acls: [], users: [] };
  const netStaged = proposals.filter((item) => item.status === "staged" && (item.kind === "route" || item.kind === "acl")).sort((a, b) => (a.seq ?? 0) - (b.seq ?? 0));
  const history = proposals.filter((item) => item.status !== "staged" && item.kind !== "user" && item.kind !== "interface").slice(0, 3);
  const [prefix, setPrefix] = useState("");
  const [nextHop, setNextHop] = useState("");
  const [action, setAction] = useState<"permit" | "deny">("deny");
  const [proto, setProto] = useState("tcp");
  const [src, setSrc] = useState("any");
  const [dst, setDst] = useState("any");
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [routeKey, setRouteKey] = useState("");
  const [aclKey, setAclKey] = useState("");
  const [aclFilter, setAclFilter] = useState("all");
  const clearEdits = () => {
    setRouteKey("");
    setAclKey("");
    setPrefix("");
    setNextHop("");
    setComment("");
    setError("");
  };

  return (
    <section className="mb-4 rounded-lg bg-panel p-4 shadow-ring">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-medium text-fg">Routing and access lists</h2>
          <p className="mt-1 text-xs text-faint">Edit a route or ACL line in place, or add one. Withdraw still removes a line. Hover a field title for what it means.</p>
        </div>
        <Link to="/changes" className="text-sm text-copper">
          Change queue
        </Link>
      </div>
      {netStaged.map((item) => (
        <DiffTable
          key={item.id}
          summary={`Staged · ${item.summary}`}
          diff={item.diff}
          onCommit={() => setError(onCommit(item.id))}
          onDiscard={() => {
            onDiscard(item.id);
            setError("");
          }}
        />
      ))}
      {netStaged.length === 0 ? <p className="mt-3 text-sm text-muted">Nothing staged. Edit a line to change it in place, or stage a new route or ACL.</p> : null}
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div>
          <h3 className="text-sm font-medium">Routes</h3>
          <ul className="mt-2">
            {running.routes.map((route) => (
              <li key={`${route.protocol}-${route.prefix}-${route.nextHop}`} className="flex items-center justify-between gap-3 border-t border-line py-1">
                <span className="min-w-0 font-mono text-xs text-fg">
                  {route.protocol} {route.prefix} {route.nextHop === "direct" ? "direct" : `via ${route.nextHop}`} {route.iface}
                </span>
                <span className="flex shrink-0 gap-1">
                  <button
                    type="button"
                    className="h-11 px-2 text-sm text-copper"
                    onClick={() => {
                      setRouteKey(`${route.protocol}|${route.prefix}|${route.nextHop}`);
                      setPrefix(route.prefix);
                      setNextHop(route.nextHop);
                      setAclKey("");
                      setError("");
                    }}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="h-11 px-2 text-sm text-copper"
                    onClick={() => setError(onWithdrawRoute({ prefix: route.prefix, nextHop: route.nextHop, protocol: route.protocol }))}
                  >
                    Withdraw
                  </button>
                </span>
              </li>
            ))}
            {running.routes.length === 0 ? <li className="py-2 text-sm text-muted">No routes collected.</li> : null}
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-medium">Access lists</h3>
          <FieldLabel label="Filter" hint="Show one named access list, or every list on this node.">
            <select className={fieldClass} value={aclFilter} aria-label="Access list" onChange={(event) => setAclFilter(event.target.value)}>
              <option value="all">All access lists</option>
              {running.acls.map((acl) => (
                <option key={acl.name} value={acl.name}>
                  {acl.name}
                </option>
              ))}
            </select>
          </FieldLabel>
          <ul className="mt-2">
            {running.acls
              .filter((acl) => aclFilter === "all" || acl.name === aclFilter)
              .flatMap((acl) =>
                acl.entries.map((entry) => (
                  <li key={`${acl.name}-${entry.seq}`} className="flex items-center justify-between gap-3 border-t border-line py-1">
                    <span className="min-w-0 font-mono text-xs text-fg">
                      {acl.name} {entry.seq} {entry.action} {entry.proto} {entry.src} {entry.dst}
                      {entry.comment ? <span className="text-faint"> #{entry.comment}</span> : null}
                    </span>
                    <span className="flex shrink-0 gap-1">
                      <button
                        type="button"
                        className="h-11 px-2 text-sm text-copper"
                        onClick={() => {
                          setAclKey(`${acl.name}|${entry.seq}`);
                          setAction(entry.action);
                          setProto(entry.proto);
                          setSrc(entry.src);
                          setDst(entry.dst);
                          setComment(entry.comment);
                          setRouteKey("");
                          setError("");
                        }}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="h-11 px-2 text-sm text-copper"
                        onClick={() => setError(onWithdrawAcl({ name: acl.name, seq: entry.seq }))}
                      >
                        Withdraw
                      </button>
                    </span>
                  </li>
                )),
              )}
            {running.acls.length === 0 ? <li className="py-2 text-sm text-muted">No access lists collected.</li> : null}
            {running.acls.length > 0 &&
            running.acls.filter((acl) => aclFilter === "all" || acl.name === aclFilter).every((acl) => acl.entries.length === 0) ? (
              <li className="py-2 text-sm text-muted">No lines in this access list.</li>
            ) : null}
          </ul>
        </div>
      </div>
      <div className="mt-4 grid gap-4 border-t border-line pt-4 lg:grid-cols-2">
        <form
          className="grid gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (routeKey) {
              const [protocol, prefixOld, ...hop] = routeKey.split("|");
              const message = onUpdateRoute({
                prefix: prefixOld,
                nextHop: hop.join("|"),
                protocol,
                prefixNext: prefix,
                nextHopNext: nextHop,
              });
              setError(message);
              if (!message) clearEdits();
              return;
            }
            setError(onRoute(prefix, nextHop));
          }}
        >
          <h3 className="text-sm font-medium">{routeKey ? "Update route" : "Stage a static route"}</h3>
          {routeKey ? <p className="text-xs text-faint">Editing {routeKey.replaceAll("|", " ")}. Cancel leaves the running table alone.</p> : null}
          <FieldLabel label="Prefix" hint="IPv4 destination prefix in CIDR form, for example 10.10.50.0/24.">
            <input className={fieldClass} value={prefix} onChange={(event) => setPrefix(event.target.value)} placeholder="10.10.50.0/24" aria-label="Prefix" />
          </FieldLabel>
          <FieldLabel label="Next hop" hint="IPv4 gateway, or the words direct or dhcp when the route is connected or learned from DHCP.">
            <input className={fieldClass} value={nextHop} onChange={(event) => setNextHop(event.target.value)} placeholder="10.10.0.1" aria-label="Next hop" />
          </FieldLabel>
          <div className="flex gap-2">
            <button type="submit" className={btnGhost}>
              {routeKey ? "Update route" : "Stage route"}
            </button>
            {routeKey ? (
              <button type="button" className={btnGhost} onClick={clearEdits}>
                Cancel
              </button>
            ) : null}
          </div>
        </form>
        <form
          className="grid gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (aclKey) {
              const split = aclKey.indexOf("|");
              const message = onUpdateAcl({
                name: aclKey.slice(0, split),
                seq: Number(aclKey.slice(split + 1)),
                action,
                proto,
                src,
                dst,
                comment,
              });
              setError(message);
              if (!message) clearEdits();
              return;
            }
            const message = onAcl({ action, proto, src, dst, comment });
            setError(message);
            if (!message) setComment("");
          }}
        >
          <h3 className="text-sm font-medium">{aclKey ? "Update ACL line" : "Stage an ACL line"}</h3>
          {aclKey ? <p className="text-xs text-faint">Editing {aclKey.replace("|", " ")}. Cancel leaves the running list alone.</p> : null}
          <div className="grid grid-cols-2 gap-2">
            <FieldLabel label="Action" hint="Permit forwards the match. Deny drops it. Sequence order is unchanged.">
              <select className={fieldClass} value={action} onChange={(event) => setAction(event.target.value as "permit" | "deny")} aria-label="Action">
                <option value="deny">deny</option>
                <option value="permit">permit</option>
              </select>
            </FieldLabel>
            <FieldLabel label="Protocol" hint="Match ip for any protocol, or only tcp, udp, or icmp.">
              <select className={fieldClass} value={proto} onChange={(event) => setProto(event.target.value)} aria-label="Protocol">
                <option value="ip">ip</option>
                <option value="tcp">tcp</option>
                <option value="udp">udp</option>
                <option value="icmp">icmp</option>
              </select>
            </FieldLabel>
          </div>
          <FieldLabel label="Source" hint="any, a host address, or a CIDR. This is where the packet comes from.">
            <input className={fieldClass} value={src} onChange={(event) => setSrc(event.target.value)} placeholder="source" aria-label="Source" />
          </FieldLabel>
          <FieldLabel label="Destination" hint="any, a host address, or a CIDR. This is where the packet is going.">
            <input className={fieldClass} value={dst} onChange={(event) => setDst(event.target.value)} placeholder="destination" aria-label="Destination" />
          </FieldLabel>
          <FieldLabel label="Comment" hint="Operator note stored with the line. It does not change the match.">
            <input className={fieldClass} value={comment} onChange={(event) => setComment(event.target.value)} placeholder="comment" aria-label="Comment" />
          </FieldLabel>
          <div className="flex gap-2">
            <button type="submit" className={btnGhost}>
              {aclKey ? "Update ACL" : "Stage ACL"}
            </button>
            {aclKey ? (
              <button type="button" className={btnGhost} onClick={clearEdits}>
                Cancel
              </button>
            ) : null}
          </div>
        </form>
      </div>
      {error ? <p className="mt-3 text-sm text-crit">{error}</p> : null}
      {history.length ? (
        <ul className="mt-4 border-t border-line pt-3">
          {history.map((item) => (
            <li key={item.id} className="py-1 text-xs text-faint">
              {item.status} · {item.summary} · {item.ago}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
