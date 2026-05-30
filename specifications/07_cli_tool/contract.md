# Contract: Python CLI Tool

**References:**
- Spec 02_database_setup for the Postgres schema (posts, post_stats, tags, post_tags tables)
- intent.md for this spec (why Python, direct DB/S3, local-only)

---

## Project Structure

```
cli/
├── pyproject.toml              # Package manifest and dependencies
├── cli/
│   ├── __init__.py
│   ├── __main__.py             # Entry point: `python -m cli`
│   ├── main.py                 # Typer app and command registration
│   ├── config.py               # Configuration via pydantic-settings
│   ├── db.py                   # Postgres helpers (psycopg3)
│   ├── s3.py                   # S3 helpers (boto3)
│   └── frontmatter.py          # YAML frontmatter parsing and validation
└── tests/
    ├── unit/
    │   ├── test_config.py
    │   ├── test_frontmatter.py
    │   ├── test_db.py
    │   └── test_s3.py
    └── integration/
        ├── test_upsert.py
        ├── test_delete.py
        ├── test_list.py
        └── test_publish.py
```

---

## Dependencies

### `pyproject.toml`

```toml
[build-system]
requires = ["hatchling"]
build-backend = "hatchling.build"

[project]
name = "eternal-braid-cli"
version = "0.1.0"
requires-python = ">=3.11"
dependencies = [
    "typer>=0.12.0",
    "boto3>=1.34.0",
    "psycopg[binary]>=3.1.0",
    "pydantic>=2.0",
    "pydantic-settings>=2.0",
    "python-frontmatter>=1.0.0",
    "rich>=13.0.0",
]

[project.optional-dependencies]
dev = [
    "pytest>=8.0.0",
    "pytest-cov>=5.0.0",
    "moto[s3]>=5.0.0",
]

[project.scripts]
posts = "cli.main:app"
```

**Rationale for each dependency:**
- `typer`: CLI framework with type-annotated commands and auto-generated help
- `boto3`: AWS SDK for S3 operations
- `psycopg[binary]`: PostgreSQL driver (v3), `[binary]` for precompiled libpq. **No SQLAlchemy** — all DB access is raw psycopg with explicit SQL.
- `pydantic>=2.0`: Data model validation for `Frontmatter`, `PostRow`, `PostListRow`
- `pydantic-settings>=2.0`: Configuration loading from env vars and `.env` file; replaces `python-dotenv`
- `python-frontmatter`: Parses the `---` YAML frontmatter block and returns the document body; wraps PyYAML internally, no need to depend on PyYAML directly
- `rich`: Terminal table rendering for `posts list`
- `moto[s3]`: Mock AWS services for unit tests (dev dependency)

---

## Configuration

### File: `cli/config.py`

```python
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str
    s3_bucket_name: str
    aws_region: str = "us-east-1"

def load_settings() -> Settings:
    """
    Load configuration using pydantic-settings.

    Resolution order (pydantic-settings default):
    1. Environment variables already set in the shell
    2. .env file in the current directory (if it exists)

    Returns:
        Settings instance with all required values.

    Raises:
        SystemExit(1): If DATABASE_URL or S3_BUCKET_NAME are not set,
                       printing a clear error message.
    """
    ...
```

**Specification:**
- Instantiates `Settings()` inside a `try/except ValidationError` block
- On `ValidationError`: iterates the errors to find missing fields, prints a message per missing field:
  - `"Error: DATABASE_URL is not set. Add it to .env or export it."` for `database_url`
  - `"Error: S3_BUCKET_NAME is not set."` for `s3_bucket_name`
  - Then calls `sys.exit(1)`
- `aws_region` defaults to `"us-east-1"` with no warning; override with `AWS_REGION` env var or `.env` entry
- No `.cli-config` file — the single `.env` file (standard for this project) is sufficient
- Env vars always win over `.env` entries (pydantic-settings default behaviour)

**Example `.env` file (project root):**
```ini
DATABASE_URL=postgresql://user:password@host/dbname?sslmode=require
S3_BUCKET_NAME=my-blog-bucket
AWS_REGION=us-east-1
```

The CLI shares the same `.env` file used by the SvelteKit dev server. No separate config file is needed.

---

## Frontmatter Parser

### File: `cli/frontmatter.py`

