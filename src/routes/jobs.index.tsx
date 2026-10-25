import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { PageHeader, StatusPill, fieldClass } from "@/components/omni/bits";
import { useFleet } from "@/lib/omni/model";
import { useOmni } from "@/lib/omni/store";
import type { JobStatus } from "@/lib/omni/ops";

export const Route = createFileRoute("/jobs/")({
  head: () => ({ meta: [{ title: "Jobs · OmniCore" }] }),
  component: JobsPage,
});

function JobsPage() {
  const jobs = useOmni((s) => s.jobs);
  const fleet = useFleet();
  const names = useMemo(() => new Map(fleet.allDevices.map((device) => [device.id, device.name])), [fleet.allDevices]);
  const visible = new Set(fleet.devices.map((device) => device.id));
  const [status, setStatus] = useState<JobStatus | "all">("all");
  const rows = jobs.filter((job) => visible.has(job.deviceId) && (status === "all" || job.status === status));

  return (
    <div>
      <PageHeader
        eyebrow="Jobs"
        title="Dispatch"
        lede="Agent first, then SSH. A down host fails closed. Output stays in this browser."
        actions={
          <select className={fieldClass} value={status} onChange={(event) => setStatus(event.target.value as JobStatus | "all")}>
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="running">Running</option>
            <option value="success">Success</option>
            <option value="failed">Failed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        }
      />
      <div className="overflow-hidden rounded-lg bg-panel shadow-ring">
        {rows.length === 0 ? <p className="px-4 py-8 text-sm text-muted">No jobs in this scope.</p> : null}
        {rows.map((job) => (
          <Link
            key={job.id}
            to="/jobs/$id"
            params={{ id: job.id }}
            className="grid gap-1 border-b border-line px-4 py-3 last:border-b-0 hover:bg-raised md:grid-cols-[minmax(0,1.4fr)_8rem_7rem_5rem] md:items-center"
          >
            <span className="min-w-0">
              <span className="block truncate font-mono text-sm text-fg">{job.command}</span>
              <span className="text-xs text-faint">
                {names.get(job.deviceId) ?? job.deviceId} · {job.transport} · {job.ago}
              </span>
            </span>
            <span className="font-mono text-xs text-muted">{job.requested}</span>
            <StatusPill value={job.status} />
            <span className="font-mono text-xs text-faint">{job.exitCode ?? "—"}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
