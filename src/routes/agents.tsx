import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader, StatusPill, btnGhost } from "@/components/omni/bits";
import { useFleet } from "@/lib/omni/model";
import { useOmni } from "@/lib/omni/store";

export const Route = createFileRoute("/agents")({
  head: () => ({ meta: [{ title: "Agents · OmniCore" }] }),
  component: AgentsPage,
});

function AgentsPage() {
  const agents = useOmni((s) => s.agents);
  const probeAgent = useOmni((s) => s.probeAgent);
  const fleet = useFleet();
  const names = new Map(fleet.allDevices.map((device) => [device.id, device.name]));
  const visible = new Set(fleet.devices.map((device) => device.id));
  const rows = agents.filter((agent) => visible.has(agent.deviceId));
  const online = rows.filter((agent) => agent.status === "online").length;
  const [note, setNote] = useState("");
  const [which, setWhich] = useState("");

  return (
    <div>
      <PageHeader
        eyebrow="Agents"
        title="Outbound agents"
        lede={`${online} online of ${rows.length} in scope. Check heartbeat when a node looks stale. A miss writes agent.offline. Issue a token from the node.`}
      />
      <div className="overflow-hidden rounded-lg bg-panel shadow-ring">
        {rows.length === 0 ? <p className="px-4 py-8 text-sm text-muted">No agents in this scope.</p> : null}
        {rows.map((agent) => (
          <article key={agent.id} className="grid gap-2 border-b border-line px-4 py-3 last:border-b-0 md:grid-cols-[7rem_6rem_6rem_minmax(0,1fr)_auto] md:items-center">
            <span className="text-sm capitalize text-fg">{agent.language}</span>
            <span className="font-mono text-xs text-muted">{agent.version}</span>
            <StatusPill value={agent.status} />
            <span className="min-w-0">
              <Link to="/node/$id" params={{ id: agent.deviceId }} className="font-mono text-sm text-copper">
                {names.get(agent.deviceId) ?? agent.deviceId}
              </Link>
              <span className="mt-1 block text-xs text-faint">
                {agent.heartbeat} · buf {agent.buffer}
              </span>
              {which === agent.id && note ? <p className="mt-1 text-xs text-muted">{note}</p> : null}
            </span>
            <button
              type="button"
              className={btnGhost}
              onClick={() => {
                setWhich(agent.id);
                setNote(probeAgent(agent.id));
              }}
            >
              Check heartbeat
            </button>
          </article>
        ))}
      </div>
    </div>
  );
}