```python
import re
import frontmatter as pyfrontmatter
from pydantic import BaseModel, field_validator

SLUG_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")

class Frontmatter(BaseModel):
    slug: str
    title: str
    description: str
    tags: list[str] = []
    published: bool = False

    @field_validator("slug")
    @classmethod
    def slug_must_be_url_safe(cls, v: str) -> str:
        if not SLUG_RE.match(v):
            raise ValueError(
                f"Invalid slug '{v}': must match ^[a-z0-9]+(?:-[a-z0-9]+)*$"
            )
        return v

    @field_validator("title", "description")
    @classmethod
    def must_be_non_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("must be a non-empty string")
        return v

    @field_validator("tags", mode="before")
    @classmethod
    def coerce_tags_to_strings(cls, v: object) -> list[str]:
        if v is None:
            return []
        return [str(item) for item in v]

def parse(content: str) -> tuple[Frontmatter, str]:
    """
    Extract and validate YAML frontmatter from a Markdown string.

    Uses the `python-frontmatter` library to split the content; validates
    the extracted metadata with the Frontmatter Pydantic model.

    Args:
        content: Full file content including the frontmatter block.

    Returns:
        A tuple of (Frontmatter, body) where body is the Markdown text
        after the closing "---", with leading/trailing whitespace stripped.

    Raises:
        ValueError: If the frontmatter YAML is malformed (wraps pyyaml error).
        ValueError: If any required field (slug, title, description) is
                    missing or fails validation.
    """
    ...
```

**Specification:**
- Uses `pyfrontmatter.loads(content)` to parse; if the file has no frontmatter block, `python-frontmatter` returns an empty metadata dict — validation will then raise `ValueError` for missing required fields
- `pyfrontmatter.loads` raises `yaml.YAMLError` for malformed YAML; catch and re-raise as `ValueError(f"Malformed frontmatter: {e}")`
- `slug` field: **required**, no default. Comes from the frontmatter `slug:` key, not from the filename. Validated against `^[a-z0-9]+(?:-[a-z0-9]+)*$`
- `title` field: required, must be non-empty string
- `description` field: required, must be non-empty string
- `tags` field: optional, defaults to `[]`; non-string items coerced to `str`
- `published` field: optional, defaults to `False`; must be a YAML boolean (`true`/`false`)
- Body is the text after the frontmatter block, with leading/trailing whitespace stripped
- The filename is **irrelevant** to the slug — slug is always read from the frontmatter

---

## Database Module

### File: `cli/db.py`

All functions accept a `conn` parameter (a `psycopg.Connection`) so they can be tested with mocked connections.

**Database access uses plain psycopg (psycopg[binary]) only. No SQLAlchemy or other ORM. All queries are written as explicit SQL strings.**

```python
import psycopg
from contextlib import contextmanager
from typing import Generator

@contextmanager
def get_connection(database_url: str) -> Generator[psycopg.Connection, None, None]:
    """Open and yield a psycopg connection, closing it on exit."""
    ...
```

#### Function: `upsert_post`

```python
from pydantic import BaseModel
from datetime import datetime

class PostRow(BaseModel):
    id: str           # UUID as string
    slug: str
    title: str
    description: str | None
    s3_key: str
    published: bool
    created_at: datetime
    updated_at: datetime

def upsert_post(
    conn: psycopg.Connection,
    slug: str,
    title: str,
    description: str | None,
    s3_key: str,
    published: bool,
) -> tuple[PostRow, bool]:
    """
    Insert or update a posts row.

    Uses INSERT ... ON CONFLICT (slug) DO UPDATE SET ...

    Returns:
        (PostRow, is_new) where is_new=True if the row was inserted.
    """
    ...
```

**SQL (exact):**
```sql
INSERT INTO posts (slug, title, description, s3_key, published, updated_at)
VALUES (%s, %s, %s, %s, %s, NOW())
ON CONFLICT (slug) DO UPDATE SET
    title = EXCLUDED.title,
    description = EXCLUDED.description,
    s3_key = EXCLUDED.s3_key,
    published = EXCLUDED.published,
    updated_at = NOW()
RETURNING id, slug, title, description, s3_key, published, created_at, updated_at,
    (xmax = 0) AS is_insert
```

The `(xmax = 0)` trick returns `True` if the row was newly inserted, `False` if it was updated.

#### Function: `ensure_post_stats`

