resource "aws_cloudwatch_log_group" "connectors" {
  name              = "/nap/${var.environment}/connectors"
  retention_in_days = var.environment == "production" ? 90 : 30
}

data "aws_vpc" "selected" {
  id = var.vpc_id
}

resource "aws_ecs_cluster" "connectors" {
  name = "nap-${var.environment}-connectors"

  setting {
    name  = "containerInsights"
    value = "enabled"
  }
}

resource "aws_security_group" "connector_alb" {
  name        = "nap-${var.environment}-connector-alb"
  description = "TLS ingress for the Nap connector gateway"
  vpc_id      = var.vpc_id

  ingress {
    description = "Public HTTPS"
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

resource "aws_security_group" "connector_tasks" {
  name        = "nap-${var.environment}-connector-tasks"
  description = "Private Nap connector tasks"
  vpc_id      = var.vpc_id

  ingress {
    description     = "Gateway traffic from the load balancer"
    from_port       = 3000
    to_port         = 3000
    protocol        = "tcp"
    security_groups = [aws_security_group.connector_alb.id]
  }

  egress {
    description = "DNS over UDP"
    from_port   = 53
    to_port     = 53
    protocol    = "udp"
    cidr_blocks = [data.aws_vpc.selected.cidr_block]
  }

  egress {
    description = "DNS over TCP"
    from_port   = 53
    to_port     = 53
    protocol    = "tcp"
    cidr_blocks = [data.aws_vpc.selected.cidr_block]
  }

  egress {
    description = "Provider and AWS HTTPS APIs"
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  egress {
    description = "Private connector Redis"
    from_port   = 6379
    to_port     = 6379
    protocol    = "tcp"
    cidr_blocks = [data.aws_vpc.selected.cidr_block]
  }
}

resource "aws_lb" "connectors" {
  name                       = "nap-${var.environment}-connectors"
  internal                   = false
  load_balancer_type         = "application"
  security_groups            = [aws_security_group.connector_alb.id]
  subnets                    = var.public_subnet_ids
  drop_invalid_header_fields = true
  enable_deletion_protection = var.environment == "production"
}

resource "aws_lb_target_group" "connectors" {
  name        = "nap-${var.environment}-connectors"
  port        = 3000
  protocol    = "HTTP"
  target_type = "ip"
  vpc_id      = var.vpc_id

  health_check {
    enabled             = true
    path                = "/v1/connectors/health"
    matcher             = "200"
    healthy_threshold   = 2
    unhealthy_threshold = 3
    timeout             = 5
    interval            = 30
  }
}

resource "aws_lb_listener" "connectors" {
  load_balancer_arn = aws_lb.connectors.arn
  port              = 443
  protocol          = "HTTPS"
  certificate_arn   = var.connector_certificate_arn
  ssl_policy        = "ELBSecurityPolicy-TLS13-1-2-2021-06"

  default_action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.connectors.arn
  }
}

data "aws_iam_policy_document" "ecs_assume_role" {
  statement {
    actions = ["sts:AssumeRole"]

    principals {
      type        = "Service"
      identifiers = ["ecs-tasks.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "connector_execution" {
  name               = "nap-${var.environment}-connector-execution"
  assume_role_policy = data.aws_iam_policy_document.ecs_assume_role.json
}

resource "aws_iam_role_policy_attachment" "connector_execution" {
  role       = aws_iam_role.connector_execution.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy"
}

resource "aws_iam_role_policy" "connector_execution_secrets" {
  name = "deployment-secrets"
  role = aws_iam_role.connector_execution.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect   = "Allow"
      Action   = ["secretsmanager:GetSecretValue"]
      Resource = [var.supabase_service_role_secret_arn, var.application_secret_arn]
    }]
  })
}

resource "aws_iam_role" "connector_task" {
  name               = "nap-${var.environment}-connector-task"
  assume_role_policy = data.aws_iam_policy_document.ecs_assume_role.json
}

resource "aws_iam_role_policy" "connector_task" {
  name = "connector-runtime"
  role = aws_iam_role.connector_task.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect   = "Allow"
        Action   = ["kms:Decrypt", "kms:GenerateDataKey"]
        Resource = [aws_kms_key.connector_credentials.arn]
      },
      {
        Effect   = "Allow"
        Action   = ["secretsmanager:GetSecretValue"]
        Resource = concat([var.application_secret_arn], var.provider_secret_arns)
      },
      {
        Effect   = "Allow"
        Action   = ["sqs:DeleteMessage", "sqs:GetQueueAttributes", "sqs:ReceiveMessage", "sqs:SendMessage"]
        Resource = [aws_sqs_queue.connector_jobs.arn]
      },
      {
        Effect   = "Allow"
        Action   = ["s3:GetObject", "s3:GetObjectVersion"]
        Resource = ["${aws_s3_bucket.plugin_bundles.arn}/*"]
      }
    ]
  })
}

