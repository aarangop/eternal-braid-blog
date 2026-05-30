variable "aws_region" {
  description = "AWS region where resources are provisioned"
  type        = string
  default     = "us-east-1"
}

variable "bucket_name" {
  description = "Globally unique S3 bucket name for blog Markdown posts"
  type        = string
}

variable "environment" {
  description = "Deployment environment (e.g. production, staging)"
  type        = string
  default     = "production"
}

variable "aws_profile" {
  description = "AWS CLI profile to use for authentication (leave empty to use default profile or env vars)"
  type        = string
  default     = ""
}