```python
def ensure_post_stats(conn: psycopg.Connection, post_id: str) -> None:
    """
    Insert a post_stats row for post_id if it does not already exist.
    No-op if the row already exists.
    """
    ...
```

**SQL (exact):**
```sql
INSERT INTO post_stats (post_id, views, likes)
VALUES (%s, 0, 0)
ON CONFLICT (post_id) DO NOTHING
```

#### Function: `sync_tags`

```python
def sync_tags(conn: psycopg.Connection, post_id: str, tag_names: list[str]) -> None:
    """
    Replace the tag associations for a post.

    Steps:
    1. Delete all existing post_tags rows for post_id.
    2. For each tag name: INSERT INTO tags (name) ON CONFLICT DO NOTHING, then fetch id.
    3. INSERT INTO post_tags (post_id, tag_id) for each tag.
    """
    ...
```

**SQL (step 1):**
```sql
DELETE FROM post_tags WHERE post_id = %s
```

**SQL (step 2, per tag):**
```sql
INSERT INTO tags (name) VALUES (%s) ON CONFLICT (name) DO NOTHING;
SELECT id FROM tags WHERE name = %s
```

**SQL (step 3, per tag):**
```sql
INSERT INTO post_tags (post_id, tag_id) VALUES (%s, %s) ON CONFLICT DO NOTHING
```

#### Function: `delete_post`

```python
def delete_post(conn: psycopg.Connection, slug: str) -> bool:
    """
    Delete a post by slug.

    Returns True if a row was deleted, False if slug was not found.
    ON DELETE CASCADE handles post_stats and post_tags automatically.
    """
    ...
```

**SQL (exact):**
```sql
DELETE FROM posts WHERE slug = %s RETURNING id
```

Returns `True` if `RETURNING` yields a row, `False` otherwise.

#### Function: `list_posts`

```python
class PostListRow(BaseModel):
    slug: str
    title: str
    published: bool
    created_at: datetime

def list_posts(
    conn: psycopg.Connection,
    drafts_only: bool = False,
    published_only: bool = False,
) -> list[PostListRow]:
    """
    Return all posts ordered by created_at DESC.

    If drafts_only=True, filter to published=false.
    If published_only=True, filter to published=true.
    If both are True, raises ValueError("Cannot use --drafts-only and --published-only together").
    """
    ...
```

**SQL variants:**
```sql
-- No filter
SELECT slug, title, published, created_at FROM posts ORDER BY created_at DESC

-- Drafts only
SELECT slug, title, published, created_at FROM posts WHERE published = false ORDER BY created_at DESC

-- Published only
SELECT slug, title, published, created_at FROM posts WHERE published = true ORDER BY created_at DESC
```

#### Function: `set_published`

```python
def set_published(conn: psycopg.Connection, slug: str, published: bool) -> bool:
    """
    Set published status for a post.

    Returns True if the row was found and updated, False if slug not found.
    """
    ...
```

**SQL (exact):**
```sql
UPDATE posts SET published = %s, updated_at = NOW() WHERE slug = %s RETURNING id
```

---

## S3 Module

### File: `cli/s3.py`

```python
import boto3
from botocore.exceptions import ClientError

def get_s3_client(region: str):
    """
    Return a boto3 S3 client using the default credential chain.
    AWS credentials resolved by boto3 in order:
    1. AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY env vars
    2. ~/.aws/credentials profile
    3. Instance metadata (EC2/ECS)
    """
    return boto3.client("s3", region_name=region)

def upload_post(
    slug: str,
    content: bytes,
    bucket: str,
    region: str,
    s3_client=None,
) -> str:
    """
    Upload Markdown content to S3 at key posts/{slug}.md.

    Args:
        slug: Post slug (used to derive S3 key).
        content: UTF-8 encoded Markdown bytes.
        bucket: S3 bucket name.
        region: AWS region.
        s3_client: Optional pre-built client (for testing).

    Returns:
        The S3 key string: "posts/{slug}.md".

    Raises:
        RuntimeError: Wrapping any botocore.exceptions.ClientError.
    """
    ...

def delete_post(
    slug: str,
    bucket: str,
    region: str,
    s3_client=None,
) -> None:
    """
    Delete the S3 object at posts/{slug}.md.

    Raises:
        RuntimeError: Wrapping any botocore.exceptions.ClientError.
    """
    ...
```

**S3 key pattern:** `posts/{slug}.md`

