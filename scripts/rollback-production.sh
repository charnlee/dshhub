#!/usr/bin/env bash
set -Eeuo pipefail

state_dir="${DSHHUB_DEPLOY_STATE_DIR:-/var/lib/dshhub}"
previous_file="${state_dir}/previous-revision"

if [[ ! -s "${previous_file}" ]]; then
  echo "No previous deployed revision is recorded." >&2
  exit 1
fi

previous_revision="$(<"${previous_file}")"
exec "${DSHHUB_PROJECT_DIR:-/opt/dshhub}/scripts/deploy-production.sh" \
  "${previous_revision}"
