#!/usr/bin/env bash
# Apply a newly uploaded OmniCore zip: extract, keep local env, rebuild, restart.
# Does not delete Docker volumes. A configured local agent is restarted by run.sh.
set -euo pipefail

OPS_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
chmod +x "${OPS_DIR}/run.sh" "${OPS_DIR}/rotate.sh" "${OPS_DIR}/monitor.sh" 2>/dev/null || true

REPO_ROOT="$(cd "${OPS_DIR}/../.." && pwd)"
export OMNICORE_ROOT="${OMNICORE_ROOT:-${REPO_ROOT}}"

# shellcheck disable=SC1091
[[ -f /etc/omnicore/ops.env ]] && source /etc/omnicore/ops.env
# shellcheck disable=SC1091
[[ -f "${OPS_DIR}/ops.env" ]] && source "${OPS_DIR}/ops.env"
# shellcheck disable=SC1091
source "${OPS_DIR}/ops.env.example"

log() { printf '[rotate %s] %s\n' "$(date '+%H:%M:%S')" "$*"; }
die() { printf '[rotate:error] %s\n' "$*" >&2; exit 1; }

ZIP="${1:-${OMNICORE_WATCH_FILE}}"
[[ -f "${ZIP}" ]] || die "zip not found: ${ZIP}"
command -v unzip >/dev/null 2>&1 || die "unzip is required"

pick_mode() {
  if [[ -n "${OMNICORE_MODE}" ]]; then
    printf '%s' "${OMNICORE_MODE}"
    return
  fi
  if command -v docker >/dev/null 2>&1 && [[ -f "${OMNICORE_COMPOSE_FILE}" ]]; then
    printf 'docker'
  else
    printf 'native'
  fi
}

if (( OMNICORE_ZIP_STABLE_SECS > 0 )); then
  log "waiting for ${ZIP} to stop growing"
  prev=-1
  stable=0
  while (( stable < OMNICORE_ZIP_STABLE_SECS )); do
    sz=$(stat -c %s "${ZIP}" 2>/dev/null || echo 0)
    if [[ "${sz}" == "${prev}" && "${sz}" != 0 ]]; then
      stable=$((stable + 2))
    else
      stable=0
    fi
    prev="${sz}"
    sleep 2
  done
fi

unzip -t "${ZIP}" >/dev/null || die "zip failed integrity check: ${ZIP}"

stage="$(mktemp -d /tmp/omnicore-rotate.XXXXXX)"
trap 'rm -rf "${stage}"' EXIT
log "extracting to ${stage}"
unzip -q -o "${ZIP}" -d "${stage}"

is_tree() {
  [[ -f "$1/package.json" && -f "$1/Dockerfile" && -f "$1/scripts/ops/run.sh" ]]
}

src=""
if is_tree "${stage}"; then
  src="${stage}"
elif is_tree "${stage}/omnicore"; then
  src="${stage}/omnicore"
else
  found="$(find "${stage}" -mindepth 2 -maxdepth 3 -type f -name package.json | head -1 || true)"
  if [[ -n "${found}" ]] && is_tree "$(dirname "${found}")"; then
    src="$(dirname "${found}")"
  fi
fi
is_tree "${src}" || die "zip has no OmniCore tree (package.json, Dockerfile, scripts/ops/run.sh)"

mkdir -p "${OMNICORE_ROOT}"
preserve_dir="$(mktemp -d /tmp/omnicore-preserve.XXXXXX)"
preserve_files=(
  "${OMNICORE_ROOT}/scripts/ops/ops.env"
  "${OMNICORE_ROOT}/scripts/ops/agent.env"
  "${OMNICORE_ROOT}/deploy/.env"
  "${OMNICORE_ROOT}/deploy/docker-compose.override.yml"
  "${OMNICORE_ROOT}/.env"
  "${OMNICORE_ROOT}/docker-compose.override.yml"
)
for f in "${preserve_files[@]}"; do
  if [[ -f "${f}" ]]; then
    rel="${f#"${OMNICORE_ROOT}/"}"
    mkdir -p "${preserve_dir}/$(dirname "${rel}")"
    cp -a "${f}" "${preserve_dir}/${rel}"
    log "preserving ${rel}"
  fi
done

log "syncing ${src} -> ${OMNICORE_ROOT}"
if command -v rsync >/dev/null 2>&1; then
  excludes=()
  for keep in ${OMNICORE_PRESERVE}; do
    excludes+=(--exclude "${keep}")
  done
  rsync -a --delete \
    --exclude '.git' \
    --exclude 'node_modules' \
    --exclude '.vercel' \
    --exclude 'artifacts' \
    "${excludes[@]}" \
    "${src}/" "${OMNICORE_ROOT}/"
else
  log "rsync missing; copying without deleting stale files"
  tar -C "${src}" \
    --exclude '.git' \
    --exclude 'node_modules' \
    --exclude '.vercel' \
    --exclude 'artifacts' \
    -cf - . | tar -C "${OMNICORE_ROOT}" -xf -
fi

if [[ -d "${preserve_dir}" ]]; then
  cp -a "${preserve_dir}/." "${OMNICORE_ROOT}/"
  rm -rf "${preserve_dir}"
fi

find "${OMNICORE_ROOT}/scripts" -type f -name '*.sh' -exec chmod +x {} +
log "restored execute bit on scripts/*.sh"

MODE="$(pick_mode)"
log "rebuilding (${MODE})"
if [[ "${MODE}" == "docker" ]]; then
  command -v docker >/dev/null 2>&1 || die "docker is required for OMNICORE_MODE=docker"
  docker compose -f "${OMNICORE_COMPOSE_FILE}" --project-directory "${OMNICORE_COMPOSE_DIR}" build console
  docker compose -f "${OMNICORE_COMPOSE_FILE}" --project-directory "${OMNICORE_COMPOSE_DIR}" up -d --force-recreate --no-deps console
else
  (cd "${OMNICORE_ROOT}" && npm ci --no-audit --no-fund && npm run build)
  if command -v systemctl >/dev/null 2>&1 && systemctl cat omnicore.service >/dev/null 2>&1; then
    systemctl restart omnicore
  elif [[ -f "${OMNICORE_PIDFILE}" ]]; then
    kill "$(cat "${OMNICORE_PIDFILE}")" 2>/dev/null || true
    rm -f "${OMNICORE_PIDFILE}"
  fi
fi
log "rotate complete"
