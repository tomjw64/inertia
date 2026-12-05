#!/usr/bin/env bash
set -euo pipefail

set -a
if [ -f .env ]; then
  source .env
fi
source deploy/prod.env
set +a

if [ -z "${DOCKER_CONTEXT:-}" ]; then
  echo "Set DOCKER_CONTEXT to the Docker context of the deploy server." >&2
  exit 1
fi

export INERTIA_BACKEND_IMAGE="${REPOSITORY}/inertia-backend:${TAG}"
export INERTIA_WEB_IMAGE="${REPOSITORY}/inertia-web:${TAG}"

aws sso login

docker compose -f ./docker-compose.prod.yml pull
docker compose -f ./docker-compose.prod.yml up -d --remove-orphans
docker image prune -af
