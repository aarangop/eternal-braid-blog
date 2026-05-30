resource "aws_iam_user" "blog_s3" {
  name = "${var.bucket_name}-s3-user"

  tags = {
    Environment = var.environment
    ManagedBy   = "terraform"
  }
}

resource "aws_iam_access_key" "blog_s3" {
  user = aws_iam_user.blog_s3.name
}

resource "aws_iam_user_policy" "blog_s3" {
  name = "blog-s3-access"
  user = aws_iam_user.blog_s3.name

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "s3:GetObject",
          "s3:PutObject",
          "s3:DeleteObject"
        ]
        Resource = "arn:aws:s3:::${var.bucket_name}/posts/*"
      }
    ]
  })
}
