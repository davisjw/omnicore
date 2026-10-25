import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { FieldLabel, PageHeader, StatusPill, btnGhost, btnSolid, fieldClass } from "@/components/omni/bits";
import { useOmni } from "@/lib/omni/store";

export const Route = createFileRoute("/rules")({
  head: () => ({ meta: [{ title: "Rules · OmniCore" }] }),
  component: RulesPage,
});

function RulesPage() {
  const rules = useOmni((s) => s.rules);
  const createRule = useOmni((s) => s.createRule);
  const toggleRule = useOmni((s) => s.toggleRule);
  const deleteRule = useOmni((s) => s.deleteRule);
  const testRule = useOmni((s) => s.testRule);
  const [open, setOpen] = useState(false);
  const [armed, setArmed] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [which, setWhich] = useState("");
  const [form, setForm] = useState({ name: "", eventType: "job.*", action: "notify: audit log" });

  return (
    <div>
      <PageHeader
        eyebrow="Rules"
        title="Event actions"
        lede="Define an action for a job, drift, or schedule event. Test match counts stored events without waiting for the next one. A trailing .* is a wildcard."
        actions={
          <button type="button" className={btnSolid} onClick={() => setOpen((value) => !value)}>
            {open ? "Close" : "New action"}
          </button>
        }
      />
      {open ? (
        <form
          className="mb-4 grid gap-3 rounded-lg bg-panel p-4 shadow-ring sm:grid-cols-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (!form.name.trim() || !form.eventType.trim()) return;
            createRule(form);
            setForm({ name: "", eventType: "job.*", action: "notify: audit log" });
            setOpen(false);
          }}
        >
          <FieldLabel label="Name" hint="What operators see when this action fires.">
            <input className={fieldClass} placeholder="Name" aria-label="Name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
          </FieldLabel>
          <FieldLabel label="Event type" hint="Exact type such as job.failed, or a prefix wildcard such as job.*.">
            <input className={fieldClass} placeholder="Event type" aria-label="Event type" value={form.eventType} onChange={(event) => setForm({ ...form, eventType: event.target.value })} />
          </FieldLabel>
          <FieldLabel label="Action" hint="What the rule records, for example notify: audit log. This demo does not call an outside system.">
            <input className={fieldClass} placeholder="Action" aria-label="Action" value={form.action} onChange={(event) => setForm({ ...form, action: event.target.value })} />
          </FieldLabel>
          <div className="flex gap-2 sm:col-span-3">
            <button type="submit" className={btnSolid}>
              Create
            </button>
            <button type="button" className={btnGhost} onClick={() => setOpen(false)}>
              Cancel
            </button>
          </div>
        </form>
      ) : null}
      <div className="overflow-hidden rounded-lg bg-panel shadow-ring">
        {rules.map((rule) => (
          <article key={rule.id} className="grid gap-2 border-b border-line px-4 py-3 last:border-b-0 md:grid-cols-[minmax(0,1.2fr)_9rem_minmax(0,1fr)_auto] md:items-center">
            <span>
              <span className="block text-sm font-medium text-fg">{rule.name}</span>
              <span className="text-xs text-faint">{rule.description || `priority ${rule.priority}`}</span>
              {which === rule.id && note ? <span className="mt-1 block text-xs text-muted">{note}</span> : null}
            </span>
            <span className="font-mono text-xs text-muted">{rule.eventType}</span>
            <span className="text-sm text-muted">{rule.action}</span>
            <span className="flex flex-wrap gap-2">
              <button
                type="button"
                className={btnGhost}
                onClick={() => {
                  setWhich(rule.id);
                  setNote(testRule(rule.id));
                }}
              >
                Test match
              </button>
              <button type="button" onClick={() => toggleRule(rule.id)}>
                <StatusPill value={rule.enabled ? "online" : "offline"} />
              </button>
              <button
                type="button"
                className={btnGhost}
                onClick={() => {
                  if (armed === rule.id) deleteRule(rule.id);
                  else setArmed(rule.id);
                }}
              >
                {armed === rule.id ? "Confirm" : "Delete"}
              </button>
            </span>
          </article>
        ))}
      </div>
    </div>
  );
}
