# Intent: Infrastructure Provisioning

## What

Provision the AWS resources that the blog application depends on for content
storage: a private S3 bucket and a minimal IAM user scoped exclusively to that
bucket. All infrastructure is expressed as Terraform code that lives in the
`terraform/` directory and can be applied in a single `terraform apply`.

## Why

The blog stores Markdown files in S3 (see `intent.md`). Before any content can
be uploaded or served, the bucket must exist, access must be blocked from the
public internet, and the application must have credentials with the smallest
possible set of permissions. Doing this through Terraform rather than
click-ops means the setup is reproducible, version-controlled, and auditable.

## Scope

Only two AWS resources are managed here:

1. An S3 bucket — private, versioned, server-side encrypted, all public access
   blocked.
2. An IAM user — no console login, no AWS-managed policies. One inline policy
   allows `s3:GetObject`, `s3:PutObject`, and `s3:DeleteObject` on
   `posts/*` keys in that bucket only.

## What is explicitly NOT managed here

- **Neon Postgres** — both the dev and test databases are already running and
  are managed manually. Terraform does not touch them.
- **Vercel** — hosting is optional to manage via Terraform; it is out of scope
  for this phase.

## Auth decision rationale

The blog uses Lucia Auth (sessions in Postgres) for the admin UI and a static
`API_KEY` environment variable for `/api/v1/*` endpoints. AWS Cognito is not
used. Cognito is a user-pool service designed for end-user authentication at
scale. This blog has a single admin, sessions are already handled by Lucia, and
adding Cognito would introduce unnecessary IAM complexity, cost, and a managed
dependency for no gain. The IAM user created here provides credentials for the
application to talk to S3 — it is not an auth layer for humans.

## State management

Terraform state is stored locally for now (`terraform.tfstate` in the
`terraform/` directory, gitignored). The `terraform/` directory already
includes `*.tfstate` in `.gitignore` (see spec 01). A remote backend (S3 or
Terraform Cloud) can be added later without changing the resource definitions.
