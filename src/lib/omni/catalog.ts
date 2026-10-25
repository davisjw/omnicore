import type {
  Activity,
  Alert,
  Device,
  DeviceRole,
  Lane,
  Link,
  Prefix,
  Runbook,
  Service,
  Site,
  SiteKind,
} from "./types";

export const SITES: Site[] = [
  { id: "ridge", name: "Ridge Homelab", kind: "homelab", place: "Boulder, CO", rack: "Garage · 12U" },
  { id: "loft", name: "Loft Studio", kind: "office", place: "Denver, CO", rack: "Closet · 6U" },
  { id: "atx", name: "Austin Edge", kind: "edge", place: "Austin, TX", rack: "Colo · 8U" },
  { id: "ash", name: "Ashburn Core", kind: "datacenter", place: "Ashburn, VA", rack: "Equinix · Cage 4" },
];

export const DEVICES: Device[] = [
  { id: "ridge-fw", siteId: "ridge", name: "ridge-fw", role: "firewall", vendor: "Deciso", model: "OPNsense DEC740", mgmtIp: "10.10.0.1", status: "up", cpu: 18, mem: 41, disk: 22, watts: 16, uptimeHours: 1460, tags: ["edge", "lab"] },
  { id: "ridge-sw", siteId: "ridge", name: "ridge-sw", role: "switch", vendor: "Ubiquiti", model: "USW Pro 24", mgmtIp: "10.10.0.2", status: "up", cpu: 7, mem: 22, disk: null, watts: 20, uptimeHours: 2200, tags: ["fabric", "lab"] },
  { id: "ridge-hv", siteId: "ridge", name: "ridge-hv", role: "hypervisor", vendor: "Dell", model: "R730 · Proxmox", mgmtIp: "10.10.20.10", status: "up", cpu: 46, mem: 71, disk: 54, watts: 186, uptimeHours: 860, tags: ["compute", "lab"] },
  { id: "ridge-nas", siteId: "ridge", name: "ridge-nas", role: "nas", vendor: "iXsystems", model: "TrueNAS Mini", mgmtIp: "10.10.20.20", status: "degraded", cpu: 22, mem: 64, disk: 92, watts: 58, uptimeHours: 3100, tags: ["storage", "lab"] },
  { id: "ridge-dns", siteId: "ridge", name: "ridge-dns", role: "vm", vendor: "OmniCore", model: "AdGuard VM", mgmtIp: "10.10.20.31", status: "up", cpu: 6, mem: 28, disk: 18, watts: 4, uptimeHours: 420, tags: ["dns", "lab"] },
  { id: "ridge-k3s", siteId: "ridge", name: "ridge-k3s", role: "vm", vendor: "OmniCore", model: "k3s node", mgmtIp: "10.10.20.32", status: "up", cpu: 33, mem: 58, disk: 41, watts: 6, uptimeHours: 190, tags: ["compute", "lab"] },
  { id: "ridge-ap", siteId: "ridge", name: "ridge-ap", role: "ap", vendor: "Ubiquiti", model: "U6 Enterprise", mgmtIp: "10.10.0.8", status: "degraded", cpu: 24, mem: 48, disk: null, watts: 11, uptimeHours: 700, tags: ["wifi", "lab"] },
  { id: "ridge-ups", siteId: "ridge", name: "ridge-ups", role: "ups", vendor: "CyberPower", model: "OR1500", mgmtIp: "10.10.0.9", status: "up", cpu: 31, mem: 0, disk: null, watts: 0, uptimeHours: 4000, tags: ["power", "lab"] },
  { id: "loft-gw", siteId: "loft", name: "loft-gw", role: "firewall", vendor: "Ubiquiti", model: "UDM SE", mgmtIp: "10.20.0.1", status: "degraded", cpu: 19, mem: 52, disk: 36, watts: 14, uptimeHours: 210, tags: ["edge", "office"] },
  { id: "loft-sw", siteId: "loft", name: "loft-sw", role: "switch", vendor: "Ubiquiti", model: "Flex Mini", mgmtIp: "10.20.0.2", status: "up", cpu: 4, mem: 18, disk: null, watts: 8, uptimeHours: 900, tags: ["fabric", "office"] },
  { id: "loft-ap", siteId: "loft", name: "loft-ap", role: "ap", vendor: "Ubiquiti", model: "U6+", mgmtIp: "10.20.0.8", status: "up", cpu: 11, mem: 34, disk: null, watts: 8, uptimeHours: 640, tags: ["wifi", "office"] },
  { id: "loft-ws", siteId: "loft", name: "loft-ws", role: "workstation", vendor: "Apple", model: "Mac Studio", mgmtIp: "10.20.0.40", status: "up", cpu: 27, mem: 49, disk: 44, watts: 45, uptimeHours: 80, tags: ["office"] },
  { id: "loft-cx", siteId: "loft", name: "loft-cx", role: "switch", vendor: "Aruba", model: "CX 6300", mgmtIp: "10.20.0.3", status: "up", cpu: 8, mem: 24, disk: null, watts: 42, uptimeHours: 740, tags: ["fabric", "aruba"] },
  { id: "loft-iap", siteId: "loft", name: "loft-iap", role: "ap", vendor: "Aruba", model: "AP-515", mgmtIp: "10.20.0.18", status: "up", cpu: 12, mem: 36, disk: null, watts: 13, uptimeHours: 500, tags: ["wifi", "aruba"] },
  { id: "atx-fw", siteId: "atx", name: "atx-fw", role: "firewall", vendor: "Netgate", model: "pfSense 4100", mgmtIp: "10.30.0.1", status: "up", cpu: 38, mem: 46, disk: 27, watts: 22, uptimeHours: 1100, tags: ["edge"] },
  { id: "atx-sw", siteId: "atx", name: "atx-sw", role: "switch", vendor: "MikroTik", model: "CRS326", mgmtIp: "10.30.0.2", status: "up", cpu: 9, mem: 21, disk: null, watts: 18, uptimeHours: 1600, tags: ["fabric"] },
  { id: "atx-hv1", siteId: "atx", name: "atx-hv1", role: "hypervisor", vendor: "Minisforum", model: "MS-01", mgmtIp: "10.30.1.10", status: "up", cpu: 61, mem: 74, disk: 48, watts: 48, uptimeHours: 540, tags: ["compute", "edge"] },
  { id: "atx-hv2", siteId: "atx", name: "atx-hv2", role: "hypervisor", vendor: "Minisforum", model: "MS-01", mgmtIp: "10.30.1.11", status: "up", cpu: 44, mem: 63, disk: 39, watts: 42, uptimeHours: 540, tags: ["compute", "edge"] },
  { id: "atx-ap", siteId: "atx", name: "atx-ap", role: "ap", vendor: "Ubiquiti", model: "U6 LR", mgmtIp: "10.30.0.8", status: "up", cpu: 8, mem: 30, disk: null, watts: 9, uptimeHours: 980, tags: ["wifi"] },
  { id: "atx-eos", siteId: "atx", name: "atx-eos", role: "switch", vendor: "Arista", model: "7050X3", mgmtIp: "10.30.0.3", status: "up", cpu: 13, mem: 31, disk: null, watts: 95, uptimeHours: 1200, tags: ["fabric", "arista"] },
  { id: "atx-eap", siteId: "atx", name: "atx-eap", role: "ap", vendor: "Arista", model: "C-260", mgmtIp: "10.30.0.18", status: "up", cpu: 15, mem: 40, disk: null, watts: 14, uptimeHours: 300, tags: ["wifi", "arista"] },
  { id: "ash-rtr", siteId: "ash", name: "ash-rtr", role: "router", vendor: "Juniper", model: "MX204", mgmtIp: "10.40.8.1", status: "up", cpu: 14, mem: 33, disk: 19, watts: 90, uptimeHours: 5200, tags: ["core"] },
  { id: "ash-fw", siteId: "ash", name: "ash-fw", role: "firewall", vendor: "Palo Alto", model: "PA-440", mgmtIp: "10.40.8.2", status: "up", cpu: 21, mem: 44, disk: 31, watts: 55, uptimeHours: 2800, tags: ["core"] },
  { id: "ash-swa", siteId: "ash", name: "ash-swa", role: "switch", vendor: "Juniper", model: "QFX5120", mgmtIp: "10.40.8.10", status: "up", cpu: 11, mem: 29, disk: null, watts: 120, uptimeHours: 4100, tags: ["fabric", "core"] },
  { id: "ash-swb", siteId: "ash", name: "ash-swb", role: "switch", vendor: "Juniper", model: "QFX5120", mgmtIp: "10.40.8.11", status: "up", cpu: 10, mem: 27, disk: null, watts: 120, uptimeHours: 4100, tags: ["fabric", "core"] },
  { id: "ash-hv1", siteId: "ash", name: "ash-hv1", role: "hypervisor", vendor: "Dell", model: "R650", mgmtIp: "10.40.1.10", status: "up", cpu: 52, mem: 68, disk: 47, watts: 240, uptimeHours: 1900, tags: ["compute", "core"] },
  { id: "ash-hv2", siteId: "ash", name: "ash-hv2", role: "hypervisor", vendor: "Dell", model: "R650", mgmtIp: "10.40.1.11", status: "down", cpu: 0, mem: 0, disk: 40, watts: 220, uptimeHours: 0, tags: ["compute", "core"] },
  { id: "ash-hv3", siteId: "ash", name: "ash-hv3", role: "hypervisor", vendor: "Dell", model: "R650", mgmtIp: "10.40.1.12", status: "up", cpu: 37, mem: 55, disk: 33, watts: 210, uptimeHours: 1900, tags: ["compute", "core"] },
  { id: "ash-san", siteId: "ash", name: "ash-san", role: "nas", vendor: "Dell", model: "PowerStore", mgmtIp: "10.40.4.20", status: "up", cpu: 28, mem: 61, disk: 61, watts: 180, uptimeHours: 6400, tags: ["storage", "core"] },
  { id: "ash-c9k", siteId: "ash", name: "ash-c9k", role: "switch", vendor: "Cisco", model: "Catalyst 9300", mgmtIp: "10.40.8.12", status: "up", cpu: 16, mem: 35, disk: null, watts: 110, uptimeHours: 2600, tags: ["fabric", "cisco"] },
  { id: "ash-cap", siteId: "ash", name: "ash-cap", role: "ap", vendor: "Cisco", model: "CW9166I", mgmtIp: "10.40.8.18", status: "up", cpu: 19, mem: 42, disk: null, watts: 16, uptimeHours: 880, tags: ["wifi", "cisco"] },
];

