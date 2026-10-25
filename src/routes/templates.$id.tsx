import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader, btnGhost, btnSolid, fieldClass } from "@/components/omni/bits";
import { renderTemplate, type Template } from "@/lib/omni/ops";
import { useFleet } from "@/lib/omni/model";
import { useOmni } from "@/lib/omni/store";

export const Route = createFileRoute("/templates/$id")({
  head: () => ({ meta: [{ title: "Template · OmniCore" }] }),
  component: TemplatePage,
});

function TemplatePage() {
  const { id } = Route.useParams();
  const template = useOmni((s) => s.templates.find((item) => item.id === id));
  if (!template) {
    return (
      <div className="py-10">
        <h1 className="text-2xl font-medium">Template not found</h1>
        <Link to="/templates" className="mt-3 inline-flex text-sm text-copper">
          Back
        </Link>
      </div>
    );
  }
  return <Editor key={template.id} template={template} />;
}

function Editor({ template }: { template: Template }) {
  const saveTemplateBody = useOmni((s) => s.saveTemplateBody);
  const applyTemplate = useOmni((s) => s.applyTemplate);
  const fleet = useFleet();
  const [deviceId, setDeviceId] = useState(fleet.devices[0]?.id ?? "ash-hv1");
  const [body, setBody] = useState(template.body);
  const [rendered, setRendered] = useState("");
  const [drift, setDrift] = useState("");
  const device = fleet.allDevices.find((item) => item.id === deviceId);
  const preview = device ? renderTemplate(body, { name: device.name, ip: device.mgmtIp }, {}) : "";

  return (
    <div>
      <PageHeader eyebrow={template.kind} title={template.name} lede={template.description || "Jinja body. Apply stores the render and emits template.applied. A changed body emits config.drifted."} />
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-lg bg-panel p-4 shadow-ring">
          <label className="grid gap-2 text-xs text-muted">
            Body
            <textarea className="min-h-48 rounded-md border border-line bg-canvas px-3 py-2 font-mono text-xs text-fg" value={body} onChange={(event) => setBody(event.target.value)} />
          </label>
          <button type="button" className={`${btnGhost} mt-3`} onClick={() => saveTemplateBody(template.id, body)}>
            Save body
          </button>
        </section>
        <section className="rounded-lg bg-panel p-4 shadow-ring">
          <label className="grid gap-2 text-xs text-muted">
            Target node
            <select className={fieldClass} value={deviceId} onChange={(event) => setDeviceId(event.target.value)}>
              {fleet.allDevices.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <pre className="mt-3 overflow-x-auto whitespace-pre-wrap rounded-md bg-canvas p-3 font-mono text-xs text-fg">{preview || "—"}</pre>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              className={btnSolid}
              onClick={() => {
                saveTemplateBody(template.id, body);
                const next = applyTemplate(template.id, deviceId);
                const drifted = Boolean(template.lastApplied) && template.lastApplied !== next;
                setRendered(next);
                setDrift(drifted ? "Drift recorded against the previous apply." : "Applied. Matches the stored render, or this is the first apply.");
              }}
            >
              Apply
            </button>
          </div>
          {rendered ? <p className="mt-3 text-sm text-muted">{drift}</p> : null}
        </section>
      </div>
    </div>
  );
}
