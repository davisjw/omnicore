import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader, StatusPill, btnGhost } from "@/components/omni/bits";
import { useOmni } from "@/lib/omni/store";

export const Route = createFileRoute("/jobs/$id")({
  head: () => ({ meta: [{ title: "Job · OmniCore" }] }),
  component: JobPage,
});

function JobPage() {
  const { id } = Route.useParams();
  const job = useOmni((s) => s.jobs.find((item) => item.id === id));
  const cancelJob = useOmni((s) => s.cancelJob);
  if (!job) {
    return (
      <div className="py-10">
        <h1 className="text-2xl font-medium">Job not found</h1>
        <Link to="/jobs" className="mt-3 inline-flex text-sm text-copper">
          Back to jobs
        </Link>
      </div>
    );
  }
  const live = job.status === "pending" || job.status === "running";
  return (
    <div>
      <PageHeader
        eyebrow="Job"
        title={job.command}
        lede={`${job.deviceId} · requested ${job.requested} · used ${job.transport} · timeout ${job.timeoutSeconds}s`}
        actions={
          <>
            <StatusPill value={job.status} />
            <button type="button" className={btnGhost} disabled={!live} onClick={() => cancelJob(job.id)}>
              Cancel
            </button>
          </>
        }
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-lg bg-panel p-4 shadow-ring">
          <h2 className="text-sm font-medium">Stdout</h2>
          <pre className="mt-3 overflow-x-auto whitespace-pre-wrap font-mono text-xs text-fg">{job.stdout || "—"}</pre>
        </section>
        <section className="rounded-lg bg-panel p-4 shadow-ring">
          <h2 className="text-sm font-medium">Stderr</h2>
          <pre className="mt-3 overflow-x-auto whitespace-pre-wrap font-mono text-xs text-crit">{job.stderr || "—"}</pre>
          <p className="mt-3 font-mono text-xs text-faint">exit {job.exitCode ?? "—"} · {job.ago}</p>
        </section>
      </div>
    </div>
  );
}
