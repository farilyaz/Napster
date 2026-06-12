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

variable "public_subnet_ids" {
  description = "At least two public subnet IDs used by the connector load balancer."
  type        = list(string)

  validation {
    condition     = length(var.public_subnet_ids) >= 2
    error_message = "At least two public subnets are required."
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

variable "connector_certificate_arn" {
  description = "ACM certificate ARN covering the connector domain."
  type        = string
}

variable "connector_cpu" {
  description = "Fargate CPU units per connector task."
  type        = number
  default     = 512
}

variable "connector_memory" {
  description = "Fargate memory in MiB per connector task."
  type        = number
  default     = 1024
}

variable "connector_desired_count" {
  description = "Steady-state connector task count."
  type        = number
  default     = 2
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

variable "application_secret_arn" {
  description = "Secrets Manager ARN containing CLI_AUTH_JWT_SECRET and NEXT_PUBLIC_SUPABASE_ANON_KEY JSON fields."
  type        = string
  sensitive   = true
}

variable "provider_secret_arns" {
  description = "Nap-owned provider OAuth secret ARNs readable by connector tasks."
  type        = list(string)
  default     = []
  sensitive   = true
}

variable "cloudfront_bundle_public_key_pem" {
  description = "PEM-encoded public key used to verify signed CloudFront bundle URLs."
  type        = string
}
