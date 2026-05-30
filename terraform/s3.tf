resource "aws_s3_bucket" "blog_posts" {
  bucket = var.bucket_name

  tags = {
    Name        = var.bucket_name
    Environment = var.environment
    ManagedBy   = "terraform"
  }
}

resource "aws_s3_bucket_ownership_controls" "blog_posts" {
  bucket = aws_s3_bucket.blog_posts.id

  rule {
    object_ownership = "BucketOwnerEnforced"
  }
}

resource "aws_s3_bucket_public_access_block" "blog_posts" {
  bucket = aws_s3_bucket.blog_posts.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true

  depends_on = [aws_s3_bucket_ownership_controls.blog_posts]
}

resource "aws_s3_bucket_versioning" "blog_posts" {
  bucket = aws_s3_bucket.blog_posts.id

  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "blog_posts" {
  bucket = aws_s3_bucket.blog_posts.id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}