**Content-Type on upload:** `text/markdown; charset=utf-8`

**Error handling:** `ClientError` from boto3 is caught and re-raised as `RuntimeError(f"S3 error: {e.response['Error']['Message']}")`.

---

## CLI Commands

### File: `cli/main.py`

```python
import typer
app = typer.Typer(name="posts", help="Manage eternal-braid blog posts.")
```

Entry point registered in `pyproject.toml` as `posts = "cli.main:app"`.

---

### Command: `posts upsert`

```
posts upsert FILE
```

**Signature:**
```python
@app.command()
def upsert(
    file: typer.FileText = typer.Argument(..., help="Path to the .md file to upload."),
) -> None:
```

**Behavior:**
1. Load settings via `load_settings()`.
2. Read file content as string.
3. Call `frontmatter.parse(content)` → `(fm, body)`. The `fm.slug` field is the authoritative slug; the filename is irrelevant.
4. Build S3 key: `posts/{fm.slug}.md`.
5. Upload full file content (including frontmatter) to S3 via `s3.upload_post(slug=fm.slug, ...)`.
6. Open DB connection. Call `db.upsert_post(...)`. Call `db.ensure_post_stats(...)`. Call `db.sync_tags(...)`.
7. Print: `Upserted: {fm.slug} (published={fm.published})`

**S3 upload content:** The full original file bytes (frontmatter + body), not just the body. The SvelteKit backend strips frontmatter when rendering.

**Error cases:**
- File not found: typer prints the error automatically since `FILE` is required.
- Malformed frontmatter / missing required field (slug, title, description) / invalid slug: print `Error: {e}` and exit with code 1.
- S3 error: print `Error: {e}` and exit with code 1.
- DB error: print `Error: {e}` and exit with code 1. Note: if S3 succeeded but DB fails, the S3 object remains; the user can retry and the upsert is idempotent.

**Exit codes:** 0 on success, 1 on any error.

---

### Command: `posts delete`

```
posts delete SLUG
```

**Signature:**
```python
@app.command()
def delete(
    slug: str = typer.Argument(..., help="Slug of the post to delete."),
    yes: bool = typer.Option(False, "--yes", "-y", help="Skip confirmation prompt."),
) -> None:
```

**Behavior:**
1. Load settings via `load_settings()`.
2. Unless `--yes`: prompt `"Delete post '{slug}'? [y/N]: "`. If user does not confirm, print `"Aborted."` and exit 0.
3. Delete S3 object via `s3.delete_post(slug, ...)`. If S3 returns a `NoSuchKey` error, continue (object may already be gone).
4. Call `db.delete_post(conn, slug)`. If returns `False`, print `"Error: Post not found: {slug}"` and exit 1.
5. Print: `Deleted: {slug}`

**Exit codes:** 0 on success or aborted, 1 if slug not found in DB or unrecoverable S3 error.

---

### Command: `posts list`

```
posts list [--drafts-only] [--published-only]
```

**Signature:**
```python
@app.command(name="list")
def list_posts(
    drafts_only: bool = typer.Option(False, "--drafts-only", help="Show only unpublished posts."),
    published_only: bool = typer.Option(False, "--published-only", help="Show only published posts."),
) -> None:
```

**Behavior:**
1. Load settings via `load_settings()`.
2. If both `--drafts-only` and `--published-only` are set: print `"Error: Cannot use --drafts-only and --published-only together."` and exit 1.
3. Call `db.list_posts(conn, drafts_only, published_only)`.
4. If empty: print `"No posts found."` and exit 0.
5. Render a `rich.table.Table` with columns: `Slug`, `Title`, `Published`, `Created At`.
   - `Published` column: render as `[green]yes[/green]` or `[red]no[/red]`
   - `Created At` column: format as `YYYY-MM-DD HH:MM UTC`

**Table example:**
```
 Slug               Title                 Published  Created At
 ─────────────────  ───────────────────── ─────────  ─────────────────────
 my-first-post      My First Post         yes        2025-01-15 09:30 UTC
 wip-post           Work in Progress      no         2025-05-20 14:00 UTC
```

**Exit codes:** 0 always.

---

### Command: `posts publish`

```
posts publish SLUG
```

**Signature:**
```python
@app.command()
def publish(
    slug: str = typer.Argument(..., help="Slug of the post to publish."),
) -> None:
```

