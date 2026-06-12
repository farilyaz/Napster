resource "aws_security_group" "connector_redis" {
  name        = "nap-${var.environment}-connector-redis"
  description = "Redis access from Nap connector tasks"
  vpc_id      = var.vpc_id

  ingress {
    description     = "Redis from connector tasks"
    from_port       = 6379
    to_port         = 6379
    protocol        = "tcp"
    security_groups = [aws_security_group.connector_tasks.id]
  }
}

resource "aws_elasticache_serverless_cache" "connectors" {
  engine               = "redis"
  name                 = "nap-${var.environment}-connectors"
  description          = "Nap connector OAuth state, locks, cache, and rate limits"
  security_group_ids   = [aws_security_group.connector_redis.id]
  subnet_ids           = var.private_subnet_ids
  snapshot_retention_limit = var.environment == "production" ? 7 : 1

  cache_usage_limits {
    data_storage {
      maximum = var.environment == "production" ? 20 : 5
      unit    = "GB"
    }

    ecpu_per_second {
      maximum = var.environment == "production" ? 10000 : 2000
    }
  }
}
