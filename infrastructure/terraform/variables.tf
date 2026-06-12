variable "aws_region" {
  description = "AWS region for the Nap connector platform."
  type        = string
}

variable "environment" {
  description = "Deployment environment name."
  type        = string

  validation {
    condition     = contains(["staging", "production"], var.environment)
    error_message = "Environment must be staging or production."
  }
}

variable "vpc_id" {
  description = "Existing Nap VPC ID."
  type        = string
}

variable "private_subnet_ids" {
  description = "At least two private subnet IDs used by ECS and Redis."
  type        = list(string)

  validation {
    condition     = length(var.private_subnet_ids) >= 2
    error_message = "At least two private subnets are required."
  }
}

variable "connector_image" {
  description = "Immutable connector gateway container image reference."
  type        = string
}

variable "connector_domain" {
  description = "Public API hostname, for example connectors.nap-code.com."
  type        = string
}

variable "supabase_url" {
  description = "Supabase project URL."
  type        = string
}

variable "supabase_service_role_secret_arn" {
  description = "Secrets Manager ARN containing the Supabase service role key."
  type        = string
  sensitive   = true
}