**Behavior:**
1. Load settings via `load_settings()`.
2. Call `db.set_published(conn, slug, True)`.
3. If returns `False`: print `"Error: Post not found: {slug}"` and exit 1.
4. Print: `{slug}: published=true`

**Exit codes:** 0 on success, 1 if slug not found.

---

### Command: `posts unpublish`

```
posts unpublish SLUG
```

**Signature:**
```python
@app.command()
def unpublish(
    slug: str = typer.Argument(..., help="Slug of the post to unpublish."),
) -> None:
```

**Behavior:**
1. Load settings via `load_settings()`.
2. Call `db.set_published(conn, slug, False)`.
3. If returns `False`: print `"Error: Post not found: {slug}"` and exit 1.
4. Print: `{slug}: published=false`

**Exit codes:** 0 on success, 1 if slug not found.

---

## Error Handling Requirements

| Situation | Module | Behavior |
|-----------|--------|----------|
| `DATABASE_URL` not set | `config.py` | `SystemExit(1)` with clear message |
| `S3_BUCKET_NAME` not set | `config.py` | `SystemExit(1)` with clear message |
| File not found | `main.py` (typer handles) | Typer prints usage error, exit 1 |
| Frontmatter YAML malformed | `frontmatter.py` | Raise `ValueError` |
| `slug` missing or invalid regex | `frontmatter.py` | Raise `ValueError` via Pydantic validation |
| `title` or `description` missing / empty | `frontmatter.py` | Raise `ValueError` via Pydantic validation |
| S3 `ClientError` | `s3.py` | Raise `RuntimeError` with S3 message |
| Post not found in DB (delete) | `db.py` | Return `False`; command exits 1 |
| Post not found in DB (publish/unpublish) | `db.py` | Return `False`; command exits 1 |
| DB connection error | `db.py` | `psycopg.OperationalError` propagates; command catches and exits 1 |
| Both `--drafts-only` and `--published-only` | `main.py` | Print error, exit 1 |

---

## Type Definitions

All models are Pydantic `BaseModel` subclasses, defined in `cli/db.py` and `cli/frontmatter.py`:

```python
# cli/frontmatter.py  (Pydantic BaseModel)
class Frontmatter(BaseModel):
    slug: str          # required; validated against ^[a-z0-9]+(?:-[a-z0-9]+)*$
    title: str         # required; non-empty
    description: str   # required; non-empty
    tags: list[str] = []
    published: bool = False

# cli/config.py  (pydantic-settings BaseSettings)
class Settings(BaseSettings):
    database_url: str
    s3_bucket_name: str
    aws_region: str = "us-east-1"

# cli/db.py  (Pydantic BaseModel)
class PostRow(BaseModel):
    id: str
    slug: str
    title: str
    description: str | None
    s3_key: str
    published: bool
    created_at: datetime
    updated_at: datetime

class PostListRow(BaseModel):
    slug: str
    title: str
    published: bool
    created_at: datetime
```

---

## Test Specifications

### Unit Tests

#### File: `cli/tests/unit/test_config.py`

**Fixtures/Mocks:** `monkeypatch` for env vars; `tmp_path` for `.env` files. Tests that rely on `.env` file loading must change the working directory to `tmp_path` so pydantic-settings picks up the local `.env`.

**Test: `test_load_settings_from_env`**
- Input: `DATABASE_URL` and `S3_BUCKET_NAME` set as env vars via `monkeypatch.setenv`
- Expected: `Settings` returned with correct values
- Verify: `aws_region` defaults to `"us-east-1"` when `AWS_REGION` not set

**Test: `test_load_settings_from_dot_env_file`**
- Input: `.env` file written to `tmp_path` with `DATABASE_URL` and `S3_BUCKET_NAME`; no env vars set; cwd changed to `tmp_path`
- Expected: `Settings` loaded from `.env` file

**Test: `test_load_settings_env_overrides_dot_env`**
- Input: `.env` file with one `DATABASE_URL`, env var with a different `DATABASE_URL`
- Expected: Env var value wins (pydantic-settings default priority)

**Test: `test_load_settings_missing_database_url_exits`**
- Input: Neither env var nor `.env` file sets `DATABASE_URL`
- Expected: `SystemExit` raised with code 1; output contains `"DATABASE_URL"`

