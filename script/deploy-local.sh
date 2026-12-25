#!/usr/bin/env bash
set -euo pipefail

set -a
if [ -f .env ]; then
  source .env
fi
set +a

export COMPOSE_PROJECT_NAME="${COMPOSE_PROJECT_NAME:-inertia-staging}"
TAG="$(git rev-parse HEAD)-local-$(date -u +%Y%m%dT%H%M%S)"
export INERTIA_BACKEND_IMAGE="${REPOSITORY}/inertia-backend:${TAG}"
export INERTIA_WEB_IMAGE="${REPOSITORY}/inertia-web:${TAG}"

docker --context default build --platform linux/amd64 -f inertia-async-server/dockerfile -t "$INERTIA_BACKEND_IMAGE" --target prod .
docker --context default build --platform linux/amd64 -f inertia-web/dockerfile -t "$INERTIA_WEB_IMAGE" --target prod .

aws sso login

docker --context default push "$INERTIA_BACKEND_IMAGE"
docker --context default push "$INERTIA_WEB_IMAGE"

docker --context "$DOCKER_CONTEXT" compose -f ./docker-compose.prod.yml pull
docker --context "$DOCKER_CONTEXT" compose -f ./docker-compose.prod.yml up -d --remove-orphans
docker --context "$DOCKER_CONTEXT" image prune -af

echo "Deployed ${TAG} to ${COMPOSE_PROJECT_NAME}."
if [ "$COMPOSE_PROJECT_NAME" = inertia ]; then
  echo "Production no longer matches deploy/prod.env until the next Deploy workflow run."
fi
