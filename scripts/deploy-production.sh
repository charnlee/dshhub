#!/usr/bin/env bash
set -Eeuo pipefail

project_dir="${DSHHUB_PROJECT_DIR:-/opt/dshhub}"
env_file="${DSHHUB_ENV_FILE:-${project_dir}/.env.production}"
state_dir="${DSHHUB_DEPLOY_STATE_DIR:-/var/lib/dshhub}"
revision="${1:-origin/main}"

cd "${project_dir}"
test -f "${env_file}"
test -f compose.production.yaml
git diff --quiet
git diff --cached --quiet
git fetch --prune origin

target_revision="$(git rev-parse --verify "${revision}^{commit}")"
current_revision="$(git rev-parse HEAD)"
mkdir -p "${state_dir}"
printf '%s\n' "${current_revision}" >"${state_dir}/previous-revision"

git checkout --detach "${target_revision}"

if ! docker compose --env-file "${env_file}" -f compose.production.yaml build; then
  git checkout --detach "${current_revision}"
  exit 1
fi

docker compose --env-file "${env_file}" -f compose.production.yaml up -d --remove-orphans
DSHHUB_PROJECT_DIR="${project_dir}" DSHHUB_ENV_FILE="${env_file}" \
  DSHHUB_HEALTH_RETRIES=12 DSHHUB_HEALTH_RETRY_DELAY_SECONDS=5 \
  "${project_dir}/scripts/healthcheck-production.sh"

printf '%s\n' "${target_revision}" >"${state_dir}/current-revision"
echo "DSH Hub deployed at ${target_revision}. Previous revision: ${current_revision}."
