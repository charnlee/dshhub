#!/usr/bin/env bash
set -Eeuo pipefail

umask 077

project_dir="${DSHHUB_PROJECT_DIR:-/opt/dshhub}"
env_file="${DSHHUB_ENV_FILE:-${project_dir}/.env.production}"
backup_dir="${DSHHUB_BACKUP_DIR:-/var/backups/dshhub}"
retention_days="${DSHHUB_BACKUP_RETENTION_DAYS:-14}"
compose_file="${project_dir}/compose.production.yaml"

mkdir -p "${backup_dir}"
exec 9>"${backup_dir}/.backup.lock"
if ! flock -n 9; then
  echo "A DSH Hub backup is already running." >&2
  exit 0
fi

timestamp="$(date -u +%Y%m%dT%H%M%SZ)"
temporary="${backup_dir}/.${timestamp}.dump.partial"
backup="${backup_dir}/dshhub-${timestamp}.dump"

cleanup() {
  rm -f "${temporary}"
}
trap cleanup EXIT

docker compose \
  --project-directory "${project_dir}" \
  --env-file "${env_file}" \
  -f "${compose_file}" \
  exec -T postgres pg_dump -U dshhub -d dshhub -Fc >"${temporary}"

test -s "${temporary}"
docker compose \
  --project-directory "${project_dir}" \
  --env-file "${env_file}" \
  -f "${compose_file}" \
  exec -T postgres pg_restore --list <"${temporary}" >/dev/null

mv "${temporary}" "${backup}"
sha256sum "${backup}" >"${backup}.sha256"

find "${backup_dir}" -type f \
  \( -name 'dshhub-*.dump' -o -name 'dshhub-*.dump.sha256' \) \
  -mtime "+${retention_days}" -delete

echo "Verified PostgreSQL backup created: ${backup}"
