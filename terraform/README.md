# Terraform Infrastructure

Provisions AWS resources for the eternal-braid blog:

- **S3 bucket** — private, versioned, AES256-encrypted storage for Markdown posts
- **IAM user** — minimal credentials scoped to `s3:GetObject`, `s3:PutObject`, `s3:DeleteObject` on `posts/*` only
- **IAM access key** — programmatic credentials for the SvelteKit backend

No other cloud resources are managed here. Neon Postgres and Vercel hosting are
provisioned separately (Neon via their dashboard, Vercel via git push).

---

## Prerequisites

- **Terraform >= 1.6** — [install](https://developer.hashicorp.com/terraform/install)
- **AWS CLI** configured with credentials that have permission to manage S3
  buckets and IAM users (`AdministratorAccess` or a scoped equivalent)
  — [install](https://docs.aws.amazon.com/cli/latest/userguide/install-cliv2.html)

Verify both are ready:

```bash
terraform version   # must print >= 1.6.x
aws sts get-caller-identity   # must return your account ID
```

---

## Quick start

```bash
# 1. Move into the terraform directory
cd terraform

# 2. Initialize providers (downloads hashicorp/aws ~> 5.0)
terraform init

# 3. Copy the example vars file and fill in your bucket name
cp example.tfvars terraform.tfvars
# Edit terraform.tfvars — set bucket_name to something globally unique,
# e.g. "eternal-braid-posts-yourname"

# 4. Preview the plan (8 resources: 5 S3 + 3 IAM)
terraform plan

# 5. Apply when the plan looks correct
terraform apply
```

Terraform will prompt for confirmation before creating resources. Type `yes`
to proceed.

---

## Capturing outputs

After `terraform apply` completes, the secret access key is printed once.
**Copy it immediately** — it cannot be retrieved from Terraform state later
without re-running `terraform apply`.

Capture all outputs at once:

```bash
terraform output -json
```

Populate your project `.env` file with the four AWS variables:

```bash
AWS_ACCESS_KEY_ID=<iam_access_key_id>
AWS_SECRET_ACCESS_KEY=<iam_secret_access_key>
AWS_REGION=us-east-1
S3_BUCKET_NAME=<bucket_name>
```

The `iam_secret_access_key` output is marked `sensitive = true` and will show
as `(sensitive value)` in normal output. Use `-raw` to get the plain value:

```bash
terraform output -raw iam_secret_access_key
```

---

## Smoke tests (run after apply)

Use the AWS CLI to verify resources are correct before wiring up the
application.

```bash
# Confirm the bucket exists
aws s3 ls | grep <bucket_name>

# Confirm public access block (all four values must be true)
aws s3api get-public-access-block --bucket <bucket_name>

# Confirm versioning is Enabled
aws s3api get-bucket-versioning --bucket <bucket_name>

# Confirm default encryption is AES256
aws s3api get-bucket-encryption --bucket <bucket_name>

# Confirm IAM user exists and has no login profile
aws iam get-user --user-name <iam_user_name>
aws iam get-login-profile --user-name <iam_user_name>  # must return NoSuchEntity

# Test credentials — use the key pair from terraform output
export AWS_ACCESS_KEY_ID=<iam_access_key_id>
export AWS_SECRET_ACCESS_KEY=<iam_secret_access_key>

# Write a test object under posts/
aws s3 cp /dev/stdin "s3://<bucket_name>/posts/smoke-test.md" <<< "# smoke test"

# Read it back
aws s3 cp "s3://<bucket_name>/posts/smoke-test.md" -

# Delete it
aws s3 rm "s3://<bucket_name>/posts/smoke-test.md"

# Verify bucket root is denied (must return AccessDenied)
aws s3 ls "s3://<bucket_name>/"
```

---

## Destroying infrastructure

```bash
terraform destroy
```

This permanently deletes the S3 bucket (and all objects inside it) and the
IAM user. There is no undo. Run `terraform plan -destroy` first to review
what will be removed.

The IAM user has an access key attached. Terraform will error on destroy if
the key exists — this is intentional (safety rail). Delete the key first if
you want a clean destroy:

```bash
aws iam delete-access-key \
  --user-name <iam_user_name> \
  --access-key-id <iam_access_key_id>
terraform destroy
```