export const LINKS: Link[] = [
  { id: "l-ridge-fw-sw", a: "ridge-fw", b: "ridge-sw", medium: "copper", capacityGbps: 1, util: 12, status: "up" },
  { id: "l-ridge-sw-hv", a: "ridge-sw", b: "ridge-hv", medium: "copper", capacityGbps: 10, util: 31, status: "up" },
  { id: "l-ridge-sw-nas", a: "ridge-sw", b: "ridge-nas", medium: "copper", capacityGbps: 10, util: 22, status: "up" },
  { id: "l-ridge-sw-ap", a: "ridge-sw", b: "ridge-ap", medium: "copper", capacityGbps: 1, util: 18, status: "up" },
  { id: "l-ridge-sw-ups", a: "ridge-sw", b: "ridge-ups", medium: "copper", capacityGbps: 1, util: 1, status: "up" },
  { id: "l-ridge-hv-dns", a: "ridge-hv", b: "ridge-dns", medium: "virtual", capacityGbps: 10, util: 4, status: "up" },
  { id: "l-ridge-hv-k3s", a: "ridge-hv", b: "ridge-k3s", medium: "virtual", capacityGbps: 10, util: 9, status: "up" },
  { id: "l-loft-gw-sw", a: "loft-gw", b: "loft-sw", medium: "copper", capacityGbps: 1, util: 8, status: "up" },
  { id: "l-loft-sw-ap", a: "loft-sw", b: "loft-ap", medium: "copper", capacityGbps: 1, util: 6, status: "up" },
  { id: "l-loft-sw-ws", a: "loft-sw", b: "loft-ws", medium: "copper", capacityGbps: 2.5, util: 11, status: "up" },
  { id: "l-atx-fw-sw", a: "atx-fw", b: "atx-sw", medium: "copper", capacityGbps: 10, util: 44, status: "up" },
  { id: "l-atx-sw-hv1", a: "atx-sw", b: "atx-hv1", medium: "copper", capacityGbps: 10, util: 36, status: "up" },
  { id: "l-atx-sw-hv2", a: "atx-sw", b: "atx-hv2", medium: "copper", capacityGbps: 10, util: 21, status: "up" },
  { id: "l-atx-sw-ap", a: "atx-sw", b: "atx-ap", medium: "copper", capacityGbps: 1, util: 5, status: "up" },
  { id: "l-ash-rtr-fw", a: "ash-rtr", b: "ash-fw", medium: "fiber", capacityGbps: 100, util: 18, status: "up" },
  { id: "l-ash-fw-swa", a: "ash-fw", b: "ash-swa", medium: "fiber", capacityGbps: 100, util: 21, status: "up" },
  { id: "l-ash-fw-swb", a: "ash-fw", b: "ash-swb", medium: "fiber", capacityGbps: 100, util: 16, status: "up" },
  { id: "l-ash-swa-hv1", a: "ash-swa", b: "ash-hv1", medium: "fiber", capacityGbps: 25, util: 34, status: "up" },
  { id: "l-ash-swa-hv3", a: "ash-swa", b: "ash-hv3", medium: "fiber", capacityGbps: 25, util: 28, status: "up" },
  { id: "l-ash-swb-hv2", a: "ash-swb", b: "ash-hv2", medium: "fiber", capacityGbps: 25, util: 0, status: "down" },
  { id: "l-ash-swa-san", a: "ash-swa", b: "ash-san", medium: "fiber", capacityGbps: 25, util: 19, status: "up" },
  { id: "l-ash-swb-san", a: "ash-swb", b: "ash-san", medium: "fiber", capacityGbps: 25, util: 17, status: "up" },
  { id: "l-wan-ridge-ash", a: "ridge-fw", b: "ash-rtr", medium: "vpn", capacityGbps: 1, util: 22, status: "up" },
  { id: "l-wan-loft-ridge", a: "loft-gw", b: "ridge-fw", medium: "vpn", capacityGbps: 1, util: 8, status: "up" },
  { id: "l-loft-gw-cx", a: "loft-gw", b: "loft-cx", medium: "copper", capacityGbps: 10, util: 9, status: "up" },
  { id: "l-loft-cx-iap", a: "loft-cx", b: "loft-iap", medium: "copper", capacityGbps: 1, util: 4, status: "up" },
  { id: "l-atx-fw-eos", a: "atx-fw", b: "atx-eos", medium: "fiber", capacityGbps: 10, util: 14, status: "up" },
  { id: "l-atx-eos-eap", a: "atx-eos", b: "atx-eap", medium: "copper", capacityGbps: 1, util: 6, status: "up" },
  { id: "l-ash-fw-c9k", a: "ash-fw", b: "ash-c9k", medium: "fiber", capacityGbps: 25, util: 11, status: "up" },
  { id: "l-ash-c9k-cap", a: "ash-c9k", b: "ash-cap", medium: "copper", capacityGbps: 1, util: 7, status: "up" },
  { id: "l-wan-atx-ash", a: "atx-fw", b: "ash-rtr", medium: "wan", capacityGbps: 1, util: 84, status: "degraded" },
];

