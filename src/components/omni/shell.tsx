import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Command } from "cmdk";
import { Activity, Bell, BookOpen, Boxes, Cable, CalendarClock, EthernetPort, FileCode, GitCommit, LayoutDashboard, MapPin, Network, Radio, Search, Server, Shield, Terminal, Users, Waypoints, Workflow } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { KIND_LABEL } from "@/lib/omni/catalog";
import { useFleet, useNow } from "@/lib/omni/model";
import { useOmni, useOmniReady } from "@/lib/omni/store";
import { cn } from "@/lib/utils";

const GROUPS = [
  {
    label: "Fleet",
    items: [
      { to: "/", label: "Overview", icon: LayoutDashboard },
      { to: "/topology", label: "Topology", icon: Waypoints },
      { to: "/sites", label: "Sites", icon: MapPin },
      { to: "/inventory", label: "Inventory", icon: Server },
      { to: "/interfaces", label: "Interfaces", icon: EthernetPort },
      { to: "/services", label: "Services", icon: Boxes },
      { to: "/addressing", label: "Addressing", icon: Network },
      { to: "/alerts", label: "Alerts", icon: Bell },
      { to: "/events", label: "Events", icon: Activity },
      { to: "/agents", label: "Agents", icon: Radio },
    ],
  },
  {
    label: "Change",
    items: [
      { to: "/jobs", label: "Jobs", icon: Terminal },
      { to: "/changes", label: "Changes", icon: GitCommit },
      { to: "/runbooks", label: "Runbooks", icon: BookOpen },
      { to: "/workflows", label: "Workflows", icon: Workflow },
      { to: "/schedules", label: "Triggers", icon: CalendarClock },
      { to: "/templates", label: "Templates", icon: FileCode },
      { to: "/rules", label: "Rules", icon: Shield },
    ],
  },
  {
    label: "Platform",
    items: [
      { to: "/integrations", label: "Integrations", icon: Cable },
      { to: "/admin", label: "Admin", icon: Users },
    ],
  },
] as const;

const NAV = [...GROUPS[0].items, ...GROUPS[1].items, ...GROUPS[2].items];
type ViewPath = (typeof NAV)[number]["to"];

