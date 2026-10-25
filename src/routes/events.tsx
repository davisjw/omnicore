import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader, fieldClass } from "@/components/omni/bits";
import { EVENT_CATALOG } from "@/lib/omni/ops";
import { useOmni } from "@/lib/omni/store";

export const Route = createFileRoute("/events")({
  head: () => ({ meta: [{ title: "Events · OmniCore" }] }),
  component: EventsPage,
});

function EventsPage() {
  const events = useOmni((s) => s.events);
  const [typeFilter, setTypeFilter] = useState("");
  const [source, setSource] = useState("");
  const rows = events.filter((event) => {
    const typeOk = !typeFilter || event.type.startsWith(typeFilter.replace(/\.\*$/, ".")) || event.type === typeFilter || (typeFilter.endsWith(".*") && event.type.startsWith(typeFilter.slice(0, -1)));
    const sourceOk = !source || event.source.includes(source.toLowerCase());
    return typeOk && sourceOk;
  });

  return (
    <div>
      <PageHeader
        eyebrow="Events"
        title="Stream"
        lede="Domain events from jobs, agents, templates, workflows, and rules. Filters accept a catalog type or a job.* prefix."
      />
      <div className="mb-4 grid gap-3 sm:grid-cols-2">
        <input className={fieldClass} list="event-types" placeholder="Type filter, job.*" value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)} />
        <datalist id="event-types">
          <option value="job.*" />
          <option value="device.*" />
          <option value="workflow.*" />
          {EVENT_CATALOG.map((item) => (
            <option key={item.type} value={item.type} />
          ))}
        </datalist>
        <input className={fieldClass} placeholder="Source" value={source} onChange={(event) => setSource(event.target.value)} />
      </div>
      <div className="overflow-hidden rounded-lg bg-panel shadow-ring">
        {rows.length === 0 ? <p className="px-4 py-8 text-sm text-muted">No events match.</p> : null}
        {rows.map((event) => (
          <article key={event.id} className="grid gap-1 border-b border-line px-4 py-3 last:border-b-0 md:grid-cols-[8rem_minmax(0,11rem)_6rem_minmax(0,1fr)] md:items-center">
            <span className="font-mono text-xs text-faint">{event.ago}</span>
            <span className="font-mono text-xs text-fg">{event.type}</span>
            <span className="text-xs text-muted">{event.source}</span>
            <span className="truncate font-mono text-xs text-muted">{event.payload}</span>
          </article>
        ))}
      </div>
    </div>
  );
}