export const SERVICES: Service[] = [
  { id: "svc-adguard", name: "AdGuard", kind: "DNS", deviceId: "ridge-dns", port: 53, status: "healthy", version: "0.107.52" },
  { id: "svc-traefik", name: "Traefik", kind: "Proxy", deviceId: "ridge-k3s", port: 443, status: "healthy", version: "3.1.4" },
  { id: "svc-vault", name: "Vaultwarden", kind: "Secrets", deviceId: "ridge-k3s", port: 8080, status: "healthy", version: "1.32.5" },
  { id: "svc-minio", name: "MinIO", kind: "Object", deviceId: "ridge-nas", port: 9000, status: "degraded", version: "2025.1" },
  { id: "svc-unifi", name: "UniFi Network", kind: "Wi-Fi", deviceId: "ridge-hv", port: 8443, status: "healthy", version: "8.6.9" },
  { id: "svc-auth", name: "Authentik", kind: "Identity", deviceId: "atx-hv1", port: 9443, status: "healthy", version: "2024.10" },
  { id: "svc-pg", name: "Postgres", kind: "Database", deviceId: "ash-hv1", port: 5432, status: "healthy", version: "16.4" },
  { id: "svc-ingress", name: "Edge proxy", kind: "Proxy", deviceId: "ash-hv1", port: 443, status: "degraded", version: "1.27.1" },
  { id: "svc-prom", name: "Prometheus", kind: "Metrics", deviceId: "ash-hv3", port: 9090, status: "healthy", version: "2.55.1" },
  { id: "svc-graf", name: "Grafana", kind: "Metrics", deviceId: "ash-hv3", port: 3000, status: "healthy", version: "11.3" },
  { id: "svc-redis", name: "Redis", kind: "Cache", deviceId: "ash-hv2", port: 6379, status: "down", version: "7.4.1" },
];

