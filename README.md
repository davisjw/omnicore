# OmniCore

Systems and network management console, from a homelab up to a small NOC. The fleet in this tree is a local simulation: inventory, staged changes, drift, and an SSO lab. It does not open live SSH, write SNMP, or change Proxmox.

## Run

```bash
npm install
npm run dev
```

Auth stays off. That flag is `.grok/app-env.json` (`VITE_AUTH_ENABLED` is `false`). Do not turn it on for this console.

## Install

Docker or Ubuntu: [scripts/INSTALL.md](scripts/INSTALL.md).

Host commands:

```bash
sudo ./scripts/install/install.sh --mode docker --yes
sudo ./scripts/install/install.sh --mode native --yes
./scripts/ops/run.sh
./scripts/ops/monitor.sh
./scripts/ops/rotate.sh /var/lib/omnicore/incoming/omnicore.zip
```