export function Shell({ children }: { children: ReactNode }) {
  useOmniReady();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const scope = useOmni((s) => s.scope);
  const setScope = useOmni((s) => s.setScope);
  const reset = useOmni((s) => s.reset);
  const fleet = useFleet();
  const stagedChanges = useOmni((s) => (s.proposals ?? []).filter((item) => item.status === "staged").length);
  const [open, setOpen] = useState(false);
  const [armReset, setArmReset] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable);
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(true);
      } else if (!typing && event.key === "/") {
        event.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const goView = (to: ViewPath) => {
    setOpen(false);
    void navigate({ to });
  };

  const goNode = (id: string) => {
    setOpen(false);
    void navigate({ to: "/node/$id", params: { id } });
  };

  return (
    <div className="flex min-h-screen w-full bg-canvas text-fg">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col bg-ink md:flex">
        <Brand />
        <nav className="flex flex-1 flex-col gap-3 overflow-y-auto px-3 pb-3">
          {GROUPS.map((group) => (
            <div key={group.label}>
              <p className="px-3 pb-1 text-xs tracking-widest text-faint uppercase">{group.label}</p>
              <div className="flex flex-col gap-0.5">
                {group.items.map((item) => (
                  <NavLink key={item.to} item={item} pathname={pathname} badge={item.to === "/alerts" ? fleet.openAlerts : item.to === "/changes" ? stagedChanges : 0} />
                ))}
              </div>
            </div>
          ))}
        </nav>
        <div className="px-3 pb-4">
          <button
            type="button"
            className="h-11 w-full rounded-md px-3 text-left text-xs text-faint hover:bg-raised hover:text-muted"
            onClick={() => {
              if (!armReset) {
                setArmReset(true);
                return;
              }
              reset();
              setArmReset(false);
            }}
          >
            {armReset ? "Confirm reset" : "Reset local changes"}
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3 md:px-8">
          <div className="md:hidden">
            <Brand compact />
          </div>
          <label className="flex min-w-0 flex-1 items-center gap-2 text-xs text-muted md:flex-none">
            <span className="hidden sm:inline">Scope</span>
            <select className="h-11 min-w-0 flex-1 rounded-md border border-line bg-panel px-3 text-sm text-fg md:w-52" value={scope} onChange={(event) => setScope(event.target.value)}>
              <option value="all">All sites</option>
              {fleet.allSites.map((site) => (
                <option key={site.id} value={site.id}>
                  {site.name}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className="inline-flex h-11 items-center gap-2 rounded-md bg-panel px-3 text-sm text-muted shadow-ring" onClick={() => setOpen(true)}>
            <Search className="size-4" />
            <span className="hidden sm:inline">Search fleet</span>
            <span className="hidden font-mono text-xs text-faint lg:inline">/</span>
          </button>
          <div className="ml-auto flex items-center gap-2 text-xs text-muted">
            <span className="live-dot size-1.5 rounded-full bg-ok" aria-hidden="true" />
            <span className="hidden sm:inline">Telemetry live</span>
            <Clock />
          </div>
        </header>

        <nav className="flex gap-2 overflow-x-auto border-b border-line px-4 py-2 md:hidden">
          {NAV.map((item) => {
            const active = isActive(pathname, item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "inline-flex h-11 shrink-0 items-center gap-2 rounded-md px-3 text-sm",
                  active ? "bg-raised text-fg" : "text-muted",
                )}
              >
                {item.label}
                {item.to === "/alerts" && fleet.openAlerts > 0 ? (
                  <span className="font-mono text-xs text-copper">{fleet.openAlerts}</span>
                ) : null}
                {item.to === "/changes" && stagedChanges > 0 ? (
                  <span className="font-mono text-xs text-copper">{stagedChanges}</span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        <main className="min-w-0 flex-1 px-4 py-5 md:px-8 md:py-6">{children}</main>
      </div>

      <Command.Dialog
        open={open}
        onOpenChange={setOpen}
        label="Search OmniCore"
        overlayClassName="fixed inset-0 z-40 bg-ink/75"
        contentClassName="fixed left-1/2 top-16 z-50 w-[min(36rem,calc(100%-2rem))] -translate-x-1/2 overflow-hidden rounded-lg bg-panel shadow-ring"
      >
        <Command.Input
          placeholder="Nodes, sites, views, alerts"
          className="h-12 w-full border-b border-line bg-transparent px-4 text-sm text-fg outline-none placeholder:text-faint"
        />
        <Command.List className="max-h-80 overflow-auto p-2">
          <Command.Empty className="px-3 py-6 text-sm text-muted">Nothing in the fleet matches.</Command.Empty>
          <Command.Group heading="Views" className="px-2 py-1 text-xs tracking-wide text-faint uppercase">
            {NAV.map((item) => (
              <Command.Item key={item.to} className="flex h-11 cursor-pointer items-center rounded-md px-3 text-sm text-fg data-[selected=true]:bg-raised" onSelect={() => goView(item.to)}>
                {item.label}
              </Command.Item>
            ))}
          </Command.Group>
          <Command.Group heading="Sites" className="px-2 py-1 text-xs tracking-wide text-faint uppercase">
            {fleet.allSites.map((site) => (
              <Command.Item
                key={site.id}
                className="flex h-11 cursor-pointer items-center justify-between rounded-md px-3 text-sm text-fg data-[selected=true]:bg-raised"
                onSelect={() => {
                  setScope(site.id);
                  setOpen(false);
                  void navigate({ to: "/topology" });
                }}
              >
                <span>{site.name}</span>
                <span className="text-xs text-faint">{KIND_LABEL[site.kind]}</span>
              </Command.Item>
            ))}
          </Command.Group>
          <Command.Group heading="Nodes" className="px-2 py-1 text-xs tracking-wide text-faint uppercase">
            {fleet.allDevices.map((device) => (
              <Command.Item
                key={device.id}
                className="flex h-11 cursor-pointer items-center justify-between rounded-md px-3 text-sm text-fg data-[selected=true]:bg-raised"
                onSelect={() => goNode(device.id)}
              >
                <span className="font-mono">{device.name}</span>
                <span className="text-xs text-faint">{device.mgmtIp}</span>
              </Command.Item>
            ))}
          </Command.Group>
        </Command.List>
      </Command.Dialog>
    </div>
  );
}

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className={cn("flex items-center gap-3", compact ? "" : "px-4 py-5")}>
      <svg viewBox="0 0 32 32" className="size-8 shrink-0" aria-hidden="true">
        <rect width="32" height="32" rx="8" className="fill-raised" />
        <circle cx="16" cy="16" r="8" className="fill-none stroke-copper" strokeWidth="1.75" />
        <circle cx="16" cy="16" r="2.4" className="fill-fg" />
        <circle cx="16" cy="6.2" r="1.7" className="fill-copper" />
      </svg>
      <span>
        <span className="block text-sm font-medium tracking-tight text-fg">OmniCore</span>
        {compact ? null : <span className="block text-xs text-faint">Systems & network</span>}
      </span>
    </Link>
  );
}

function NavLink({
  item,
  pathname,
  badge,
}: {
  item: (typeof NAV)[number];
  pathname: string;
  badge: number;
}) {
  const active = isActive(pathname, item.to);
  const Icon = item.icon;
  return (
    <Link
      to={item.to}
      className={cn(
        "flex h-11 items-center gap-3 rounded-md px-3 text-sm",
        active ? "bg-raised text-fg" : "text-muted hover:bg-raised hover:text-fg",
      )}
    >
      <Icon className={cn("size-4", active && "text-copper")} />
      <span className="flex-1">{item.label}</span>
      {badge > 0 ? <span className="font-mono text-xs text-copper">{badge}</span> : null}
    </Link>
  );
}

function isActive(pathname: string, to: string) {
  if (to === "/") return pathname === "/";
  if (to === "/inventory") return pathname === "/inventory" || pathname.startsWith("/node");
  return pathname === to || pathname.startsWith(`${to}/`);
}

function Clock() {
  const now = useNow(1000);
  if (now == null) return <span className="font-mono tabular-nums">--:--</span>;
  const label = new Date(now).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  return <time className="font-mono tabular-nums">{label}</time>;
}