export const PREFIXES: Prefix[] = [
  { id: "p-ridge-mgmt", siteId: "ridge", name: "Ridge management", cidr: "10.10.0.0/24", vlan: 10, gateway: "10.10.0.1", description: "Firewalls, switching, APs, UPS", allocated: 18, capacity: 254 },
  { id: "p-ridge-srv", siteId: "ridge", name: "Ridge servers", cidr: "10.10.20.0/24", vlan: 20, gateway: "10.10.20.1", description: "Hypervisor, NAS, and lab VMs", allocated: 42, capacity: 254 },
  { id: "p-ridge-iot", siteId: "ridge", name: "Ridge IoT", cidr: "10.10.40.0/24", vlan: 40, gateway: "10.10.40.1", description: "Isolated clients, no east-west", allocated: 11, capacity: 254 },
  { id: "p-loft", siteId: "loft", name: "Loft LAN", cidr: "10.20.0.0/24", vlan: 1, gateway: "10.20.0.1", description: "Studio wired and wireless", allocated: 16, capacity: 254 },
  { id: "p-atx-mgmt", siteId: "atx", name: "Austin management", cidr: "10.30.0.0/24", vlan: 10, gateway: "10.30.0.1", description: "Edge firewall and access", allocated: 22, capacity: 254 },
  { id: "p-atx-cmp", siteId: "atx", name: "Austin compute", cidr: "10.30.1.0/24", vlan: 20, gateway: "10.30.1.1", description: "MS-01 pair and workloads", allocated: 9, capacity: 254 },
  { id: "p-ash-mgmt", siteId: "ash", name: "Ashburn management", cidr: "10.40.8.0/24", vlan: 8, gateway: "10.40.8.1", description: "Core routing and firewalls", allocated: 31, capacity: 254 },
  { id: "p-ash-cmp", siteId: "ash", name: "Ashburn compute", cidr: "10.40.0.0/22", vlan: 100, gateway: "10.40.0.1", description: "Hypervisors and tenant VMs", allocated: 86, capacity: 1022 },
  { id: "p-ash-san", siteId: "ash", name: "Ashburn storage", cidr: "10.40.4.0/24", vlan: 40, gateway: "10.40.4.1", description: "SAN front-end", allocated: 14, capacity: 254 },
  { id: "p-transit", siteId: "ash", name: "Doc transit", cidr: "198.51.100.0/29", vlan: null, gateway: "198.51.100.1", description: "Documentation-range WAN handoff", allocated: 6, capacity: 6 },
];

