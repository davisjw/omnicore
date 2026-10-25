import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader, btnSolid, fieldClass } from "@/components/omni/bits";
import type { Template } from "@/lib/omni/ops";
import { useOmni } from "@/lib/omni/store";

export const Route = createFileRoute("/templates/")({
  head: () => ({ meta: [{ title: "Templates · OmniCore" }] }),
  component: TemplatesPage,
});

function TemplatesPage() {
  const templates = useOmni((s) => s.templates);
  const createTemplate = useOmni((s) => s.createTemplate);
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", kind: "config" as Template["kind"], description: "", body: "hostname {{ device.name }}\naddress {{ device.ip }}\n" });

  return (
    <div>
      <PageHeader
        eyebrow="Templates"
        title="Jinja"
        lede="Config, script, and SNMP snippets. {{ device.name }} and {{ device.ip }} render at apply time."
        actions={
          <button type="button" className={btnSolid} onClick={() => setOpen((value) => !value)}>
            {open ? "Close" : "New template"}
          </button>
        }
      />
      {open ? (
        <form
          className="mb-4 grid gap-3 rounded-lg bg-panel p-4 shadow-ring"
          onSubmit={(event) => {
            event.preventDefault();
            if (!form.name.trim()) return;
            const id = createTemplate(form);
            void navigate({ to: "/templates/$id", params: { id } });
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <input className={fieldClass} placeholder="Name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
            <select className={fieldClass} value={form.kind} onChange={(event) => setForm({ ...form, kind: event.target.value as Template["kind"] })}>
              <option value="config">config</option>
              <option value="script">script</option>
              <option value="snmp">snmp</option>
            </select>
          </div>
          <input className={fieldClass} placeholder="Description" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
          <textarea className="min-h-32 rounded-md border border-line bg-panel px-3 py-2 font-mono text-xs text-fg" value={form.body} onChange={(event) => setForm({ ...form, body: event.target.value })} />
          <button type="submit" className={btnSolid}>
            Create
          </button>
        </form>
      ) : null}
      <div className="grid gap-3">
        {templates.map((template) => (
          <Link key={template.id} to="/templates/$id" params={{ id: template.id }} className="rounded-lg bg-panel p-4 shadow-ring hover:bg-raised">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-medium text-fg">{template.name}</h2>
              <span className="text-xs text-faint">{template.kind}</span>
            </div>
            <p className="mt-1 text-sm text-muted">{template.description || "No description"}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
