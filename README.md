# ⚡ FlowDo — Gamified Todo, ready for AWS ECS + ECR

A cooler take on the classic `node-todo-cicd` repo you shared
(Node.js + Express + EJS, port 8000, in-memory list, Node 12, DockerHub,
and Terraform that only ran a container on your laptop).

**FlowDo keeps the same stack and spirit, but adds:**

| Original | FlowDo |
| --- | --- |
| Plain text todos, in-memory only | Priorities, categories, due dates, search & filters |
| No feedback when you finish | XP + levels (High 30 / Medium 20 / Low 10 XP), overdue flags, progress stats |
| Old green EJS page, form reloads | Dark gradient UI, no page reloads, live stats bar |
| `test.js` tested `2 + 3 = 5` | Real API tests with Mocha + Supertest (`npm test`) |
| Node 12, root user, no healthcheck | Node 20 multi-stage Dockerfile, non-root user, `/health` |
| Terraform = local Docker provider | **Real AWS Terraform: ECR + ECS Fargate + ALB + VPC** |
| Jenkins → DockerHub → `docker compose` | Jenkins → **ECR → ECS**, plus a GitHub Actions workflow |

## What it looks like

- **Dashboard:** total / done / pending / overdue, completion %, XP bar and level
- **Missions:** add a task with category (Work / AWS Study / Personal / Health),
  priority and due date. Tick it off → XP. Edit / delete inline.
- **API:** `GET /api/tasks`, `POST /api/tasks`, `PATCH /api/tasks/:id/toggle`,
  `PUT /api/tasks/:id`, `DELETE /api/tasks/:id`, `GET /api/stats`, `GET /health`

```
Browser → ALB (port 80) → ECS Fargate task (FlowDo :8000, /health)
                              ↑ image from ECR (flowdo:latest)
                              ↑ CloudWatch Logs (/ecs/flowdo)
```

## Run it locally (2 minutes)

```bash
npm install
npm test          # real API tests
npm start         # http://localhost:8000
```

Or with Docker (Docker required — not installed on this machine, so the
image was not built here; build it on your laptop / CI):

```bash
docker compose up --build
# http://localhost:8000
```

Tasks are saved to `data/tasks.json`, so they survive a restart locally.
On Fargate the filesystem is ephemeral — for real persistence, swap
`lib/store.js` for DynamoDB (a `tasks` table with `id` as the key is a
drop-in replacement for the load/save functions).

## Deploy to AWS — ECS + ECR (the full path)

Prerequisites: AWS CLI v2, Docker, Terraform ≥ 1.5, an AWS account.
Default region is `ap-south-1` (Mumbai) — change `var.aws_region` in
`terraform/variables.tf` if you want another region.

```bash
# 1. Create the infrastructure (ECR, VPC, ALB, ECS cluster/service)
#    First run creates the service with a placeholder image, so the
#    service will show tasks failing until step 2 — that's expected.
cd terraform
terraform init
terraform apply

# 2. Build the image and push it to ECR
cd ..
./scripts/push-to-ecr.sh latest

# 3. Roll it out (or just run everything in one go)
./scripts/deploy.sh latest

# 4. Open the URL Terraform prints:
terraform -chdir=terraform output app_url
```

Or do all of it in one command: `./scripts/deploy.sh latest`

**Clean up when you're done** (Fargate + ALB cost ~$25–35/month if left running):

```bash
terraform -chdir=terraform destroy
```

### CI/CD

- **Jenkins:** `Jenkinsfile` — install → test → build → push to ECR → 
  `aws ecs update-service --force-new-deployment`. Needs a Jenkins
  credential called `aws-creds` and the `ECS_CLUSTER` / `ECS_SERVICE`
  parameters.
- **GitHub Actions:** `.github/workflows/deploy-ecs.yml` — same flow on
  every push to `main`. Needs the `AWS_ACCESS_KEY_ID` /
  `AWS_SECRET_ACCESS_KEY` secrets and `AWS_REGION`, `ECS_CLUSTER`,
  `ECS_SERVICE` variables.

## Project structure

```
app.js                  Express app + JSON API + /health
lib/store.js            JSON-file task store, XP / level maths
views/index.ejs         Dashboard page (server-rendered shell)
public/style.css        Dark gradient UI
public/app.js           Fetch-based front-end (no reloads)
test/app.test.js         Mocha + Supertest API tests
Dockerfile              Node 20 multi-stage, non-root, HEALTHCHECK
docker-compose.yaml     Local run with a named volume
terraform/              ECR, VPC, ALB, ECS Fargate, IAM, CloudWatch
scripts/push-to-ecr.sh  Build + push to ECR
scripts/deploy.sh       Terraform + push + ECS rollout
Jenkinsfile             Jenkins → ECR → ECS pipeline
.github/workflows/      GitHub Actions → ECR → ECS pipeline
```

## What changed vs. the repo you shared

- `app.js`: was a string list in memory; now tasks are objects with
  `id, title, category, priority, dueDate, done, xp, createdAt, completedAt`
  and a proper REST API. The old `POST /todo/add/` form route still works.
- `Dockerfile`: Node 12 → Node 20, tests no longer run inside the build,
  non-root user, healthcheck.
- `terraform/main.tf`: was a local Docker provider; now real AWS
  (ECR, ECS, ALB, VPC, IAM, logs).
- `docker-compose.yaml`: was a pre-built DockerHub image; now builds
  locally with a persistent volume.
- `test.js`: dummy maths tests → API tests that create, toggle, edit,
  search and delete a real task.
- Kept from the original: Express + EJS, port 8000, `sanitizer`-style
  escaping (now via `esc()` in the front-end + trimmed input), and the
  Jenkins + SonarQube idea (`sonar-project.properties`).
