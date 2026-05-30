# Roadmap: Python CLI Tool

## Step 1 — Project scaffold and configuration

Set up the `cli/` directory at the repo root with `pyproject.toml`, dependencies, and configuration loading.

**Done when:**
- `cli/` directory exists with `pyproject.toml` declaring all dependencies
- `cli/config.py` loads `DATABASE_URL`, `S3_BUCKET_NAME`, and `AWS_REGION` from environment variables and/or `.cli-config` file, with clear error messages for missing required values
- `cli/__main__.py` entry point exists and prints help text when invoked with `python -m cli --help`
- `pip install -e ./cli` installs the package and registers the `posts` command

---

## Step 2 — Database client module

Implement the raw SQL Postgres connection and helper functions using `psycopg`.

**Done when:**
- `cli/db.py` opens a connection from `DATABASE_URL` and exposes a `get_connection()` context manager
- All five commands' required SQL queries are implemented as typed functions
- All DB functions are unit-testable with a mocked connection

---

## Step 3 — S3 client module

Implement S3 upload, download (not needed for CLI), and delete using `boto3`.

**Done when:**
- `cli/s3.py` exposes `upload_post(slug: str, content: bytes, bucket: str, region: str) -> str` (returns the S3 key)
- `cli/s3.py` exposes `delete_post(slug: str, bucket: str) -> None`
- Functions use key pattern `posts/{slug}.md`
- All S3 functions are unit-testable with a mocked boto3 client

---

## Step 4 — Frontmatter parser

Implement YAML frontmatter extraction from Markdown file content.

**Done when:**
- `cli/frontmatter.py` exposes `parse(content: str) -> tuple[dict, str]` returning `(frontmatter_dict, body_without_frontmatter)`
- Handles files with and without frontmatter
- Validates required fields: `title` must be present
- Returns defaults: `description=None`, `tags=[]`, `published=False`
- Raises `ValueError` with a clear message if frontmatter YAML is malformed or `title` is missing

---

## Step 5 — `posts upsert` command

Implement the upload-and-sync command.

**Done when:**
- `posts upsert <file.md>` reads the file, extracts slug from filename, parses frontmatter, uploads to S3, and upserts the `posts` row
- If the post is new: creates `post_stats` row with views=0, likes=0
- Syncs tags: removes old tag associations, creates missing tags, inserts new associations
- Prints a summary line: `Upserted: <slug> (published=<true|false>)`
- Returns exit code 0 on success
- Returns exit code 1 with an error message for: file not found, missing title, S3 error, DB error

---

## Step 6 — `posts delete` command

Implement the remove-from-S3-and-DB command.

**Done when:**
- `posts delete <slug>` deletes the S3 object at `posts/{slug}.md` and deletes the `posts` row (cascades to `post_stats` and `post_tags`)
- Prints: `Deleted: <slug>`
- Returns exit code 1 with "Post not found" if the slug does not exist in the DB
- Returns exit code 1 if the S3 delete fails (but logs the error; DB row was already gone if S3 fails after DB delete — the command does S3 first, then DB)

---

## Step 7 — `posts list` command

Implement the tabular post listing command.

**Done when:**
- `posts list` queries the `posts` table and prints a formatted table with columns: slug, title, published, created_at
- `posts list --drafts-only` shows only unpublished posts
- `posts list --published-only` shows only published posts
- Table is human-readable in the terminal (using `rich` or plain aligned text)
- Returns exit code 0 with an empty table (and a "No posts found" message) when no posts match

---

## Step 8 — `posts publish` and `posts unpublish` commands

Implement the toggle-published-state commands.

**Done when:**
- `posts publish <slug>` sets `published=true` and updates `updated_at` in the DB
- `posts unpublish <slug>` sets `published=false` and updates `updated_at`
- Both print: `<slug>: published=<true|false>`
- Both return exit code 1 with "Post not found: <slug>" if the slug does not exist
- Both are idempotent (publishing an already-published post succeeds silently)

---

## Step 9 — Unit tests (red → green)

Write and pass unit tests for config, frontmatter, db helpers, and s3 helpers with mocked external dependencies.

**Done when:**
- All unit tests in `cli/tests/unit/` pass
- No real DB or S3 calls made in unit test suite
- Coverage >= 90% for `config.py`, `frontmatter.py`, `db.py`, and `s3.py`

---

## Step 10 — Integration tests (red → green)

Write and pass integration tests against a real test database and a real (or localstack) S3 bucket.

**Done when:**
- All integration tests in `cli/tests/integration/` pass against `TEST_DATABASE_URL`
- S3 tests run against localstack if `LOCALSTACK_ENDPOINT` is set, otherwise the real bucket
- Each command has at least one happy-path and one error-path integration test
- Tests clean up after themselves (delete rows and S3 objects they create)
