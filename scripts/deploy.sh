#!/usr/bin/env bash
# Full deploy: Terraform (ECR + ECS + ALB) → build & push image → roll out.
# Usage:  ./scripts/deploy.sh [tag]
# Needs:  aws cli v2, docker, terraform. Run from the repo root.
set -euo pipefail
TAG="${1:-latest}"
REGION="${AWS_REGION:-ap-south-1}"

cd "$(dirname "$0")/.."

echo "== 1/3 Terraform =="
cd terraform
terraform init
terraform apply -auto-approve -var "aws_region=${REGION}" -var "image_tag=${TAG}"
ECR_URL="$(terraform output -raw ecr_repository_url)"
cd ..

echo "== 2/3 Build & push =="
./scripts/push-to-ecr.sh "$TAG"

echo "== 3/3 Roll out new task =="
CLUSTER="$(cd terraform && terraform output -raw ecs_cluster)"
SERVICE="$(cd terraform && terraform output -raw ecs_service)"
aws ecs update-service --cluster "$CLUSTER" --service "$SERVICE" \
  --force-new-deployment --region "$REGION" >/dev/null

echo "✅ Deployed. App URL:"
(cd terraform && terraform output -raw app_url)