**Test: `test_load_settings_missing_bucket_exits`**
- Input: `DATABASE_URL` set but `S3_BUCKET_NAME` missing
- Expected: `SystemExit` raised with code 1; output contains `"S3_BUCKET_NAME"`

**Test: `test_load_settings_custom_region`**
- Input: `AWS_REGION=eu-west-1` set via env var
- Expected: `Settings.aws_region == "eu-west-1"`

---

#### File: `cli/tests/unit/test_frontmatter.py`

**Fixtures/Mocks:** None needed (pure function tests).

**Test: `test_parse_full_frontmatter`**
- Input: Markdown with slug, title, description, tags list, published=true
- Expected: `Frontmatter(slug="my-post", title="My Post", description="Short desc", tags=["tag1","tag2"], published=True)`, body is the rest

**Test: `test_parse_minimal_frontmatter`**
- Input: Frontmatter with only slug, title, description (minimum required fields)
- Expected: `Frontmatter(slug="my-post", title="X", description="Y", tags=[], published=False)`

**Test: `test_parse_no_frontmatter_raises`**
- Input: Markdown without `---` delimiter
- Expected: `ValueError` — Pydantic reports slug/title/description as missing

**Test: `test_parse_missing_slug_raises`**
- Input: Frontmatter with title and description but no `slug` key
- Expected: `ValueError` containing "slug"

**Test: `test_parse_invalid_slug_raises`**
- Input: `slug: "My Post Title"` (has uppercase and spaces)
- Expected: `ValueError` containing "Invalid slug"

**Test: `test_parse_slug_with_valid_format`**
- Input: `slug: "my-first-post-2024"`
- Expected: Parses successfully, `fm.slug == "my-first-post-2024"`

**Test: `test_parse_missing_title_raises`**
- Input: Frontmatter with slug and description but no title
- Expected: `ValueError` containing "title"

**Test: `test_parse_missing_description_raises`**
- Input: Frontmatter with slug and title but no description
- Expected: `ValueError` containing "description"

**Test: `test_parse_empty_title_raises`**
- Input: Frontmatter with `title: "   "` (whitespace only)
- Expected: `ValueError` — non-empty validator fires

**Test: `test_parse_malformed_yaml_raises`**
- Input: `---\ntitle: [unclosed\n---`
- Expected: `ValueError` containing "Malformed frontmatter"

**Test: `test_parse_tags_defaults_to_empty_list`**
- Input: Frontmatter without `tags` key
- Expected: `Frontmatter.tags == []`

**Test: `test_parse_published_defaults_to_false`**
- Input: Frontmatter without `published` key
- Expected: `Frontmatter.published == False`

**Test: `test_parse_body_stripped`**
- Input: Frontmatter block followed by `\n\n# Heading\n\nBody text`
- Expected: Body starts with `# Heading`

**Test: `test_parse_tags_as_strings`**
- Input: `tags: [1, 2, 3]` (integers in YAML)
- Expected: `tags == ["1", "2", "3"]`

**Test: `test_slug_from_frontmatter_not_filename`**
- Input: Valid markdown file with `slug: "post-slug"` in frontmatter; caller does not pass filename at all
- Expected: `fm.slug == "post-slug"` regardless of any filename context — verifies slug is read purely from frontmatter

---

#### File: `cli/tests/unit/test_db.py`

**Fixtures/Mocks:** `unittest.mock.MagicMock` for `psycopg.Connection` and cursor. Tests call DB functions directly with a mock connection; no real DB needed.

**Test: `test_upsert_post_insert_new`**
- Mock cursor returns row with `is_insert=True`
- Input: New slug
- Expected: Function returns `(PostRow, True)`
- Verify: `execute` called with the upsert SQL and correct parameters

**Test: `test_upsert_post_update_existing`**
- Mock cursor returns row with `is_insert=False`
- Expected: Function returns `(PostRow, False)`

**Test: `test_ensure_post_stats_calls_correct_sql`**
- Mock cursor
- Verify: `execute` called with the `INSERT ... ON CONFLICT DO NOTHING` SQL
- Verify: `post_id` parameter passed correctly

**Test: `test_sync_tags_deletes_existing`**
- Mock cursor
- Verify: First SQL call is `DELETE FROM post_tags WHERE post_id = %s`

**Test: `test_sync_tags_inserts_new_tags`**
- Input: `tag_names=["python", "aws"]`
- Verify: INSERT SQL called for each tag name

