output "ecr_repository_url" {
  description = "Push your Docker image here"
  value       = aws_ecr_repository.app.repository_url
}

output "app_url" {
  description = "Open this in a browser once the ECS service is healthy"
  value       = "http://${aws_lb.app.dns_name}"
}

output "ecs_cluster" {
  value = aws_ecs_cluster.main.name
}

output "ecs_service" {
  value = aws_ecs_service.app.name
}
