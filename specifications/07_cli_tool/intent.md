# Intent: Python CLI Tool for Blog Post Management

## What

A local command-line tool written in Python that lets the blog author manage posts directly — uploading Markdown files to S3, keeping the Postgres database in sync, and handling publish state — all from a terminal without touching a browser or the admin panel.

## Why

The existing admin panel (spec 04) requires a running SvelteKit server and a browser session. For a developer workflow — writing a post in a text editor, committing it to a local folder, and pushing it live with one command — a CLI is faster and more composable. It also provides a scriptable path for batch operations and automation that a browser UI cannot.

## Why Python

Python was chosen over a Node.js script for three reasons:

1. `boto3` is the canonical AWS SDK. Its S3 and credential-chain support is mature and well-documented compared to the Node.js AWS SDK.
2. `typer` produces clean, self-documenting CLIs with minimal boilerplate.
3. `psycopg` (v3) gives a straightforward, dependency-light Postgres client without pulling in an ORM. The CLI does not need Drizzle because it talks to the same schema defined in spec 02 — it just needs raw SQL.

## Access model

The CLI runs on the developer's local machine only. It connects directly to Neon Postgres using `DATABASE_URL` from the environment and to S3 using the boto3 default credential chain (AWS profile, environment variables, or instance metadata). No REST API calls, no API key, no session token. This is a privileged local tool — not intended to be deployed or exposed.

## Open Questions

- Should `posts upsert` accept `--published` as a flag that overrides the frontmatter `published` field, or should the frontmatter always win?
- Should `posts delete` require `--confirm` / `--yes` to prevent accidental deletion?
- Should `posts list` support filtering by published status (e.g., `--drafts-only`)?