resource "aws_ecs_task_definition" "connectors" {
  family                   = "nap-${var.environment}-connectors"
  requires_compatibilities = ["FARGATE"]
  network_mode             = "awsvpc"
  cpu                      = var.connector_cpu
  memory                   = var.connector_memory
  execution_role_arn       = aws_iam_role.connector_execution.arn
  task_role_arn            = aws_iam_role.connector_task.arn

  volume {
    name = "tmp"
  }

  container_definitions = jsonencode([{
    name      = "connectors"
    image     = var.connector_image
    essential = true
    portMappings = [{
      containerPort = 3000
      hostPort      = 3000
      protocol      = "tcp"
    }]
    environment = [
      { name = "NEXT_PUBLIC_SUPABASE_URL", value = var.supabase_url },
      { name = "CONNECTOR_KMS_KEY_ID", value = aws_kms_key.connector_credentials.arn },
      { name = "CONNECTOR_QUEUE_URL", value = aws_sqs_queue.connector_jobs.url },
      { name = "PLUGIN_BUNDLE_BUCKET", value = aws_s3_bucket.plugin_bundles.bucket },
      { name = "CONNECTOR_REDIS_HOST", value = aws_elasticache_serverless_cache.connectors.endpoint[0].address },
      { name = "CONNECTOR_REDIS_PORT", value = tostring(aws_elasticache_serverless_cache.connectors.endpoint[0].port) },
      { name = "NAP_CONNECTOR_DOMAIN", value = var.connector_domain }
    ]
    secrets = [
      { name = "SUPABASE_SERVICE_ROLE_KEY", valueFrom = var.supabase_service_role_secret_arn },
      { name = "CLI_AUTH_JWT_SECRET", valueFrom = "${var.application_secret_arn}:CLI_AUTH_JWT_SECRET::" },
      { name = "NEXT_PUBLIC_SUPABASE_ANON_KEY", valueFrom = "${var.application_secret_arn}:NEXT_PUBLIC_SUPABASE_ANON_KEY::" }
    ]
    readonlyRootFilesystem = true
    mountPoints = [{
      sourceVolume  = "tmp"
      containerPath = "/tmp"
      readOnly      = false
    }]
    linuxParameters = {
      initProcessEnabled = true
    }
    logConfiguration = {
      logDriver = "awslogs"
      options = {
        awslogs-group         = aws_cloudwatch_log_group.connectors.name
        awslogs-region        = var.aws_region
        awslogs-stream-prefix = "gateway"
      }
    }
  }])
}

resource "aws_ecs_service" "connectors" {
  name                              = "nap-${var.environment}-connectors"
  cluster                           = aws_ecs_cluster.connectors.id
  task_definition                   = aws_ecs_task_definition.connectors.arn
  desired_count                     = var.connector_desired_count
  launch_type                       = "FARGATE"
  health_check_grace_period_seconds = 60
  enable_execute_command            = false

  network_configuration {
    subnets          = var.private_subnet_ids
    security_groups  = [aws_security_group.connector_tasks.id]
    assign_public_ip = false
  }

  load_balancer {
    target_group_arn = aws_lb_target_group.connectors.arn
    container_name   = "connectors"
    container_port   = 3000
  }

  depends_on = [aws_lb_listener.connectors]
}

resource "aws_appautoscaling_target" "connectors" {
  max_capacity       = max(var.connector_desired_count, 10)
  min_capacity       = var.connector_desired_count
  resource_id        = "service/${aws_ecs_cluster.connectors.name}/${aws_ecs_service.connectors.name}"
  scalable_dimension = "ecs:service:DesiredCount"
  service_namespace  = "ecs"
}

resource "aws_appautoscaling_policy" "connector_cpu" {
  name               = "nap-${var.environment}-connector-cpu"
  policy_type        = "TargetTrackingScaling"
  resource_id        = aws_appautoscaling_target.connectors.resource_id
  scalable_dimension = aws_appautoscaling_target.connectors.scalable_dimension
  service_namespace  = aws_appautoscaling_target.connectors.service_namespace

  target_tracking_scaling_policy_configuration {
    predefined_metric_specification {
      predefined_metric_type = "ECSServiceAverageCPUUtilization"
    }
    target_value       = 60
    scale_in_cooldown  = 120
    scale_out_cooldown = 60
  }
}