export const ALERTS: Alert[] = [
  { id: "al-disk", severity: "critical", title: "Pool tank above 90%", detail: "ZFS pool tank is 92% full and da3 is reporting reallocated sectors. Resilver window should be scheduled before the weekend backup.", siteId: "ridge", deviceId: "ridge-nas", ago: "26m", source: "SMART", state: "open" },
  { id: "al-hv", severity: "critical", title: "ash-hv2 unreachable", detail: "Redfish and ICMP have both failed. Last seen 41 minutes ago. The leaf path ash-swb → ash-hv2 is down, so the SAN is single-homed.", siteId: "ash", deviceId: "ash-hv2", ago: "41m", source: "redfish", state: "open" },
  { id: "al-wan", severity: "warning", title: "Austin transit saturated", detail: "The WAN circuit from Austin Edge to Ashburn has held above 80% for 20 minutes. Backup tunnel is idle.", siteId: "atx", deviceId: "atx-fw", ago: "20m", source: "telemetry", state: "open" },
  { id: "al-ap", severity: "warning", title: "ridge-ap airtime high", detail: "5 GHz channel utilization is 78% and the retry rate is climbing. A channel move is the usual fix at this site.", siteId: "ridge", deviceId: "ridge-ap", ago: "1h", source: "wifi", state: "open" },
  { id: "al-cert", severity: "warning", title: "Proxy certificate inside 14 days", detail: "The edge proxy certificate for ash.core.lan expires in 12 days. Internal CA already has a replacement staged.", siteId: "ash", deviceId: "ash-hv1", ago: "3h", source: "pki", state: "open" },
  { id: "al-fw", severity: "warning", title: "Loft gateway firmware drift", detail: "UDM SE is two releases behind the approved channel. No CVE is flagged, but the office image is out of policy.", siteId: "loft", deviceId: "loft-gw", ago: "6h", source: "compliance", state: "open" },
  { id: "al-ups", severity: "info", title: "UPS self-test window", detail: "ridge-ups is scheduled for a battery test tonight at 02:00 local. Expect a brief transfer to battery.", siteId: "ridge", deviceId: "ridge-ups", ago: "8h", source: "power", state: "open" },
  { id: "al-bak", severity: "info", title: "Backup finished with skips", detail: "Nightly backup copied 1.4 TB. Two VM snapshots were skipped because they were locked by a running migration.", siteId: "ridge", deviceId: "ridge-nas", ago: "9h", source: "jobs", state: "open" },
];

