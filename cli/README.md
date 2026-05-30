# eternal-braid CLI

A Python CLI for managing eternal-braid blog posts via direct Postgres and S3 access.

## Installation

```bash
pip install -e ".[dev]"
```

## Usage

```bash
eb --help
eb upsert post.md
eb delete my-post-slug
eb list
eb publish my-post-slug
eb unpublish my-post-slug
```

## Configuration

Copy the project root `.env` file or export these environment variables:

```bash
DATABASE_URL=postgresql://user:password@host/dbname?sslmode=require
S3_BUCKET_NAME=my-blog-bucket
AWS_REGION=us-east-1
```
