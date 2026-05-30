# Tasks: Infrastructure Provisioning

## Note on test-writer phase

**The test-writer phase is skipped for this specification.**

Reason: This spec produces only Terraform HCL files. There is no application
code (no TypeScript, no Svelte, no SvelteKit routes) and no database schema
changes. Terraform configurations are validated and exercised through the
Terraform toolchain itself:

- `terraform validate` — syntax and type-checking (equivalent to TypeScript
  compile)
- `terraform plan` — dry-run that surfaces logic errors before any resource
  is created
- `terraform apply` — the real integration test: AWS either accepts or rejects
  the configuration

Writing Vitest or Playwright tests for a two-resource Terraform configuration
would require a full AWS mock (e.g. LocalStack) and would test the Terraform
provider's behaviour rather than the project's own code. The cost-to-value
ratio is poor for a personal project at this scale.

The executor agent goes directly to writing `.tf` files. The auditor agent
validates against the operational checks listed in `contract.md` rather than
an automated test suite.

---

## Phase: Implementation (executor)

### Step 1 — Provider and backend configuration

- [ ] Create `terraform/providers.tf` with `required_version = ">= 1.6"`, AWS
      provider `~> 5.0`, and `provider "aws" { region = var.aws_region }`
- [ ] Run `terraform init` and confirm it succeeds
- [ ] Run `terraform validate` and confirm "Success! The configuration is valid."

### Step 2 — Input variables

- [ ] Create `terraform/variables.tf` with `aws_region` (default "us-east-1"),
      `bucket_name` (no default, required), and `environment`
      (default "production")
- [ ] Run `terraform validate` and confirm it still passes

### Step 3 — S3 bucket

- [ ] Create `terraform/s3.tf` with `aws_s3_bucket.blog_posts`
- [ ] Add `aws_s3_bucket_ownership_controls.blog_posts` with
      `object_ownership = "BucketOwnerEnforced"`
- [ ] Add `aws_s3_bucket_public_access_block.blog_posts` with all four
      settings set to `true`
- [ ] Add `aws_s3_bucket_versioning.blog_posts` with `status = "Enabled"`
- [ ] Add `aws_s3_bucket_server_side_encryption_configuration.blog_posts`
      with `sse_algorithm = "AES256"`
- [ ] Run `terraform validate` and confirm it passes
- [ ] Run `terraform plan -var="bucket_name=<name>"` and confirm plan shows
      the correct S3 resources with no unexpected changes

### Step 4 — IAM user and access key

- [ ] Create `terraform/iam.tf` with `aws_iam_user.blog_s3`
      (name = `"${var.bucket_name}-s3-user"`, no login profile)
- [ ] Add `aws_iam_access_key.blog_s3` for that user
- [ ] Add `aws_iam_user_policy.blog_s3` with inline policy scoped to
      `s3:GetObject`, `s3:PutObject`, `s3:DeleteObject` on
      `arn:aws:s3:::${var.bucket_name}/posts/*` only
- [ ] Run `terraform validate` and confirm it passes
- [ ] Run `terraform plan -var="bucket_name=<name>"` and confirm plan shows
      the three IAM resources

### Step 5 — Outputs

- [ ] Create `terraform/outputs.tf` with the five outputs from `contract.md`
- [ ] Confirm `iam_secret_access_key` has `sensitive = true`
- [ ] Run `terraform validate` and confirm it passes
- [ ] Run `terraform plan -var="bucket_name=<name>"` and confirm all five
      outputs appear in the plan output

### Step 6 — Update `terraform/README.md`

- [ ] Replace the placeholder content (written in spec 01) with actual usage
      instructions covering:
      - Prerequisites (Terraform >= 1.6, AWS CLI configured)
      - `terraform init`
      - Creating `terraform.tfvars` with `bucket_name`
      - `terraform plan` / `terraform apply`
      - Capturing outputs into `.env`
      - `terraform destroy` warning

### Step 7 — Update `.env.example`

- [ ] Uncomment and document the four AWS variables (`AWS_ACCESS_KEY_ID`,
      `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`, `S3_BUCKET_NAME`) as described
      in `contract.md`

---

## Phase: Validation (auditor)

- [ ] Run `terraform validate` — must report success
- [ ] Run `terraform plan` — must show exactly the resources specified in
      `contract.md`, no extras
- [ ] Run `terraform apply` against real AWS credentials
- [ ] Verify S3 bucket exists: `aws s3 ls | grep <bucket_name>`
- [ ] Verify public access block: all four settings are `true`
- [ ] Verify versioning is `Enabled`
- [ ] Verify default encryption is `AES256` (SSE-S3)
- [ ] Verify IAM user exists and has no console login profile
- [ ] Verify inline policy matches contract (exact actions and resource ARN)
- [ ] Verify credentials work: upload `posts/test.md` using the IAM
      access key
- [ ] Verify credentials work: download `posts/test.md` using the IAM
      access key
- [ ] Verify credentials work: delete `posts/test.md` using the IAM
      access key
- [ ] Verify credentials are denied: `aws s3 ls s3://<bucket>/` returns
      `AccessDenied` with the IAM access key
- [ ] Update `.env` with all four AWS variables from `terraform output`
- [ ] Write `specifications/06_infrastructure/audit.md` with verdict
