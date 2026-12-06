variable "aws_region" {
  description = "AWS region for ECR + ECS"
  type        = string
  default     = "ap-south-1" # Mumbai — change to your region
}

variable "project" {
  description = "Name prefix for all resources"
  type        = string
  default     = "flowdo"
}

variable "container_port" {
  description = "Port the app listens on (must match app.js / PORT)"
  type        = number
  default     = 8000
}

variable "desired_count" {
  description = "Number of Fargate tasks to run"
  type        = number
  default     = 1
}

variable "cpu" {
  description = "Fargate CPU units (256 = 0.25 vCPU)"
  type        = string
  default     = "256"
}

variable "memory" {
  description = "Fargate memory in MiB"
  type        = string
  default     = "512"
}

variable "image_tag" {
  description = "ECR image tag to deploy"
  type        = string
  default     = "latest"
}
