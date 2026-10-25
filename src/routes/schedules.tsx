import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { FieldLabel, PageHeader, StatusPill, btnGhost, btnSolid, fieldClass } from "@/components/omni/bits";
import type { Schedule } from "@/lib/omni/ops";
import { useOmni } from "@/lib/omni/store";

export const Route = createFileRoute("/schedules")({
  head: () => ({ meta: [{ title: "Schedules · OmniCore" }] }),
  component: SchedulesPage,
});

function SchedulesPage() {
  const schedules = useOmni((s) => s.schedules);
  const createSchedule = useOmni((s) => s.createSchedule);
  const toggleSchedule = useOmni((s) => s.toggleSchedule);
  const deleteSchedule = useOmni((s) => s.deleteSchedule);
  const fireSchedule = useOmni((s) => s.fireSchedule);
  const [open, setOpen] = useState(false);
  const [armed, setArmed] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", kind: "interval" as Schedule["kind"], expression: "300s", eventType: "schedule.custom" });

  return (
    <div>
      <PageHeader
        eyebrow="Triggers"
        title="Triggers"
        lede="Define a cron, interval, or one-shot trigger. Fire now emits the event without waiting for the clock, so you can see it on the event stream."
        actions={
          <button type="button" className={btnSolid} onClick={() => setOpen((value) => !value)}>
            {open ? "Close" : "New trigger"}
          </button>
        }
      />
      {open ? (
        <form
          className="mb-4 grid gap-3 rounded-lg bg-panel p-4 shadow-ring sm:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (!form.name.trim()) return;
            createSchedule(form);
            setOpen(false);
          }}
        >
          <FieldLabel label="Name" hint="What this trigger is called in the list and in the event it emits.">
            <input className={fieldClass} placeholder="Name" aria-label="Name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
          </FieldLabel>
          <FieldLabel label="Kind" hint="Interval repeats after a delay. Cron uses a five-field expression. Once fires a single time.">
            <select className={fieldClass} aria-label="Kind" value={form.kind} onChange={(event) => setForm({ ...form, kind: event.target.value as Schedule["kind"] })}>
              <option value="interval">Interval</option>
              <option value="cron">Cron</option>
              <option value="once">Once</option>
            </select>
          </FieldLabel>
          <FieldLabel label="Expression" hint="Interval examples: 300s, 15m. Cron example: */5 * * * *. Once can be a timestamp note.">
            <input className={fieldClass} placeholder="Expression" aria-label="Expression" value={form.expression} onChange={(event) => setForm({ ...form, expression: event.target.value })} />
          </FieldLabel>
          <FieldLabel label="Event type" hint="Domain event written when the trigger fires. Rules can match it.">
            <input className={fieldClass} placeholder="Event type" aria-label="Event type" value={form.eventType} onChange={(event) => setForm({ ...form, eventType: event.target.value })} />
          </FieldLabel>
          <div className="flex gap-2">
            <button type="submit" className={btnSolid}>
              Create
            </button>
            <button type="button" className={btnGhost} onClick={() => setOpen(false)}>
              Cancel
            </button>
          </div>
        </form>
      ) : null}
      <div className="grid gap-3">
        {schedules.map((schedule) => (
          <article key={schedule.id} className="rounded-lg bg-panel p-4 shadow-ring">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-medium text-fg">{schedule.name}</h2>
                <p className="mt-1 font-mono text-xs text-faint">
                  {schedule.kind} · {schedule.expression} · {schedule.eventType}
                </p>
                <p className="mt-1 text-xs text-muted">Last fire {schedule.last}</p>
              </div>
              <button type="button" onClick={() => toggleSchedule(schedule.id)}>
                <StatusPill value={schedule.enabled ? "online" : "offline"} />
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className={btnSolid} onClick={() => fireSchedule(schedule.id)}>
                Fire now
              </button>
              <button
                type="button"
                className={btnGhost}
                onClick={() => {
                  if (armed === schedule.id) deleteSchedule(schedule.id);
                  else setArmed(schedule.id);
                }}
              >
                {armed === schedule.id ? "Confirm delete" : "Delete"}
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
