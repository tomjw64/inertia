#!/usr/bin/env bash
set -euo pipefail

set -a
if [ -f .env ]; then
  source .env
fi
set +a

if [ -z "${DOCKER_CONTEXT:-}" ]; then
  echo "Set DOCKER_CONTEXT to the Docker context of the deploy server." >&2
  exit 1
fi
deploy_context="$DOCKER_CONTEXT"
unset DOCKER_CONTEXT

TAG="$(git rev-parse HEAD)-local-$(date -u +%Y%m%dT%H%M%S)"
export INERTIA_BACKEND_IMAGE="${REPOSITORY}/inertia-backend:${TAG}"
export INERTIA_WEB_IMAGE="${REPOSITORY}/inertia-web:${TAG}"

docker build --platform linux/amd64 -f inertia-async-server/dockerfile -t "$INERTIA_BACKEND_IMAGE" --target prod .
docker build --platform linux/amd64 -f inertia-web/dockerfile -t "$INERTIA_WEB_IMAGE" --target prod .

aws sso login

docker push "$INERTIA_BACKEND_IMAGE"
docker push "$INERTIA_WEB_IMAGE"

docker --context "$deploy_context" compose -f ./docker-compose.prod.yml pull
docker --context "$deploy_context" compose -f ./docker-compose.prod.yml up -d --remove-orphans
docker --context "$deploy_context" image prune -af

echo "Deployed ${TAG}. Production no longer matches deploy/prod.env until the next Deploy workflow run."
