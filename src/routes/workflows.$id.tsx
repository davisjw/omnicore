import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { PageHeader, StatusPill, btnGhost, btnSolid, fieldClass } from "@/components/omni/bits";
import { ACTION_TYPES, type WorkflowDef, type WorkflowStep } from "@/lib/omni/ops";
import { useFleet } from "@/lib/omni/model";
import { useOmni } from "@/lib/omni/store";

const EXTRAS: Record<string, string> = {
  noop: "{}",
  notify: '{"channel":"log","message":"walk {{ device.name }} ({{ device.ip }})"}',
  emit_event: '{"event_type":"workflow.demo"}',
  create_job: '{"command":"ping -c 2 {{ device.ip }}"}',
  ansible_playbook: '{"playbook":"gather-facts.yml"}',
  template_apply: '{"template_id":"tpl-proxy"}',
  snmp_get: '{"oids":["1.3.6.1.2.1.1.5.0"]}',
  snmp_walk: '{"oid":"1.3.6.1.2.1.2.2.1.2","device_ids":["ash-hv1","ash-hv3"]}',
  start_workflow: '{"workflow_id":"wf-facts"}',
};

export const Route = createFileRoute("/workflows/$id")({
  head: () => ({ meta: [{ title: "Workflow · OmniCore" }] }),
  component: WorkflowPage,
});

function WorkflowPage() {
  const { id } = Route.useParams();
  const workflow = useOmni((s) => s.workflows.find((item) => item.id === id));
  if (!workflow) {
    return (
      <div className="py-10">
        <h1 className="text-2xl font-medium">Workflow not found</h1>
        <Link to="/workflows" className="mt-3 inline-flex text-sm text-copper">
          Back
        </Link>
      </div>
    );
  }
  return <Editor key={workflow.id} workflow={workflow} />;
}