**Test: `test_sync_tags_empty_list`**
- Input: `tag_names=[]`
- Verify: DELETE called, no INSERT calls for tags or post_tags

**Test: `test_delete_post_returns_true_when_found`**
- Mock cursor: `fetchone()` returns a row
- Expected: Returns `True`

**Test: `test_delete_post_returns_false_when_not_found`**
- Mock cursor: `fetchone()` returns `None`
- Expected: Returns `False`

**Test: `test_list_posts_no_filter`**
- Mock cursor returns two rows
- Expected: Returns `list[PostListRow]` with two items
- Verify: SQL does not include WHERE clause

**Test: `test_list_posts_drafts_only`**
- Verify: SQL includes `WHERE published = false`

**Test: `test_list_posts_published_only`**
- Verify: SQL includes `WHERE published = true`

**Test: `test_list_posts_both_flags_raises`**
- Input: `drafts_only=True, published_only=True`
- Expected: `ValueError` raised

**Test: `test_set_published_true_returns_true`**
- Mock cursor: `fetchone()` returns a row
- Expected: Returns `True`

**Test: `test_set_published_false_when_not_found`**
- Mock cursor: `fetchone()` returns `None`
- Expected: Returns `False`

**Test: `test_set_published_passes_correct_value`**
- Input: `published=True`
- Verify: SQL parameter includes `True` for the `published` column

---

#### File: `cli/tests/unit/test_s3.py`

**Fixtures/Mocks:** `moto` library to mock AWS S3 (or `unittest.mock.MagicMock` for the boto3 client).

**Test: `test_upload_post_puts_object`**
- Mock S3 client
- Input: `slug="my-post"`, `content=b"# Hello"`, bucket, region
- Verify: `put_object` called with `Key="posts/my-post.md"`, `Body=b"# Hello"`, `ContentType="text/markdown; charset=utf-8"`
- Expected: Returns `"posts/my-post.md"`

**Test: `test_upload_post_returns_s3_key`**
- Expected: Return value is always `"posts/{slug}.md"`

**Test: `test_upload_post_raises_runtime_error_on_client_error`**
- Mock: `put_object` raises `ClientError`
- Expected: `RuntimeError` raised with message containing "S3 error"

**Test: `test_delete_post_calls_delete_object`**
- Mock S3 client
- Input: `slug="my-post"`, bucket, region
- Verify: `delete_object` called with `Key="posts/my-post.md"`

**Test: `test_delete_post_ignores_no_such_key`**
- Mock: `delete_object` raises `ClientError` with `Error.Code="NoSuchKey"`
- Expected: No exception raised

**Test: `test_delete_post_raises_on_other_client_error`**
- Mock: `delete_object` raises `ClientError` with code `"AccessDenied"`
- Expected: `RuntimeError` raised

---

### Integration Tests

Integration tests require:
- `TEST_DATABASE_URL` env var pointing to a test Neon database (or local Postgres)
- `S3_BUCKET_NAME` and AWS credentials, or `LOCALSTACK_ENDPOINT` pointing to localstack

Each test cleans up its own DB rows and S3 objects (using `try/finally` or pytest fixtures with teardown).

#### File: `cli/tests/integration/test_upsert.py`

**Fixtures:**
- `db_conn`: yields a `psycopg.Connection` from `TEST_DATABASE_URL`, rolls back or deletes test rows after each test
- `s3_client_fixture`: yields a boto3 client pointed at localstack (if available) or real S3

**Test: `test_upsert_creates_new_post`**
- Input: Call `upsert_post` with slug `"test-cli-upsert"`, then `ensure_post_stats`
- Expected: `is_new=True`, row exists in `posts` table, row exists in `post_stats` with views=0
- Teardown: Delete the row

**Test: `test_upsert_updates_existing_post`**
- Setup: Insert post with title `"Original"`
- Input: Call `upsert_post` with same slug, title `"Updated"`
- Expected: `is_new=False`, title in DB is `"Updated"`, `updated_at` is newer
- Verify: Only one row exists for the slug

**Test: `test_sync_tags_replaces_old_tags`**
- Setup: Insert post with tags `["python"]`
- Input: Call `sync_tags` with tags `["aws", "sveltekit"]`
- Expected: Post has only `["aws", "sveltekit"]` in `post_tags`
- Verify: `python` tag still exists in `tags` table

