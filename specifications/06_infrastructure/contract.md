# Contract: Infrastructure Provisioning

## Overview

All files live in `terraform/`. There are no application code changes and no
database schema changes in this spec. The test-writer phase is skipped — see
`tasks.md` for rationale.

---

## Terraform version constraint

File: `terraform/providers.tf`

```hcl
terraform {
  required_version = ">= 1.6"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

provider "aws" {
  region = var.aws_region
}
```

**Constraints:**
- Terraform CLI version must be `>= 1.6`
- AWS provider pinned to `~> 5.0` (any 5.x patch/minor release, no 6.x)
- No `backend` block — state is local

---

## Variables

File: `terraform/variables.tf`

| Name         | Type     | Default        | Description                                        |
|--------------|----------|----------------|----------------------------------------------------|
| `aws_region` | `string` | `"us-east-1"`  | AWS region where resources are provisioned         |
| `bucket_name`| `string` | (required)     | Globally unique S3 bucket name for blog posts      |
| `environment`| `string` | `"production"` | Deployment environment; used as a resource tag     |

```hcl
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
```

**Constraints:**
- `bucket_name` has no default — the operator must supply it via
  `terraform.tfvars` or `-var`
- No validation block required for `bucket_name` (keep the spec minimal)

---

## S3 bucket

File: `terraform/s3.tf`

### Resource: `aws_s3_bucket`

```hcl
resource "aws_s3_bucket" "blog_posts" {
  bucket = var.bucket_name

  tags = {
    Name        = var.bucket_name
    Environment = var.environment
    ManagedBy   = "terraform"
  }
}
```

**Constraints:**
- No `acl` argument — ACLs are disabled via `aws_s3_bucket_ownership_controls`
- Bucket name comes from `var.bucket_name`

### Resource: `aws_s3_bucket_ownership_controls`

```hcl
resource "aws_s3_bucket_ownership_controls" "blog_posts" {
  bucket = aws_s3_bucket.blog_posts.id

  rule {
    object_ownership = "BucketOwnerEnforced"
  }
}
```

**Constraints:**
- `object_ownership` must be `"BucketOwnerEnforced"` — this disables ACLs
  entirely, which is the current AWS best practice

### Resource: `aws_s3_bucket_public_access_block`

```hcl
resource "aws_s3_bucket_public_access_block" "blog_posts" {
  bucket = aws_s3_bucket.blog_posts.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}
```

**Constraints:**
- All four settings must be `true`
- Must depend on `aws_s3_bucket_ownership_controls` (add explicit
  `depends_on` if provider does not infer it)

### Resource: `aws_s3_bucket_versioning`

```hcl
resource "aws_s3_bucket_versioning" "blog_posts" {
  bucket = aws_s3_bucket.blog_posts.id

  versioning_configuration {
    status = "Enabled"
  }
}
```

**Constraints:**
- Status must be `"Enabled"`, not `"Suspended"`

### Resource: `aws_s3_bucket_server_side_encryption_configuration`

```hcl
resource "aws_s3_bucket_server_side_encryption_configuration" "blog_posts" {
  bucket = aws_s3_bucket.blog_posts.id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}
```

**Constraints:**
- Algorithm is `"AES256"` (SSE-S3). AWS KMS (`"aws:kms"`) is not used — it
  adds cost and key-management complexity for no benefit at this scale.

---

## IAM user and policy

File: `terraform/iam.tf`

### Resource: `aws_iam_user`

```hcl
resource "aws_iam_user" "blog_s3" {
  name = "${var.bucket_name}-s3-user"

  tags = {
    Environment = var.environment
    ManagedBy   = "terraform"
  }
}
```

**Constraints:**
- No `force_destroy` — default (`false`) is acceptable; if the user has an
  access key, Terraform will error on destroy, which is a useful safety rail
- No `aws_iam_user_login_profile` resource — this user must never have AWS
  console access

### Resource: `aws_iam_access_key`

```hcl
resource "aws_iam_access_key" "blog_s3" {
  user = aws_iam_user.blog_s3.name
}
```

**Constraints:**
- One access key only
- The secret is exposed as an output marked `sensitive = true`; it is
  visible exactly once at `terraform apply` time and must be saved immediately

### Resource: `aws_iam_user_policy` (inline policy)

```hcl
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
```

**Constraints:**
- Inline policy (not a managed policy) — simpler, no policy ARN to track
- `Resource` must be scoped to `posts/*` keys only, not the bucket root
- `Action` list is exactly `["s3:GetObject","s3:PutObject","s3:DeleteObject"]`
  — no `s3:ListBucket`, no `s3:*`