function Editor({ workflow }: { workflow: WorkflowDef }) {
  const allRuns = useOmni((s) => s.runs);
  const runs = useMemo(() => allRuns.filter((run) => run.workflowId === workflow.id), [allRuns, workflow.id]);
  const workflows = useOmni((s) => s.workflows);
  const saveWorkflow = useOmni((s) => s.saveWorkflow);
  const deleteWorkflow = useOmni((s) => s.deleteWorkflow);
  const startWorkflow = useOmni((s) => s.startWorkflow);
  const fleet = useFleet();
  const navigate = useNavigate();
  const [steps, setSteps] = useState<WorkflowStep[]>(workflow.steps);
  const [deviceId, setDeviceId] = useState("ash-hv1");
  const [fanout, setFanout] = useState<string[]>([]);
  const [varsText, setVarsText] = useState('{"ticket":"CHG-1042"}');
  const [error, setError] = useState("");
  const [armed, setArmed] = useState(false);

  return (
    <div>
      <PageHeader
        eyebrow="Workflow"
        title={workflow.name}
        lede={workflow.description}
        actions={
          <button
            type="button"
            className={btnGhost}
            onClick={() => {
              if (!armed) {
                setArmed(true);
                return;
              }
              deleteWorkflow(workflow.id);
              void navigate({ to: "/workflows" });
            }}
          >
            {armed ? "Confirm delete" : "Delete"}
          </button>
        }
      />
      <div className="flex flex-col gap-4 lg:flex-row">
        <section className="min-w-0 flex-1 rounded-lg bg-panel p-4 shadow-ring">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-sm font-medium">Steps</h2>
            <button
              type="button"
              className={btnGhost}
              onClick={() => setSteps((current) => [...current, { id: `step-${current.length + 1}`, type: "notify", extras: EXTRAS.notify }])}
            >
              Add step
            </button>
          </div>
          <p className="mb-3 text-xs text-muted">
            Jinja binds <span className="font-mono">{"{{ device.name }}"}</span>, <span className="font-mono">{"{{ device.ip }}"}</span>, and{" "}
            <span className="font-mono">{"{{ vars.* }}"}</span>. A blank device on a step uses the run target.{" "}
            <span className="font-mono">device_ids</span> fans one step out. <span className="font-mono">start_workflow</span> records a child run.
          </p>
          <div className="grid gap-3">
            {steps.map((step, index) => (
              <div key={`${step.id}-${index}`} className="grid gap-2 rounded-md bg-canvas p-3 sm:grid-cols-2">
                <input className={fieldClass} value={step.id} aria-label="Step id" onChange={(event) => setSteps(steps.map((item, i) => (i === index ? { ...item, id: event.target.value } : item)))} />
                <select
                  className={fieldClass}
                  aria-label="Step action"
                  value={step.type}
                  onChange={(event) => {
                    const type = event.target.value;
                    setSteps(steps.map((item, i) => (i === index ? { ...item, type, extras: EXTRAS[type] ?? "{}" } : item)));
                  }}
                >
                  {ACTION_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
                <textarea
                  className="min-h-24 rounded-md border border-line bg-panel px-3 py-2 font-mono text-xs text-fg sm:col-span-2"
                  aria-label="Step extras"
                  value={step.extras}
                  onChange={(event) => setSteps(steps.map((item, i) => (i === index ? { ...item, extras: event.target.value } : item)))}
                />
              </div>
            ))}
          </div>
          <button type="button" className={`${btnGhost} mt-3`} onClick={() => saveWorkflow(workflow.id, { steps })}>
            Save steps
          </button>
        </section>
        <section className="w-full rounded-lg bg-panel p-4 shadow-ring lg:w-80 lg:shrink-0">
          <h2 className="text-sm font-medium">Start</h2>
          <label className="mt-3 grid gap-2 text-xs text-muted">
            Device
            <select className={fieldClass} value={deviceId} onChange={(event) => setDeviceId(event.target.value)}>
              {fleet.allDevices.map((device) => (
                <option key={device.id} value={device.id}>
                  {device.name}
                </option>
              ))}
            </select>
          </label>
          <label className="mt-3 grid gap-2 text-xs text-muted">
            Also run on
            <select
              multiple
              className="min-h-24 rounded-md border border-line bg-canvas px-3 py-2 text-sm text-fg"
              value={fanout}
              onChange={(event) => setFanout(Array.from(event.target.selectedOptions, (option) => option.value))}
            >
              {fleet.allDevices
                .filter((device) => device.id !== deviceId)
                .map((device) => (
                  <option key={device.id} value={device.id}>
                    {device.name}
                  </option>
                ))}
            </select>
          </label>
          <p className="mt-1 text-xs text-faint">Fan-out. Hold to pick more than one. Each node gets its own run.</p>
          <label className="mt-3 grid gap-2 text-xs text-muted">
            Vars JSON
            <textarea className="min-h-24 rounded-md border border-line bg-canvas px-3 py-2 font-mono text-xs text-fg" value={varsText} onChange={(event) => setVarsText(event.target.value)} />
          </label>
          {error ? <p className="mt-2 text-sm text-crit">{error}</p> : null}
          <button
            type="button"
            className={`${btnSolid} mt-3`}
            onClick={() => {
              try {
                saveWorkflow(workflow.id, { steps });
                startWorkflow(workflow.id, deviceId, varsText, fanout);
                setError("");
              } catch (err) {
                setError(err instanceof Error ? err.message : "Could not start");
              }
            }}
          >
            Run
          </button>
          <ul className="mt-4">
            {runs.map((run) => (
              <li key={run.id} className="border-t border-line py-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-faint">
                    {run.deviceId} · {run.ago}
                  </span>
                  <StatusPill value={run.status} />
                </div>
                <ul className="mt-2 grid gap-1">
                  {run.log.map((line, index) => (
                    <li key={`${run.id}-${index}`} className="font-mono text-xs text-muted">
                      {line}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
          {workflows.length > 1 ? <p className="mt-3 text-xs text-faint">Nested target can be any saved workflow id.</p> : null}
        </section>
      </div>
    </div>
  );
}
