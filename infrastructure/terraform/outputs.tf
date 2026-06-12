output "connector_kms_key_arn" {
  value = aws_kms_key.connector_credentials.arn
}

output "bundle_bucket_name" {
  value = aws_s3_bucket.plugin_bundles.bucket
}

output "connector_queue_url" {
  value = aws_sqs_queue.connector_jobs.url
}

output "connector_load_balancer_dns" {
  value = aws_lb.connectors.dns_name
}

output "connector_redis_endpoint" {
  value = aws_elasticache_serverless_cache.connectors.endpoint[0].address
}

output "plugin_bundle_distribution_domain" {
  value = aws_cloudfront_distribution.plugin_bundles.domain_name
}
