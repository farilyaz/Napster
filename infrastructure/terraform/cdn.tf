resource "aws_cloudfront_origin_access_control" "plugin_bundles" {
  name                              = "nap-${var.environment}-plugin-bundles"
  description                       = "Private access to signed Nap plugin bundles"
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}

resource "aws_cloudfront_public_key" "plugin_bundles" {
  name        = "nap-${var.environment}-plugin-bundles"
  comment     = "Nap signed plugin bundle URL verification"
  encoded_key = var.cloudfront_bundle_public_key_pem
}

resource "aws_cloudfront_key_group" "plugin_bundles" {
  name    = "nap-${var.environment}-plugin-bundles"
  comment = "Trusted Nap plugin bundle signing keys"
  items   = [aws_cloudfront_public_key.plugin_bundles.id]
}

resource "aws_cloudfront_distribution" "plugin_bundles" {
  enabled         = true
  is_ipv6_enabled = true
  comment         = "Private signed Nap plugin bundle delivery"
  price_class     = "PriceClass_100"

  origin {
    domain_name              = aws_s3_bucket.plugin_bundles.bucket_regional_domain_name
    origin_id                = "plugin-bundles"
    origin_access_control_id = aws_cloudfront_origin_access_control.plugin_bundles.id
  }

  default_cache_behavior {
    target_origin_id       = "plugin-bundles"
    viewer_protocol_policy = "https-only"
    allowed_methods        = ["GET", "HEAD", "OPTIONS"]
    cached_methods         = ["GET", "HEAD", "OPTIONS"]
    compress               = true
    cache_policy_id        = "658327ea-f89d-4fab-a63d-7e88639e58f6"
    trusted_key_groups     = [aws_cloudfront_key_group.plugin_bundles.id]
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  viewer_certificate {
    cloudfront_default_certificate = true
    minimum_protocol_version       = "TLSv1.2_2021"
  }
}

data "aws_iam_policy_document" "plugin_bundle_bucket" {
  statement {
    sid       = "CloudFrontReadOnly"
    actions   = ["s3:GetObject"]
    resources = ["${aws_s3_bucket.plugin_bundles.arn}/*"]

    principals {
      type        = "Service"
      identifiers = ["cloudfront.amazonaws.com"]
    }

    condition {
      test     = "StringEquals"
      variable = "AWS:SourceArn"
      values   = [aws_cloudfront_distribution.plugin_bundles.arn]
    }
  }
}

resource "aws_s3_bucket_policy" "plugin_bundles" {
  bucket = aws_s3_bucket.plugin_bundles.id
  policy = data.aws_iam_policy_document.plugin_bundle_bucket.json
}
