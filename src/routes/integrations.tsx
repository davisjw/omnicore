import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { PageHeader, StatusPill, btnGhost, btnSolid, fieldClass } from "@/components/omni/bits";
import { PLAYBOOKS, SNMP_PROFILES, netconfConfig, oidCatalog, profileBySysObject, profileScalars, resolveProfile, snmpRows } from "@/lib/omni/ops";
import { useFleet } from "@/lib/omni/model";
import { useOmni } from "@/lib/omni/store";

const PACK_SAMPLE = `# OID name profile scalar|walk
1.3.6.1.2.1.25.1.1.0 hrSystemUptime linux scalar
1.3.6.1.4.1.2021.10.1.3.1 laLoad.1 linux scalar
1.3.6.1.4.1.9.9.23.1.2.1.1.6 cdpCacheAddress cisco walk`;

export const Route = createFileRoute("/integrations")({
  head: () => ({ meta: [{ title: "Integrations · OmniCore" }] }),
  component: IntegrationsPage,
});

function IntegrationsPage() {
  const fleet = useFleet();
  const dispatchJob = useOmni((s) => s.dispatchJob);
  const oidPack = useOmni((s) => s.oidPack ?? []);
  const importOidPack = useOmni((s) => s.importOidPack);
  const collectFacts = useOmni((s) => s.collectFacts);
  const syncNetbox = useOmni((s) => s.syncNetbox);
  const netbox = useOmni((s) => s.netbox ?? { seenDevices: [], ifaceSig: {}, last: null });
  const clusters = useOmni((s) => s.clusters);
  const [deviceId, setDeviceId] = useState("ash-rtr");
  const [playbook, setPlaybook] = useState(PLAYBOOKS[0]);
  const [oid, setOid] = useState("1.3.6.1.2.1.1.5.0");
  const [profile, setProfile] = useState("juniper");
  const [query, setQuery] = useState("");
  const [pack, setPack] = useState(PACK_SAMPLE);
  const [packError, setPackError] = useState("");
  const [result, setResult] = useState("Pick a device, then run a playbook, an SNMP walk, NETCONF, or a NetBox sync.");
  const extraProfiles = [...new Set(oidPack.map((row) => row.profile).filter((name) => !SNMP_PROFILES.some((item) => item.name === name)))];
  const device = fleet.allDevices.find((item) => item.id === deviceId);
  const catalog = useMemo(() => oidCatalog(oidPack), [oidPack]);
  const rows = catalog.filter((item) => {
    if (profile !== "all" && item.profile !== profile) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return item.oid.includes(q) || item.name.toLowerCase().includes(q) || item.profile.includes(q);
  });

  return (
    <div>
      <PageHeader
        eyebrow="Integrations"
        title="Ansible, SNMP, Salt, NetBox, Proxmox"
        lede="Vendor profiles cover Cisco, Arista, Aruba, and Juniper plus MIB-2. Walk SNMP, run a playbook, or ping with Salt to troubleshoot a node. NetBox sync diffs local inventory. Proxmox sync is read-only."
      />
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatusCard title="SNMP" detail={`${catalog.length} objects · net-snmp`} ok />
        <StatusCard title="Ansible" detail={`${PLAYBOOKS.length} playbooks`} ok />
        <StatusCard title="Salt" detail="enabled · master not required" ok={false} />
        <StatusCard title="Proxmox" detail={`${(clusters ?? []).length} cluster${(clusters ?? []).length === 1 ? "" : "s"} · read-only`} ok={(clusters ?? []).some((item) => item.connected)} />
      </div>
      <ProxmoxPanel devices={fleet.allDevices} />
      <section className="rounded-lg bg-panel p-4 shadow-ring">
        <label className="grid max-w-md gap-2 text-xs text-muted">
          Target node
          <select className={fieldClass} value={deviceId} onChange={(event) => setDeviceId(event.target.value)}>
            {fleet.allDevices.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        {device ? (
          <p className="mt-2 text-xs text-faint">
            Vendor match {resolveProfile(device.vendor, device.model)}. sysObjectID {SNMP_PROFILES.find((item) => item.name === resolveProfile(device.vendor, device.model))?.sysObjectPrefix}.1
            {profileBySysObject(SNMP_PROFILES.find((item) => item.name === resolveProfile(device.vendor, device.model))?.sysObjectPrefix + ".1" || "")
              ? ` selects ${resolveProfile(device.vendor, device.model)}.`
              : "."}
          </p>
        ) : null}
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <div>
            <h2 className="text-sm font-medium">Ansible</h2>
            <div className="mt-2 flex flex-wrap gap-2">
              <select className={`${fieldClass} w-full sm:w-48`} value={playbook} onChange={(event) => setPlaybook(event.target.value)}>
                {PLAYBOOKS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
              <button type="button" className={btnSolid} onClick={() => setResult(`${playbook} ok on ${device?.name}\nchanged=0  failed=0`)}>
                Run playbook
              </button>
              <button
                type="button"
                className={btnGhost}
                onClick={() => {
                  const id = dispatchJob({ deviceId, command: `ansible:${playbook}`, transport: "ansible" });
                  setResult(`Queued job ${id}`);
                }}
              >
                Queue as job
              </button>
            </div>
            <h2 className="mt-4 text-sm font-medium">Salt</h2>
            <button
              type="button"
              className={`${btnGhost} mt-2`}
              onClick={() => setResult(device ? `salt '${device.name}' test.ping\n${device.name}: ${device.status === "down" ? "False" : "True"}` : "Pick a node")}
            >
              test.ping
            </button>
          </div>
          <div>
            <h2 className="text-sm font-medium">SNMP</h2>
            <div className="mt-2 flex flex-wrap gap-2">
              <input className={`${fieldClass} w-full font-mono sm:w-56`} value={oid} onChange={(event) => setOid(event.target.value)} aria-label="OID" />
              <button type="button" className={btnSolid} onClick={() => setResult(device ? snmpRows(device.name, oid) : "Pick a node")}>
                Walk
              </button>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              <select className={`${fieldClass} w-full sm:w-48`} value={profile} onChange={(event) => setProfile(event.target.value)}>
                <option value="all">all profiles</option>
                {SNMP_PROFILES.map((item) => (
                  <option key={item.name} value={item.name}>
                    {item.name}
                  </option>
                ))}
                {extraProfiles.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className={btnGhost}
                onClick={() => {
                  if (!device) {
                    setResult("Pick a node");
                    return;
                  }
                  const name = profile === "all" ? resolveProfile(device.vendor, device.model) : profile;
                  const found = SNMP_PROFILES.find((item) => item.name === name);
                  setResult(found ? `${found.description}\n${profileScalars(name, device, oidPack)}` : profileScalars("generic", device, oidPack));
                }}
              >
                Profile get
              </button>
              <button
                type="button"
                className={btnGhost}
                onClick={() => {
                  const error = collectFacts(deviceId, "snmp");
                  setResult(error || `Facts stored for ${device?.name ?? deviceId} via SNMP.`);
                }}
              >
                Save as facts
              </button>
            </div>
            <h2 className="mt-4 text-sm font-medium">NETCONF</h2>
            <button
              type="button"
              className={`${btnGhost} mt-2`}
              onClick={() => setResult(device ? netconfConfig(device.name, device.mgmtIp) : "Pick a node")}
            >
              Get config
            </button>
          </div>
        </div>
        <div className="mt-4 border-t border-line pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-medium">NetBox</h2>
              <p className="mt-1 text-xs text-muted">Optional adapter. First sync creates sites and devices. Later syncs only write interface changes from local facts.</p>
            </div>
            <button type="button" className={btnGhost} onClick={() => syncNetbox()}>
              Sync inventory
            </button>
          </div>
          {netbox.last ? (
            <div className="mt-3">
              <p className="text-xs text-faint">
                {netbox.last.ago} · created {netbox.last.created} · updated {netbox.last.updated} · unchanged {netbox.last.unchanged}
              </p>
              <ul className="mt-2 max-h-40 overflow-auto">
                {netbox.last.lines.map((line) => (
                  <li key={line} className="border-b border-line py-2 font-mono text-xs text-muted last:border-b-0">
                    {line}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="mt-3 text-sm text-muted">Nothing has been pushed from this browser.</p>
          )}
        </div>
        <pre className="mt-4 overflow-x-auto whitespace-pre-wrap rounded-md bg-canvas p-3 font-mono text-xs text-fg">{result}</pre>
      </section>
      <section className="mt-4 rounded-lg bg-panel p-4 shadow-ring">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-sm font-medium">OID catalog</h2>
            <p className="mt-1 text-xs text-muted">{profile === "all" ? "Every shipped profile, plus imported packs." : SNMP_PROFILES.find((item) => item.name === profile)?.description ?? "Imported pack"}</p>
          </div>
          <p className="text-xs text-faint">
            {rows.length} of {catalog.length}
          </p>
        </div>
        <input className={`${fieldClass} mt-3`} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Filter OID or name" />
        <ul className="mt-3">
          {rows.map((item) => (
            <li key={`${item.profile}:${item.oid}:${item.kind}`} className="border-b border-line last:border-b-0">
              <button
                type="button"
                className="grid w-full gap-1 py-3 text-left text-sm sm:grid-cols-[minmax(0,1.4fr)_minmax(0,0.8fr)_6rem_5rem] sm:items-center"
                onClick={() => setOid(item.oid)}
              >
                <span className="font-mono text-xs text-fg">{item.oid}</span>
                <span>{item.name}</span>
                <span className="text-xs text-faint">{item.profile}</span>
                <span className="text-xs text-muted">{item.kind}</span>
              </button>
            </li>
          ))}
          {rows.length === 0 ? <li className="py-6 text-sm text-muted">No objects match.</li> : null}
        </ul>
      </section>
      <section className="mt-4 rounded-lg bg-panel p-4 shadow-ring">
        <h2 className="text-sm font-medium">Git OID pack</h2>
        <p className="mt-1 text-xs text-muted">One object per line: OID, name, profile, scalar or walk. Lines starting with # are comments. Import merges into the catalog for this browser.</p>
        <textarea className="mt-3 min-h-36 w-full rounded-md border border-line bg-canvas px-3 py-2 font-mono text-xs text-fg" value={pack} onChange={(event) => setPack(event.target.value)} />
        {packError ? <p className="mt-2 text-sm text-crit">{packError}</p> : null}
        <button
          type="button"
          className={`${btnSolid} mt-3`}
          onClick={() => {
            try {
              const count = importOidPack(pack);
              setPackError("");
              setProfile("linux");
              setResult(`Imported ${count} objects into the OID catalog.`);
            } catch (err) {
              setPackError(err instanceof Error ? err.message : "Could not import the pack.");
            }
          }}
        >
          Import pack
        </button>
      </section>
    </div>
  );
}

function ProxmoxPanel({ devices }: { devices: { id: string; name: string; mgmtIp: string }[] }) {
  const clusters = useOmni((s) => s.clusters);
  const saveClusterToken = useOmni((s) => s.saveClusterToken);
  const syncProxmox = useOmni((s) => s.syncProxmox);
  const [secret, setSecret] = useState("");
  const [message, setMessage] = useState("");
  const list = clusters ?? [];
  return (
    <section className="mb-4 rounded-lg bg-panel p-4 shadow-ring">
      <h2 className="text-sm font-medium">Proxmox</h2>
      <p className="mt-1 text-xs text-muted">Read-only. The API token is accepted once and only a preview is kept. Guests that are not already in inventory are listed, not enrolled. Start, stop, and delete are not part of this sync.</p>
      {list.length === 0 ? <p className="mt-3 text-sm text-muted">No cluster configured.</p> : null}
      {list.map((cluster) => (
        <div key={cluster.id} className="mt-4 border-t border-line pt-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-sm text-fg">
              {cluster.name} <span className="font-mono text-xs text-faint">{cluster.endpoint}</span>
            </p>
            <p className="text-xs text-faint">
              {cluster.connected ? `token ${cluster.tokenPreview}` : "no token"} · synced {cluster.lastSync || "never"}
            </p>
          </div>
          <form
            className="mt-3 flex flex-col gap-2 sm:flex-row"
            onSubmit={(event) => {
              event.preventDefault();
              const error = saveClusterToken(cluster.id, secret);
              setMessage(error || "Token stored. The secret is not kept.");
              if (!error) setSecret("");
            }}
          >
            <input
              className={fieldClass}
              type="password"
              value={secret}
              onChange={(event) => setSecret(event.target.value)}
              placeholder="API token"
              autoComplete="new-password"
              aria-label="Proxmox API token"
            />
            <button type="submit" className={btnGhost}>
              Save token
            </button>
            <button
              type="button"
              className={btnSolid}
              onClick={() => setMessage(syncProxmox(cluster.id) || `Synced ${cluster.guests.length} guests from ${cluster.name}.`)}
            >
              Sync guests
            </button>
          </form>
          <ul className="mt-3">
            {cluster.guests.map((guest) => {
              const known = devices.find((item) => item.id === guest.name || item.name === guest.name || (guest.ip !== "" && item.mgmtIp === guest.ip));
              return (
                <li key={guest.vmid} className="grid gap-1 border-t border-line py-3 text-sm sm:grid-cols-[4.5rem_minmax(0,1fr)_6rem_9rem] sm:items-center">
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
                      {guest.node} · {guest.kind} · {guest.vcpu} vCPU · {guest.memMb} MB{guest.ip ? ` · ${guest.ip}` : ""}
                    </span>
                  </span>
                  <StatusPill value={guest.status === "running" ? "running" : "stopped"} />
                  <span className="text-xs text-muted">{known ? "in inventory" : "not enrolled"}</span>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      {message ? <p className={`mt-3 text-sm ${message.startsWith("Synced") || message.startsWith("Token") ? "text-ok" : "text-crit"}`}>{message}</p> : null}
    </section>
  );
}

function StatusCard({ title, detail, ok }: { title: string; detail: string; ok: boolean }) {
  return (
    <section className="rounded-lg bg-panel p-4 shadow-ring">
      <p className="text-xs tracking-wide text-faint uppercase">{title}</p>
      <p className={`mt-2 text-sm ${ok ? "text-ok" : "text-warn"}`}>{ok ? "Available" : "Standby"}</p>
      <p className="mt-1 text-xs text-muted">{detail}</p>
    </section>
  );
}