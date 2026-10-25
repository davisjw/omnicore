import { Link } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { Area, AreaChart, ResponsiveContainer, Tooltip, YAxis } from "recharts";
import type { AlertLifecycle, AlertSeverity, Health, ServiceStatus } from "@/lib/omni/types";
import type { AlertView } from "@/lib/omni/model";
import { useOmni } from "@/lib/omni/store";
import { cn } from "@/lib/utils";

export const btnGhost =
  "inline-flex h-11 items-center justify-center rounded-md bg-panel px-3 text-sm text-fg shadow-ring hover:bg-raised disabled:opacity-40";
export const btnSolid =
  "inline-flex h-11 items-center justify-center rounded-md bg-copper px-3 text-sm font-medium text-copper-ink hover:opacity-90 disabled:opacity-40";
export const fieldClass =
  "h-11 w-full rounded-md border border-line bg-panel px-3 text-sm text-fg outline-none focus:shadow-ring-strong";

export function FieldLabel({ label, hint, children }: { label: string; hint: string; children: ReactNode }) {
  return (
    <label className="grid gap-1 text-xs text-muted">
      <span title={hint} className="w-fit cursor-help underline decoration-dotted underline-offset-4">
        {label}
      </span>
      {children}
    </label>
  );
}

export function DiffTable({
  summary,
  diff,
  onCommit,
  onDiscard,
}: {
  summary: string;
  diff: string;
  onCommit: () => void;
  onDiscard: () => void;
}) {
  return (
    <div className="mt-4 overflow-x-auto rounded-md bg-ink">
      <table className="w-full border-collapse text-left font-mono text-xs">
        <caption className="px-3 py-2 text-left text-sm text-fg">{summary}</caption>
        <tbody>
          {diff.split("\n").map((line, index) => (
            <tr key={`${index}-${line}`}>
              <td
                className={cn(
                  "px-3 py-0.5 whitespace-pre",
                  line.startsWith("+") ? "text-ok" : line.startsWith("-") && !line.startsWith("---") ? "text-crit" : "text-muted",
                )}
              >
                {line || " "}
              </td>
            </tr>
          ))}
          <tr>
            <td className="border-t border-white/10 px-3 py-2">
              <div className="flex gap-2">
                <button type="button" className={btnSolid} onClick={onCommit}>
                  Commit
                </button>
                <button type="button" className={btnGhost} onClick={onDiscard}>
                  Discard
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

const PILL: Record<string, string> = {
  up: "bg-ok/15 text-ok",
  healthy: "bg-ok/15 text-ok",
  degraded: "bg-warn/15 text-warn",
  warning: "bg-warn/15 text-warn",
  down: "bg-crit/15 text-crit",
  critical: "bg-crit/15 text-crit",
  maintenance: "bg-info/15 text-info",
  info: "bg-info/15 text-info",
  acked: "bg-raised text-muted",
  resolved: "bg-ok/10 text-ok",
  open: "bg-raised text-fg",
  pending: "bg-info/15 text-info",
  running: "bg-info/15 text-info",
  success: "bg-ok/15 text-ok",
  failed: "bg-crit/15 text-crit",
  cancelled: "bg-raised text-muted",
  timeout: "bg-warn/15 text-warn",
  online: "bg-ok/15 text-ok",
  offline: "bg-crit/15 text-crit",
  stopped: "bg-raised text-muted",
};

export function StatusPill({ value }: { value: Health | ServiceStatus | AlertSeverity | AlertLifecycle | string }) {
  return (
    <span className={cn("inline-flex h-6 items-center rounded-md px-2 text-xs font-medium capitalize", PILL[value] ?? "bg-raised text-muted")}>
      {value}
    </span>
  );
}

export function Meter({ value, label, intent = "load" }: { value: number; label?: string; intent?: "load" | "good" }) {
  const tone =
    intent === "good"
      ? value >= 90
        ? "bg-ok"
        : value >= 75
          ? "bg-warn"
          : "bg-crit"
      : value >= 90
        ? "bg-crit"
        : value >= 75
          ? "bg-warn"
          : "bg-ok";
  return (
    <div>
      {label ? (
        <div className="mb-1 flex items-center justify-between text-xs text-muted">
          <span>{label}</span>
          <span className="font-mono tabular-nums text-fg">{value}%</span>
        </div>
      ) : null}
      <div className="h-1.5 overflow-hidden rounded-full bg-ink">
        <div className={cn("h-full rounded-full", tone)} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
      </div>
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  lede,
  actions,
}: {
  eyebrow: string;
  title: string;
  lede?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <p className="text-xs font-medium tracking-widest text-copper uppercase">{eyebrow}</p>
        <h1 className="mt-1 text-2xl font-medium tracking-tight text-fg">{title}</h1>
        {lede ? <p className="mt-1 max-w-2xl text-sm text-pretty text-muted">{lede}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

export function Kpi({ label, value, hint, to }: { label: string; value: string; hint: string; to?: "/alerts" | "/services" | "/addressing" | "/topology" }) {
  const body = (
    <>
      <p className="text-xs tracking-wide text-muted uppercase">{label}</p>
      <p className="mt-2 font-mono text-2xl font-medium tabular-nums text-fg">{value}</p>
      <p className="mt-1 text-xs text-faint">{hint}</p>
    </>
  );
  if (to) {
    return (
      <Link to={to} className="block rounded-lg bg-panel px-4 py-3 shadow-ring hover:bg-raised">
        {body}
      </Link>
    );
  }
  return <section className="rounded-lg bg-panel px-4 py-3 shadow-ring">{body}</section>;
}

const tooltipStyle = {
  background: "var(--color-panel)",
  border: "1px solid var(--color-line)",
  borderRadius: 8,
  color: "var(--color-fg)",
  fontSize: 12,
};

export function TrafficChart({ data }: { data: { i: number; gbps: number }[] }) {
  const ready = useMounted();
  if (!ready) return <div className="h-40 rounded-lg bg-ink" />;
  return (
    <div className="h-40 w-full">
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 640, height: 160 }}>
        <AreaChart data={data}>
          <YAxis hide domain={[0, 8]} />
          <Tooltip
            contentStyle={tooltipStyle}
            formatter={(value) => [`${value} Gbps`, "Transit"]}
            labelFormatter={() => "Fleet transit"}
          />
          <Area
            dataKey="gbps"
            stroke="var(--color-copper)"
            fill="var(--color-copper)"
            fillOpacity={0.16}
            strokeWidth={2}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function MetricChart({ data, label }: { data: { i: number; v: number }[]; label: string }) {
  const ready = useMounted();
  if (!ready) return <div className="h-28 rounded-lg bg-ink" />;
  return (
    <div className="h-28 w-full">
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 480, height: 112 }}>
        <AreaChart data={data}>
          <YAxis hide domain={[0, 100]} />
          <Tooltip contentStyle={tooltipStyle} formatter={(value) => [`${value}%`, label]} labelFormatter={() => label} />
          <Area dataKey="v" stroke="var(--color-info)" fill="var(--color-info)" fillOpacity={0.15} strokeWidth={2} isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

function useMounted() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return ready;
}

export function AlertRow({ alert }: { alert: AlertView }) {
  const setAlert = useOmni((s) => s.setAlert);
  return (
    <article className="border-b border-line py-3 last:border-b-0">
      <div className="flex flex-wrap items-center gap-2">
        <StatusPill value={alert.severity} />
        <StatusPill value={alert.lifecycle} />
        <span className="font-mono text-xs text-faint">{alert.ago}</span>
        <span className="text-xs text-faint">{alert.source}</span>
      </div>
      <h3 className="mt-2 text-sm font-medium text-fg">{alert.title}</h3>
      <p className="mt-1 text-sm text-pretty text-muted">{alert.detail}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-xs text-faint">{alert.site.name}</span>
        {alert.device ? (
          <Link to="/node/$id" params={{ id: alert.device.id }} className="font-mono text-xs text-copper">
            {alert.device.name}
          </Link>
        ) : null}
        <span className="flex-1" />
        {alert.lifecycle !== "acked" && alert.lifecycle !== "resolved" ? (
          <button type="button" className={btnGhost} onClick={() => setAlert(alert.id, "acked")}>
            Ack
          </button>
        ) : null}
        {alert.lifecycle !== "resolved" ? (
          <button type="button" className={btnGhost} onClick={() => setAlert(alert.id, "resolved")}>
            Resolve
          </button>
        ) : (
          <button type="button" className={btnGhost} onClick={() => setAlert(alert.id, "open")}>
            Reopen
          </button>
        )}
      </div>
    </article>
  );
}
