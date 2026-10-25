import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader, StatusPill, btnSolid, fieldClass } from "@/components/omni/bits";
import { useFleet } from "@/lib/omni/model";
import { useOmni } from "@/lib/omni/store";

export const Route = createFileRoute("/workflows/")({
  head: () => ({ meta: [{ title: "Workflows · OmniCore" }] }),
  component: WorkflowsPage,
});

function WorkflowsPage() {
  const workflows = useOmni((s) => s.workflows);
  const runs = useOmni((s) => s.runs);
  const createWorkflow = useOmni((s) => s.createWorkflow);
  const navigate = useNavigate();
  const fleet = useFleet();
  const names = new Map(fleet.allDevices.map((device) => [device.id, device.name]));
  const [name, setName] = useState("");

  return (
    <div>
      <PageHeader
        eyebrow="Workflows"
        title="Graphs"
        lede="Steps can notify, emit events, apply a template, walk SNMP, start another workflow, or queue a job. Strings render with {{ device.name }}, {{ device.ip }}, and {{ vars.* }}."
      />
      <form
        className="mb-4 flex flex-wrap gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (!name.trim()) return;
          const id = createWorkflow(name);
          setName("");
          void navigate({ to: "/workflows/$id", params: { id } });
        }}
      >
        <input className={`${fieldClass} max-w-xs`} placeholder="Name" value={name} onChange={(event) => setName(event.target.value)} />
        <button type="submit" className={btnSolid}>
          Create sample
        </button>
      </form>
      <div className="grid gap-3 lg:grid-cols-2">
        <section className="rounded-lg bg-panel p-4 shadow-ring">
          <h2 className="text-sm font-medium">Definitions</h2>
          <ul className="mt-2">
            {workflows.map((workflow) => (
              <li key={workflow.id} className="border-b border-line py-3 last:border-b-0">
                <Link to="/workflows/$id" params={{ id: workflow.id }} className="text-sm font-medium text-fg">
                  {workflow.name}
                </Link>
                <p className="mt-1 text-xs text-faint">
                  {workflow.steps.length} steps · {workflow.enabled ? "enabled" : "disabled"}
                </p>
                <p className="mt-1 text-sm text-muted">{workflow.description}</p>
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-lg bg-panel p-4 shadow-ring">
          <h2 className="text-sm font-medium">Runs</h2>
          <ul className="mt-2">
            {runs.map((run) => (
              <li key={run.id} className="flex items-start justify-between gap-3 border-b border-line py-3 last:border-b-0">
                <span>
                  <span className="block text-sm text-fg">{workflows.find((item) => item.id === run.workflowId)?.name ?? run.workflowId}</span>
                  <span className="text-xs text-faint">
                    {names.get(run.deviceId) ?? run.deviceId} · {run.ago}
                  </span>
                </span>
                <StatusPill value={run.status} />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