export const RUNBOOKS: Runbook[] = [
  {
    id: "drain-edge",
    title: "Drain an edge hypervisor",
    summary: "Move Austin workloads off atx-hv1 and leave the host in maintenance without dropping Authentik.",
    applies: "Austin Edge · atx-hv1",
    minutes: 12,
    effect: { type: "maintenance", deviceId: "atx-hv1" },
    steps: [
      { title: "Cordon workloads", detail: "Stop new placements on atx-hv1. Existing guests keep running." },
      { title: "Check the pair", detail: "Confirm atx-hv2 has memory headroom for the identity VM." },
      { title: "Shift ingress", detail: "Move the local virtual IP onto atx-hv2." },
      { title: "Mark maintenance", detail: "OmniCore records the host as maintenance so alerts stay quiet." },
    ],
  },
  {
    id: "failover-wan",
    title: "Fail over Austin transit",
    summary: "Shift the Austin default route onto the backup tunnel and clear the saturation alert.",
    applies: "Austin Edge · atx-fw",
    minutes: 8,
    effect: { type: "resolve", alertId: "al-wan" },
    steps: [
      { title: "Check Ashburn", detail: "Confirm ash-rtr is advertising the backup prefix." },
      { title: "Move the default", detail: "Prefer the backup tunnel on atx-fw." },
      { title: "Watch the drain", detail: "Sessions should fall under 40% within a minute." },
      { title: "Clear the alert", detail: "Resolve Austin transit saturated." },
    ],
  },
  {
    id: "replace-disk",
    title: "Replace a degraded disk",
    summary: "Offline da3 in pool tank, swap the sled, and resilver before capacity alerts again.",
    applies: "Ridge Homelab · ridge-nas",
    minutes: 25,
    effect: { type: "resolve", alertId: "al-disk" },
    steps: [
      { title: "Identify the member", detail: "da3 is the faulted disk in pool tank." },
      { title: "Offline it", detail: "Detach the member so the pool stays imported on the remaining vdevs." },
      { title: "Swap the sled", detail: "Bay 3, front of the garage rack. Match the 8 TB disk." },
      { title: "Resilver", detail: "Attach the new disk and resolve the capacity alert once the pool is healthy." },
    ],
  },
  {
    id: "rotate-cert",
    title: "Rotate the edge certificate",
    summary: "Install the staged certificate on the Ashburn proxy and reload without dropping listeners.",
    applies: "Ashburn Core · ash-hv1",
    minutes: 6,
    effect: { type: "resolve", alertId: "al-cert" },
    steps: [
      { title: "Issue from the CA", detail: "The replacement for ash.core.lan is already signed." },
      { title: "Stage on the proxy", detail: "Drop the chain onto the edge proxy config volume." },
      { title: "Reload", detail: "Reload the listener. Existing connections stay up." },
      { title: "Verify expiry", detail: "Confirm the new certificate and resolve the PKI alert." },
    ],
  },
  {
    id: "silence-ap",
    title: "Quiet a noisy access point",
    summary: "Move ridge-ap off the congested 5 GHz channel and acknowledge the airtime alert.",
    applies: "Ridge Homelab · ridge-ap",
    minutes: 5,
    effect: { type: "ack", alertId: "al-ap" },
    steps: [
      { title: "Pick a channel", detail: "36 is busy. 149 is clear at the garage rack." },
      { title: "Lower power", detail: "Drop transmit power one step so the loft AP is not heard." },
      { title: "Watch retries", detail: "Retry rate should fall under 8%." },
      { title: "Acknowledge", detail: "Ack the airtime alert. It reopens if utilization climbs again." },
    ],
  },
];

