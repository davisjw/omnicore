# Install OmniCore

The console runs on Ubuntu in Docker, or as a Node service under systemd. The same three ops scripts start it, keep it up, and apply a new zip.

## Docker

```bash
sudo ./scripts/install/install.sh --mode docker --yes
```

Or, if Docker is already installed:

```bash
docker compose -f deploy/docker-compose.yml up -d --build
```

The image listens on port 8080. `GET /health` returns `ok`.

## Ubuntu, without Docker

```bash
sudo ./scripts/install/install.sh --mode native --yes
```

That installs Node.js 22 if needed, builds the console, and enables `omnicore.service`.

## Run, monitor, rotate

| Script | What it does |
|---|---|
| `scripts/ops/run.sh` | Starts Compose or the native process and waits for `/health`. |
| `scripts/ops/monitor.sh` | Restarts when health fails. Applies a zip that lands on the watch path. |
| `scripts/ops/rotate.sh` | Extracts a zip, keeps local env files, rebuilds, and recreates the console. |

Config is `/etc/omnicore/ops.env` after install. A copy of `scripts/ops/ops.env` overrides the example defaults.

The monitor watches `/var/lib/omnicore/incoming/omnicore.zip`. Copy a new source zip there and it replaces the tree, preserves `ops.env`, `agent.env`, and `.env`, then rebuilds. Volumes and that watch file are not deleted.

```bash
sudo ./scripts/ops/run.sh
sudo ./scripts/ops/monitor.sh
sudo ./scripts/ops/rotate.sh /var/lib/omnicore/incoming/omnicore.zip
```

Skip the monitor unit with `--no-monitor`. Change the published port with `--port`.
