output "bucket_name" {
  description = "Name of the S3 bucket for blog posts"
  value       = aws_s3_bucket.blog_posts.bucket
}

output "bucket_arn" {
  description = "ARN of the S3 bucket"
  value       = aws_s3_bucket.blog_posts.arn
}

output "iam_user_name" {
  description = "IAM user name for blog S3 access"
  value       = aws_iam_user.blog_s3.name
}

output "iam_access_key_id" {
  description = "AWS access key ID — copy to AWS_ACCESS_KEY_ID in .env"
  value       = aws_iam_access_key.blog_s3.id
}

output "iam_secret_access_key" {
  description = "AWS secret access key — copy to AWS_SECRET_ACCESS_KEY in .env. Shown ONCE."
  value       = aws_iam_access_key.blog_s3.secret
  sensitive   = true
}