export const ACTIVITY: Activity[] = [
  { id: "act-smart", ago: "12m", text: "SMART warning raised on ridge-nas pool tank" },
  { id: "act-hv", ago: "41m", text: "ash-hv2 dropped off ICMP and Redfish" },
  { id: "act-wan", ago: "2h", text: "Austin WAN crossed 80% and stayed there" },
  { id: "act-bak", ago: "5h", text: "Config backup stored for 25 nodes" },
  { id: "act-pki", ago: "1d", text: "Certificate expiry check ran across the fleet" },
];

export const ROLE_LABEL: Record<DeviceRole, string> = {
  router: "Router",
  firewall: "Firewall",
  switch: "Switch",
  hypervisor: "Hypervisor",
  server: "Server",
  nas: "Storage",
  vm: "Virtual machine",
  ap: "Access point",
  ups: "Power",
  workstation: "Workstation",
};

export const KIND_LABEL: Record<SiteKind, string> = {
  homelab: "Homelab",
  office: "Office",
  edge: "Edge",
  datacenter: "Datacenter",
};

export const LANES: { id: Lane; label: string }[] = [
  { id: "edge", label: "Edge" },
  { id: "fabric", label: "Fabric" },
  { id: "compute", label: "Compute" },
  { id: "access", label: "Access" },
  { id: "facility", label: "Facility" },
];

export function laneOf(role: DeviceRole): Lane {
  switch (role) {
    case "router":
    case "firewall":
      return "edge";
    case "switch":
      return "fabric";
    case "hypervisor":
    case "server":
    case "nas":
    case "vm":
      return "compute";
    case "ap":
    case "workstation":
      return "access";
    case "ups":
      return "facility";
  }
}