**Test: `test_upsert_command_end_to_end`**
- Create a temp `.md` file with valid frontmatter
- Run `posts upsert <file>` via `typer.testing.CliRunner`
- Expected: Exit code 0, output contains `"Upserted: "`
- Verify: Row exists in `posts` DB table, object exists in S3

**Test: `test_upsert_command_missing_slug_exits_1`**
- Create a temp `.md` file with frontmatter that has title and description but no `slug`
- Run via `CliRunner`
- Expected: Exit code 1, output contains `"Error"`

**Test: `test_upsert_command_invalid_slug_exits_1`**
- Create a temp `.md` file with `slug: "Invalid Slug!"` in frontmatter
- Run via `CliRunner`
- Expected: Exit code 1, output contains `"Error"`

**Test: `test_upsert_command_missing_title_exits_1`**
- Create a temp `.md` file with frontmatter missing `title`
- Run via `CliRunner`
- Expected: Exit code 1, output contains `"Error"`

**Test: `test_upsert_command_file_not_found`**
- Run `posts upsert nonexistent.md` via `CliRunner`
- Expected: Exit code non-zero, error message from typer

---

#### File: `cli/tests/integration/test_delete.py`

**Test: `test_delete_removes_db_row`**
- Setup: Insert post row directly into test DB and upload object to S3
- Input: Call `db.delete_post(conn, slug)`
- Expected: Returns `True`, row no longer in `posts` table, `post_stats` cascaded

**Test: `test_delete_returns_false_for_missing_slug`**
- Input: `db.delete_post(conn, "slug-that-does-not-exist")`
- Expected: Returns `False`

**Test: `test_delete_command_end_to_end`**
- Setup: Create post in DB and S3
- Run `posts delete <slug> --yes` via `CliRunner`
- Expected: Exit code 0, output contains `"Deleted: "`
- Verify: Row gone from DB, S3 object gone

**Test: `test_delete_command_slug_not_found`**
- Run `posts delete nonexistent-slug --yes` via `CliRunner`
- Expected: Exit code 1, output contains `"Post not found"`

**Test: `test_delete_command_prompts_without_yes`**
- Run `posts delete <slug>` without `--yes`, send `"n"` to stdin
- Expected: Exit code 0, output contains `"Aborted"`, DB row not deleted

---

#### File: `cli/tests/integration/test_list.py`

**Test: `test_list_returns_all_posts`**
- Setup: Insert 2 published and 1 unpublished post
- Run `posts list` via `CliRunner`
- Expected: Exit code 0, all 3 slugs appear in output

**Test: `test_list_drafts_only`**
- Setup: Same as above
- Run `posts list --drafts-only`
- Expected: Only the 1 unpublished slug appears

**Test: `test_list_published_only`**
- Setup: Same as above
- Run `posts list --published-only`
- Expected: Only the 2 published slugs appear

**Test: `test_list_empty`**
- Setup: No posts in DB (or unique test prefix to avoid collision)
- Run `posts list`
- Expected: Output contains `"No posts found"`

**Test: `test_list_both_flags_exits_1`**
- Run `posts list --drafts-only --published-only`
- Expected: Exit code 1, error message

---

#### File: `cli/tests/integration/test_publish.py`

**Test: `test_publish_sets_published_true`**
- Setup: Insert unpublished post
- Run `posts publish <slug>` via `CliRunner`
- Expected: Exit code 0, output contains `"published=true"`
- Verify: `published=true` in DB

**Test: `test_publish_not_found_exits_1`**
- Run `posts publish nonexistent-slug`
- Expected: Exit code 1, output contains `"Post not found"`

**Test: `test_publish_idempotent`**
- Setup: Insert already-published post
- Run `posts publish <slug>`
- Expected: Exit code 0, no error

**Test: `test_unpublish_sets_published_false`**
- Setup: Insert published post
- Run `posts unpublish <slug>` via `CliRunner`
- Expected: Exit code 0, output contains `"published=false"`
- Verify: `published=false` in DB

**Test: `test_unpublish_not_found_exits_1`**
- Run `posts unpublish nonexistent-slug`
- Expected: Exit code 1, output contains `"Post not found"`

**Test: `test_unpublish_idempotent`**
- Setup: Insert already-unpublished post
- Run `posts unpublish <slug>`
- Expected: Exit code 0, no error
