#!/usr/bin/env bash
# Install OmniCore on Ubuntu, either in Docker or as a native Node service.
# Idempotent. Non-interactive with --yes.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=lib/common.sh
source "${SCRIPT_DIR}/lib/common.sh"

REPO_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"
MODE=""
PORT="8080"
TARGET=""
ASSUME_YES=0
WITH_MONITOR=1

usage() {
  cat <<EOF
Usage: sudo $0 [options]

  --mode docker|native   Docker Compose (default) or a systemd Node service
  --root DIR             Install tree (default: this checkout)
  --port N               Published port (default 8080)
  --yes                  Do not prompt
  --no-monitor           Do not install the zip-watch monitor
  -h, --help

Examples:
  sudo $0 --mode docker --yes
  sudo $0 --mode native --yes --port 8080
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --mode) MODE="$2"; shift 2 ;;
    --root) TARGET="$2"; shift 2 ;;
    --port) PORT="$2"; shift 2 ;;
    --yes) ASSUME_YES=1; shift ;;
    --no-monitor) WITH_MONITOR=0; shift ;;
    -h|--help) usage; exit 0 ;;
    *) die "Unknown option: $1" ;;
  esac
done

need_root
need_ubuntu

if [[ -z "${MODE}" && "${ASSUME_YES}" -eq 0 ]]; then
  read -r -p "Install mode [docker/native] (docker): " ans
  MODE="${ans:-docker}"
fi
MODE="${MODE:-docker}"
case "${MODE}" in
  docker|native) ;;
  *) die "mode must be docker or native" ;;
esac

TARGET="${TARGET:-${REPO_ROOT}}"
log "mode ${MODE} root ${TARGET} port ${PORT}"

export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y ca-certificates curl unzip rsync

if [[ "${TARGET}" != "${REPO_ROOT}" ]]; then
  mkdir -p "${TARGET}"
  rsync -a --delete \
    --exclude '.git' \
    --exclude 'node_modules' \
    --exclude '.vercel' \
    --exclude 'artifacts' \
    --exclude 'screenshots' \
    "${REPO_ROOT}/" "${TARGET}/"
fi

find "${TARGET}/scripts" -type f -name '*.sh' -exec chmod +x {} +

mkdir -p /etc/omnicore /var/lib/omnicore/incoming "${TARGET}/var"
cat > /etc/omnicore/ops.env <<EOF
OMNICORE_MODE=${MODE}
OMNICORE_ROOT=${TARGET}
OMNICORE_PORT=${PORT}
OMNICORE_HOST=0.0.0.0
OMNICORE_HEALTH_URL=http://127.0.0.1:${PORT}/health
OMNICORE_WATCH_FILE=/var/lib/omnicore/incoming/omnicore.zip
OMNICORE_COMPOSE_DIR=${TARGET}/deploy
OMNICORE_COMPOSE_FILE=${TARGET}/deploy/docker-compose.yml
OMNICORE_CHECK_INTERVAL=15
OMNICORE_ZIP_STABLE_SECS=10
OMNICORE_PIDFILE=${TARGET}/var/omnicore.pid
OMNICORE_LOG=${TARGET}/var/omnicore.log
EOF
chmod 640 /etc/omnicore/ops.env

install_monitor_unit() {
  if [[ "${WITH_MONITOR}" -ne 1 ]]; then
    return 0
  fi
  sed "s|@ROOT@|${TARGET}|g" "${SCRIPT_DIR}/templates/omnicore-monitor.service" > /etc/systemd/system/omnicore-monitor.service
  systemctl daemon-reload
  systemctl enable --now omnicore-monitor.service
  log "monitor unit enabled (watches /var/lib/omnicore/incoming/omnicore.zip)"
}

if [[ "${MODE}" == "docker" ]]; then
  if ! command -v docker >/dev/null 2>&1; then
    apt-get install -y docker.io
  fi
  if ! docker compose version >/dev/null 2>&1; then
    apt-get install -y docker-compose-v2 || apt-get install -y docker-compose-plugin || die "Install the Docker Compose plugin (docker compose)."
  fi
  systemctl enable --now docker
  printf 'OMNICORE_PUBLISH=%s\n' "${PORT}" > "${TARGET}/deploy/.env"
  chmod 640 "${TARGET}/deploy/.env"
else
  if ! command -v node >/dev/null 2>&1 || ! node -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 22 ? 0 : 1)'; then
    log "installing Node.js 22"
    curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
    apt-get install -y nodejs
  fi
  log "node $(node -v)"
  (cd "${TARGET}" && npm ci --no-audit --no-fund && npm run build)
  NODE_BIN="$(command -v node)"
  sed -e "s|@ROOT@|${TARGET}|g" -e "s|@NODE@|${NODE_BIN}|g" \
    "${SCRIPT_DIR}/templates/omnicore.service" > /etc/systemd/system/omnicore.service
  systemctl daemon-reload
  systemctl enable omnicore.service
  log "omnicore.service installed"
fi

if [[ "${WITH_MONITOR}" -eq 1 ]]; then
  # Native and docker both get the watcher. It calls run.sh, which is idempotent.
  install_monitor_unit
else
  # Bring the process up once when the monitor will not.
  "${TARGET}/scripts/ops/run.sh"
fi

deadline=$((SECONDS + 120))
until curl -sf --max-time 3 "http://127.0.0.1:${PORT}/health" >/dev/null 2>&1; do
  if (( SECONDS > deadline )); then
    die "OmniCore did not answer http://127.0.0.1:${PORT}/health"
  fi
  sleep 2
done

log "OmniCore is up at http://127.0.0.1:${PORT}/"
log "Drop a new source zip on /var/lib/omnicore/incoming/omnicore.zip to rotate."