- No `aws_iam_user_policies_exclusive` resource — the inline policy above is
  the only mechanism used

---

## Outputs

File: `terraform/outputs.tf`

| Output name              | Source                                          | Sensitive |
|--------------------------|-------------------------------------------------|-----------|
| `bucket_name`            | `aws_s3_bucket.blog_posts.bucket`               | false     |
| `bucket_arn`             | `aws_s3_bucket.blog_posts.arn`                  | false     |
| `iam_user_name`          | `aws_iam_user.blog_s3.name`                     | false     |
| `iam_access_key_id`      | `aws_iam_access_key.blog_s3.id`                 | false     |
| `iam_secret_access_key`  | `aws_iam_access_key.blog_s3.secret`             | true      |

```hcl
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
```

**Constraints:**
- `iam_secret_access_key` must have `sensitive = true`; Terraform will redact
  it from plan/apply output and from `terraform output` unless `-json` or
  `-raw` is used
- After `terraform apply`, run `terraform output -json` to capture all values,
  then store them in `.env` immediately

---

## `.env` variables populated from outputs

After apply, the following variables must be set in the project's `.env` file:

```bash
AWS_ACCESS_KEY_ID=<iam_access_key_id output>
AWS_SECRET_ACCESS_KEY=<iam_secret_access_key output>
AWS_REGION=<value of var.aws_region>
S3_BUCKET_NAME=<bucket_name output>
```

These are already referenced in `src/lib/s3.ts` (see spec 03).

---

## `.env.example` additions

The following lines must be added to `.env.example` (uncommenting the stubs
placed there by spec 01):

```bash
# AWS S3 (provisioned via terraform/s3.tf and terraform/iam.tf)
AWS_ACCESS_KEY_ID=AKIA...
AWS_SECRET_ACCESS_KEY=...
AWS_REGION=us-east-1
S3_BUCKET_NAME=your-blog-bucket
```

---

## Files created / modified

| File                    | Action   | Notes                                     |
|-------------------------|----------|-------------------------------------------|
| `terraform/providers.tf`| Create   | Provider pin + version constraint         |
| `terraform/variables.tf`| Create   | 3 input variables                         |
| `terraform/s3.tf`       | Create   | Bucket + ownership + access block + versioning + encryption |
| `terraform/iam.tf`      | Create   | IAM user + access key + inline policy     |
| `terraform/outputs.tf`  | Create   | 5 outputs                                 |
| `.env.example`          | Modify   | Uncomment and document AWS vars           |
| `terraform/README.md`   | Modify   | Replace placeholder with usage instructions |

No changes to `src/`, no new npm packages, no Drizzle schema changes.

---

## Security notes

- The IAM user has no console login. If an access key is compromised, an
  attacker can only read, write, or delete objects under `posts/` in this
  specific bucket — they cannot access any other AWS resource.
- `iam_secret_access_key` is never stored in Terraform state in plain text
  when using remote backends that support encryption, but with local state it
  is stored in `terraform.tfstate`. The `*.tfstate` pattern is already
  gitignored by spec 01's `.gitignore`.
- Do not run `terraform output -json` and pipe the result into a committed
  file. Copy the values manually into `.env`.

---

## Test specifications

The test-writer phase is skipped for this specification. See `tasks.md` for
the full rationale.

The validation for this spec is operational rather than automated:

| Check                                     | Tool                    | Pass condition                                              |
|-------------------------------------------|-------------------------|-------------------------------------------------------------|
| Configuration is syntactically valid      | `terraform validate`    | "Success! The configuration is valid."                      |
| Plan matches contract resource count      | `terraform plan`        | 8 resources to add (5 S3/IAM + 0 changes + 0 destroys)     |
| Bucket exists after apply                 | `aws s3 ls`             | Bucket name appears in listing                             |
| Public access block all-true              | AWS console / CLI       | All four settings are `true`                               |
| Versioning enabled                        | AWS console / CLI       | Status is `Enabled`                                        |
| Encryption AES256                         | AWS console / CLI       | Default encryption shows `SSE-S3`                          |
| IAM user exists, no console access        | AWS console / CLI       | User present; no login profile                             |
| Inline policy matches contract            | AWS console / CLI       | Exact action list and resource ARN                         |
| Credentials can write to `posts/*`        | `aws s3 cp` with key    | Upload succeeds                                            |
| Credentials can read from `posts/*`       | `aws s3 cp` with key    | Download succeeds                                          |
| Credentials can delete from `posts/*`     | `aws s3 rm` with key    | Delete succeeds                                            |
| Credentials denied outside `posts/*`      | `aws s3 ls` with key    | Returns `AccessDenied`                                     |
