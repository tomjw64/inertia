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

TAG=${TAG:-latest}
export INERTIA_BACKEND_IMAGE="${REPOSITORY}/inertia-backend:${TAG}"
export INERTIA_WEB_IMAGE="${REPOSITORY}/inertia-web:${TAG}"

aws ecr get-login-password | docker login --username AWS --password-stdin ${REPOSITORY}

docker compose -f ./docker-compose.prod.yml pull
docker compose -f ./docker-compose.prod.yml up -d --remove-orphans
docker image prune -f
