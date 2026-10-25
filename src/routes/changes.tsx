import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { DiffTable, PageHeader, btnSolid, fieldClass } from "@/components/omni/bits";
import { isNetworkRole } from "@/lib/omni/ops";
import type { ConfigProposal } from "@/lib/omni/ops";
import { useFleet } from "@/lib/omni/model";
import { useOmni } from "@/lib/omni/store";

export const Route = createFileRoute("/changes")({
  head: () => ({ meta: [{ title: "Changes · OmniCore" }] }),
  component: ChangesPage,
});

function ChangesPage() {
  const fleet = useFleet();
  const proposals = useOmni((s) => s.proposals);
  const stageRoute = useOmni((s) => s.stageRoute);
  const stageAcl = useOmni((s) => s.stageAcl);
  const commitProposal = useOmni((s) => s.commitProposal);
  const discardProposal = useOmni((s) => s.discardProposal);
  const nodes = useMemo(() => fleet.allDevices.filter((device) => isNetworkRole(device.role)), [fleet.allDevices]);
  const queue = proposals ?? [];
  const staged = queue.filter((item) => item.status === "staged").sort((a, b) => (a.seq ?? 0) - (b.seq ?? 0));
  const history = queue.filter((item) => item.status !== "staged");

  return (
    <div>
      <PageHeader
        eyebrow="Change"
        title="Stage and commit"
        lede="A node can hold more than one staged change. Each keeps its own diff. When several stack on one node, commit the oldest first. Nothing is pushed before you commit."
      />
      <StageForm nodes={nodes} onRoute={stageRoute} onAcl={stageAcl} />
      <section className="mt-4">
        <h2 className="text-sm font-medium text-fg">Waiting · {staged.length}</h2>
        {staged.length === 0 ? <p className="mt-2 text-sm text-muted">Nothing is staged.</p> : null}
        <ul className="mt-2 flex flex-col gap-3">
          {staged.map((item) => (
            <ChangeCard key={item.id} item={item} onCommit={commitProposal} onDiscard={discardProposal} />
          ))}
        </ul>
      </section>
      {history.length ? (
        <section className="mt-6">
          <h2 className="text-sm font-medium text-fg">History</h2>
          <ul className="mt-2 overflow-hidden rounded-lg bg-panel shadow-ring">
            {history.map((item) => (
              <li key={item.id} className="grid gap-1 border-b border-line px-4 py-3 last:border-b-0 sm:grid-cols-[6rem_8rem_minmax(0,1fr)] sm:items-center">
                <span className="text-xs text-faint">{item.status}</span>
                <Link to="/node/$id" params={{ id: item.deviceId }} className="font-mono text-xs text-copper">
                  {item.deviceId}
                </Link>
                <span className="truncate font-mono text-xs text-muted">
                  {item.summary} · {item.ago}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function StageForm({
  nodes,
  onRoute,
  onAcl,
}: {
  nodes: { id: string; name: string; role: string }[];
  onRoute: (deviceId: string, input: { prefix: string; nextHop: string }) => string;
  onAcl: (deviceId: string, input: { action: "permit" | "deny"; proto: string; src: string; dst: string; comment: string }) => string;
}) {
  const [deviceId, setDeviceId] = useState(nodes[0]?.id ?? "ridge-fw");
  const [kind, setKind] = useState<"route" | "acl">("route");
  const [prefix, setPrefix] = useState("");
  const [nextHop, setNextHop] = useState("");
  const [action, setAction] = useState<"permit" | "deny">("deny");
  const [proto, setProto] = useState("tcp");
  const [src, setSrc] = useState("any");
  const [dst, setDst] = useState("any");
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");

  return (
    <form
      className="rounded-lg bg-panel p-4 shadow-ring"
      onSubmit={(event) => {
        event.preventDefault();
        const message = kind === "route" ? onRoute(deviceId, { prefix, nextHop }) : onAcl(deviceId, { action, proto, src, dst, comment });
        setError(message);
        if (!message && kind === "route") {
          setPrefix("");
          setNextHop("");
        }
        if (!message && kind === "acl") setComment("");
      }}
    >
      <h2 className="text-sm font-medium text-fg">Stage a change</h2>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <label className="grid gap-1 text-xs text-muted">
          Node
          <select className={fieldClass} value={deviceId} onChange={(event) => setDeviceId(event.target.value)} aria-label="Node">
            {nodes.map((node) => (
              <option key={node.id} value={node.id}>
                {node.name} · {node.role}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-xs text-muted">
          Kind
          <select className={fieldClass} value={kind} onChange={(event) => setKind(event.target.value as "route" | "acl")} aria-label="Kind">
            <option value="route">static route</option>
            <option value="acl">access list</option>
          </select>
        </label>
      </div>
      {kind === "route" ? (
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <input className={fieldClass} value={prefix} onChange={(event) => setPrefix(event.target.value)} placeholder="10.10.50.0/24" aria-label="Prefix" />
          <input className={fieldClass} value={nextHop} onChange={(event) => setNextHop(event.target.value)} placeholder="10.10.0.1" aria-label="Next hop" />
        </div>
      ) : (
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <select className={fieldClass} value={action} onChange={(event) => setAction(event.target.value as "permit" | "deny")} aria-label="Action">
            <option value="deny">deny</option>
            <option value="permit">permit</option>
          </select>
          <select className={fieldClass} value={proto} onChange={(event) => setProto(event.target.value)} aria-label="Protocol">
            <option value="ip">ip</option>
            <option value="tcp">tcp</option>
            <option value="udp">udp</option>
            <option value="icmp">icmp</option>
          </select>
          <input className={fieldClass} value={src} onChange={(event) => setSrc(event.target.value)} placeholder="source" aria-label="Source" />
          <input className={fieldClass} value={dst} onChange={(event) => setDst(event.target.value)} placeholder="destination" aria-label="Destination" />
          <input className={`${fieldClass} sm:col-span-2`} value={comment} onChange={(event) => setComment(event.target.value)} placeholder="comment" aria-label="Comment" />
        </div>
      )}
      {error ? <p className="mt-3 text-sm text-crit">{error}</p> : null}
      <button type="submit" className={`${btnSolid} mt-3`}>
        Stage change
      </button>
    </form>
  );
}

function ChangeCard({
  item,
  onCommit,
  onDiscard,
}: {
  item: ConfigProposal;
  onCommit: (id: string) => string;
  onDiscard: (id: string) => void;
}) {
  const [error, setError] = useState("");
  return (
    <li className="rounded-lg bg-panel p-4 shadow-ring">
      <p className="text-sm text-fg">{item.summary}</p>
      <p className="mt-1 text-xs text-faint">
        <Link to="/node/$id" params={{ id: item.deviceId }} className="font-mono text-copper">
          {item.deviceId}
        </Link>
        {" · "}
        {item.kind} · staged {item.ago}
      </p>
      {error ? <p className="mt-3 text-sm text-crit">{error}</p> : null}
      <DiffTable
        summary="Diff"
        diff={item.diff}
        onCommit={() => setError(onCommit(item.id))}
        onDiscard={() => {
          onDiscard(item.id);
          setError("");
        }}
      />
    </li>
  );
}
