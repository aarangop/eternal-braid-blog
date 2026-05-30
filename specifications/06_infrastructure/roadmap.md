# Roadmap: Infrastructure Provisioning

Steps must be completed in order. Each step's "done when" criteria must be
satisfied before moving to the next.

---

## Step 1 — Provider and backend configuration

Write `terraform/providers.tf` declaring the AWS provider pinned to `~> 5.0`
and the `required_terraform` version constraint (`>= 1.6`). No remote backend
block; state remains local.

**Done when:**
- `terraform init` completes without error
- `terraform validate` reports "Success! The configuration is valid."
- `terraform/providers.tf` is the only file in `terraform/` with a `terraform`
  or `provider` block

---

## Step 2 — Input variables

Write `terraform/variables.tf` declaring the three input variables:
`aws_region`, `bucket_name`, and `environment`.

**Done when:**
- All three variables exist with correct types, descriptions, and default
  values as specified in `contract.md`
- `terraform validate` still passes

---

## Step 3 — S3 bucket

Write `terraform/s3.tf` with the bucket resource and all supporting resources
(ownership controls, public access block, versioning, server-side encryption).

**Done when:**
- `terraform plan` shows four resources to create related to S3 (bucket,
  ownership controls, public access block, server-side encryption config;
  versioning is a resource or inline block depending on provider version)
- No `acl` argument is present on `aws_s3_bucket` (ACLs disabled via
  ownership controls)
- `terraform validate` passes

---

## Step 4 — IAM user and access key

Write `terraform/iam.tf` with the IAM user, access key, and inline policy.

**Done when:**
- `terraform plan` shows three new resources: `aws_iam_user`,
  `aws_iam_access_key`, `aws_iam_user_policy`
- The inline policy document restricts actions to
  `["s3:GetObject","s3:PutObject","s3:DeleteObject"]` on
  `arn:aws:s3:::${bucket_name}/posts/*` only
- No `aws_iam_user_login_profile` resource exists (no console access)
- `terraform validate` passes

---

## Step 5 — Outputs

Write `terraform/outputs.tf` declaring all five output values specified in
`contract.md`. Mark `iam_secret_access_key` as `sensitive = true`.

**Done when:**
- `terraform plan` lists all five outputs
- Running `terraform output iam_secret_access_key` requires the `-json` or
  explicit output flag and is masked in plain `terraform output`
- `terraform validate` passes

---

## Step 6 — Apply and validate

Apply the configuration against real AWS credentials and verify resources exist.

**Done when:**
- `terraform apply` completes with zero errors
- S3 bucket exists in AWS console / `aws s3 ls` with the correct name
- Public access block shows all four settings as `true` in AWS console
- Versioning is `Enabled` on the bucket
- Default encryption is `AES256`
- IAM user exists with name matching `var.bucket_name` pattern
- The access key ID matches the output of `terraform output iam_access_key_id`
- The IAM user has no attached managed policies and no console login profile
- The inline policy JSON matches the contract exactly
- The app's `.env` is updated with `AWS_ACCESS_KEY_ID`,
  `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`, and `S3_BUCKET_NAME` from outputs
- `.env.example` documents all four S3-related variables

---

## Step 7 — Smoke test

Manually verify that the credentials work by uploading and retrieving a test
file using the AWS CLI or the project's S3 helper.

**Done when:**
- `aws s3 cp test.md s3://<bucket>/posts/test.md` succeeds with the IAM
  user's credentials
- `aws s3 cp s3://<bucket>/posts/test.md -` returns the file contents
- `aws s3 rm s3://<bucket>/posts/test.md` succeeds
- An attempt to access any key outside `posts/*` (e.g. `aws s3 ls s3://<bucket>/`)
  using the same credentials returns an `AccessDenied` error
