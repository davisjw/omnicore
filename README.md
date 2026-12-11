# OmniCore

Systems and network management console for homelabs up to a small NOC.

OmniCore gives you inventory, staged configuration changes, drift detection, jobs, workflows, events, and an SSO lab in one place. The fleet shipped in this tree is a **local simulation**. It does not open live SSH sessions, write SNMP, talk to real devices, or change Proxmox (or anything else on a real network).

Vendor profiles exist for Cisco, Juniper, Aruba, Arista, and generic devices so you can exercise the UI and workflows against realistic data. Real management-plane integration (SSH collect/apply, agents, etc.) is intentionally out of scope for the public tree.

## Quick start

```bash
npm install
npm run dev
```

The console listens on `http://0.0.0.0:8080` by default.

Auth is **off** by default. The flag lives in `.grok/app-env.json` (`VITE_AUTH_ENABLED` is `"false"`). Leave it off for this console. Enabling it without understanding the auth model and data stores is not recommended.

## Install (Docker or native)

See [scripts/INSTALL.md](scripts/INSTALL.md) for Docker and Ubuntu paths.

```bash
# Docker
sudo ./scripts/install/install.sh --mode docker --yes

# Native
sudo ./scripts/install/install.sh --mode native --yes

# Day-to-day ops
./scripts/ops/run.sh
./scripts/ops/monitor.sh
./scripts/ops/rotate.sh /var/lib/omnicore/incoming/omnicore.zip
```

Environment templates live in `scripts/ops/*.env.example`. Copy and fill them only if you need local overrides. Never commit real tokens or host-specific secrets.

## What is in the tree

- Simulated multi-site inventory (homelab, office, edge, datacenter)
- Device catalog covering common vendors and roles
- Jobs, agents (simulated), events, rules, schedules, templates, and workflows
- Staged config changes and drift views
- SSO lab (OIDC / SAML shapes)
- SNMP profile definitions and fact shapes (simulation only)
- Operator / role / API token models

Everything above runs against local seed data. There is no live transport to real infrastructure.

## Security model (important)

- This repository is a simulation and development console.
- Auth is disabled by default.
- No credentials, private keys, or production host data belong in the repo.
- `.gitignore` already excludes `.env` and `.env.*` (except examples).
- Do not point this code at real devices, production networks, or systems that hold sensitive data until you have reviewed the auth, data stores, and transport paths yourself.

See [SECURITY.md](SECURITY.md) for reporting vulnerabilities.

## Development

```bash
npm run typecheck
npm test
npm run lint
```

## License

Apache License 2.0. See [LICENSE](LICENSE).
