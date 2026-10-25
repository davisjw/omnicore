import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { FieldLabel, PageHeader, btnGhost, btnSolid, fieldClass } from "@/components/omni/bits";
import { RUNBOOKS } from "@/lib/omni/catalog";
import { useOmni } from "@/lib/omni/store";
import type { Runbook } from "@/lib/omni/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/runbooks")({
  head: () => ({ meta: [{ title: "Runbooks · OmniCore" }] }),
  component: RunbooksPage,
});

function RunbooksPage() {
  const applyRunbook = useOmni((s) => s.applyRunbook);
  const createRunbook = useOmni((s) => s.createRunbook);
  const custom = useOmni((s) => s.customRunbooks ?? []);
  const [active, setActive] = useState<string | null>(null);
  const [cursor, setCursor] = useState(0);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ title: "", summary: "", steps: "" });
  const cancel = useRef(false);
  const books = [...custom, ...RUNBOOKS];

  useEffect(() => {
    cancel.current = false;
    return () => {
      cancel.current = true;
    };
  }, []);

  const run = async (book: Runbook) => {
    setActive(book.id);
    setDone(null);
    setRunning(true);
    for (let i = 0; i < book.steps.length; i++) {
      if (cancel.current) return;
      setCursor(i);
      await new Promise((resolve) => window.setTimeout(resolve, 700));
    }
    if (cancel.current) return;
    setCursor(book.steps.length);
    setRunning(false);
    setDone(book.id);
    applyRunbook(book);
  };

  return (
    <div>
      <PageHeader
        eyebrow="Runbooks"
        title="Plays"
        lede="Define a play as one step per line, title then a colon then the detail. Running one updates maintenance or the alert queue and writes a line to activity."
        actions={
          <button type="button" className={btnSolid} onClick={() => setOpen((value) => !value)}>
            {open ? "Close" : "New play"}
          </button>
        }
      />
      {open ? (
        <form
          className="mb-4 grid gap-3 rounded-lg bg-panel p-4 shadow-ring"
          onSubmit={(event) => {
            event.preventDefault();
            const message = createRunbook(form);
            setError(message);
            if (!message) {
              setForm({ title: "", summary: "", steps: "" });
              setOpen(false);
            }
          }}
        >
          <FieldLabel label="Title" hint="Short name of the play. Shown in the list and in the activity log.">
            <input className={fieldClass} value={form.title} aria-label="Title" placeholder="Restart loft uplink" onChange={(event) => setForm({ ...form, title: event.target.value })} />
          </FieldLabel>
          <FieldLabel label="Summary" hint="When an operator should run this play.">
            <input className={fieldClass} value={form.summary} aria-label="Summary" placeholder="Use when the loft WAN stays down after a bounce" onChange={(event) => setForm({ ...form, summary: event.target.value })} />
          </FieldLabel>
          <FieldLabel label="Steps" hint="One step per line. Put a colon between the step title and the detail.">
            <textarea className="min-h-28 w-full rounded-md border border-line bg-panel px-3 py-2 text-sm text-fg" value={form.steps} aria-label="Steps" placeholder={"Check optics: confirm light on both ends\nBounce port: shut and no shut the uplink"} onChange={(event) => setForm({ ...form, steps: event.target.value })} />
          </FieldLabel>
          {error ? <p className="text-sm text-crit">{error}</p> : null}
          <div className="flex gap-2">
            <button type="submit" className={btnSolid}>
              Save play
            </button>
            <button type="button" className={btnGhost} onClick={() => { setOpen(false); setError(""); }}>
              Cancel
            </button>
          </div>
        </form>
      ) : null}
      <div className="grid gap-3">
        {books.map((book) => {
          const current = active === book.id;
          return (
            <article key={book.id} className="rounded-lg bg-panel p-4 shadow-ring">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <h2 className="text-base font-medium text-fg">{book.title}</h2>
                  <p className="mt-1 text-sm text-pretty text-muted">{book.summary}</p>
                  <p className="mt-2 text-xs text-faint">
                    {book.applies} · about {book.minutes} min in production
                  </p>
                </div>
                <button type="button" className={btnSolid} disabled={running} onClick={() => void run(book)}>
                  {running && current ? "Running" : "Run play"}
                </button>
              </div>
              <ol className="mt-4 grid gap-2">
                {book.steps.map((step, index) => {
                  const state = !current ? "idle" : index < cursor ? "done" : index === cursor && running ? "now" : done === book.id ? "done" : "idle";
                  return (
                    <li key={step.title} className="flex gap-3 rounded-md bg-canvas px-3 py-3">
                      <span
                        className={cn(
                          "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full font-mono text-xs",
                          state === "done" ? "bg-ok/15 text-ok" : state === "now" ? "bg-copper text-copper-ink" : "bg-raised text-faint",
                        )}
                      >
                        {index + 1}
                      </span>
                      <span>
                        <span className="block text-sm text-fg">{step.title}</span>
                        <span className="mt-1 block text-sm text-pretty text-muted">{step.detail}</span>
                      </span>
                    </li>
                  );
                })}
              </ol>
              {done === book.id ? <p className="mt-3 text-sm text-ok">Recorded. Check the overview activity log.</p> : null}
            </article>
          );
        })}
      </div>
    </div>
  );
}
