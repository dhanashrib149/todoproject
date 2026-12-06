#!/usr/bin/env bash
# Build the image and push it to ECR.
# Usage:  AWS_REGION=ap-south-1 ./scripts/push-to-ecr.sh [tag]
# Needs:  aws cli v2 logged in, and `terraform apply` already run once
#         (so the ECR repo exists).
set -euo pipefail
REGION="${AWS_REGION:-ap-south-1}"
TAG="${1:-latest}"
ACCOUNT_ID="$(aws sts get-caller-identity --query Account --output text)"
REPO="flowdo"
ECR_URL="${ACCOUNT_ID}.dkr.ecr.${REGION}.amazonaws.com/${REPO}"

echo "→ Logging in to ECR (${REGION})"
aws ecr get-login-password --region "$REGION" \
  | docker login --username AWS --password-stdin "${ACCOUNT_ID}.dkr.ecr.${REGION}.amazonaws.com"

echo "→ Building flowdo:${TAG}"
docker build -t "flowdo:${TAG}" .
docker tag "flowdo:${TAG}" "${ECR_URL}:${TAG}"

echo "→ Pushing ${ECR_URL}:${TAG}"
docker push "${ECR_URL}:${TAG}"
echo "✅ Done. Image: ${ECR_URL}:${TAG}"
