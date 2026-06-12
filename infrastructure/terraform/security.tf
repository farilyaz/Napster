resource "aws_kms_key" "connector_credentials" {
  description             = "Nap connector credential envelope encryption"
  deletion_window_in_days = 30
  enable_key_rotation     = true
}

resource "aws_kms_alias" "connector_credentials" {
  name          = "alias/nap-${var.environment}-connector-credentials"
  target_key_id = aws_kms_key.connector_credentials.key_id
}

resource "aws_kms_key" "plugin_bundles" {
  description             = "Nap signed plugin bundle storage"
  deletion_window_in_days = 30
  enable_key_rotation     = true
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid       = "AccountAdministration"
        Effect    = "Allow"
        Principal = { AWS = "arn:aws:iam::${data.aws_caller_identity.current.account_id}:root" }
        Action    = "kms:*"
        Resource  = "*"
      },
      {
        Sid       = "CloudFrontBundleDelivery"
        Effect    = "Allow"
        Principal = { Service = "cloudfront.amazonaws.com" }
        Action    = ["kms:Decrypt", "kms:DescribeKey"]
        Resource  = "*"
        Condition = {
          StringEquals = { "AWS:SourceAccount" = data.aws_caller_identity.current.account_id }
          ArnLike      = { "AWS:SourceArn" = "arn:aws:cloudfront::${data.aws_caller_identity.current.account_id}:distribution/*" }
        }
      }
    ]
  })
}

resource "aws_kms_alias" "plugin_bundles" {
  name          = "alias/nap-${var.environment}-plugin-bundles"
  target_key_id = aws_kms_key.plugin_bundles.key_id
}

resource "aws_s3_bucket" "plugin_bundles" {
  bucket = "nap-${var.environment}-${data.aws_caller_identity.current.account_id}-plugin-bundles"
}

resource "aws_s3_bucket_public_access_block" "plugin_bundles" {
  bucket = aws_s3_bucket.plugin_bundles.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_versioning" "plugin_bundles" {
  bucket = aws_s3_bucket.plugin_bundles.id

  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "plugin_bundles" {
  bucket = aws_s3_bucket.plugin_bundles.id

  rule {
    apply_server_side_encryption_by_default {
      kms_master_key_id = aws_kms_key.plugin_bundles.arn
      sse_algorithm     = "aws:kms"
    }
    bucket_key_enabled = true
  }
}

resource "aws_sqs_queue" "connector_dead_letter" {
  name                              = "nap-${var.environment}-connector-dead-letter"
  kms_master_key_id                 = "alias/aws/sqs"
  message_retention_seconds         = 1209600
  kms_data_key_reuse_period_seconds = 300
}

resource "aws_sqs_queue" "connector_jobs" {
  name                              = "nap-${var.environment}-connector-jobs"
  kms_master_key_id                 = "alias/aws/sqs"
  visibility_timeout_seconds        = 120
  message_retention_seconds         = 345600
  kms_data_key_reuse_period_seconds = 300
  redrive_policy = jsonencode({
    deadLetterTargetArn = aws_sqs_queue.connector_dead_letter.arn
    maxReceiveCount     = 5
  })
}
data "aws_caller_identity" "current" {}
