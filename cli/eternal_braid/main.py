"""CLI entry point using Typer.

Contract: specifications/07_cli_tool/contract.md
"""
import typer
from rich.console import Console
from rich.table import Table

from eternal_braid.config import load_settings
from eternal_braid.db import (
    delete_post as delete_post_db,
    ensure_post_stats,
    get_connection,
    list_posts,
    set_published,
    sync_tags,
    upsert_post,
)
from eternal_braid.frontmatter import parse_frontmatter
from eternal_braid.s3 import delete_post as delete_post_s3, upload_post

app = typer.Typer(name="eb", help="Manage eternal-braid blog posts.")
console = Console()


@app.command()
def upsert(
    file: typer.FileText = typer.Argument(..., help="Path to the .md file to upload."),
) -> None:
    """Upload or update a post from a Markdown file."""
    settings = load_settings()

    content = file.read()

    try:
        fm, _body = parse_frontmatter(content)
    except ValueError as exc:
        typer.echo(f"Error: {exc}", err=False)
        raise typer.Exit(1)

    try:
        upload_post(
            slug=fm.slug,
            content=content.encode("utf-8") if isinstance(content, str) else content,
            bucket=settings.s3_bucket_name,
            region=settings.aws_region,
        )
    except RuntimeError as exc:
        typer.echo(f"Error: {exc}", err=False)
        raise typer.Exit(1)

    try:
        with get_connection(settings.database_url) as conn:
            post_row, _is_new = upsert_post(
                conn=conn,
                slug=fm.slug,
                title=fm.title,
                description=fm.description,
                s3_key=f"posts/{fm.slug}.md",
                published=fm.published,
                pinned=fm.pinned,
            )
            ensure_post_stats(conn, post_id=post_row.id)
            sync_tags(conn, post_id=post_row.id, tag_names=fm.tags)
    except Exception as exc:
        typer.echo(f"Error: {exc}", err=False)
        raise typer.Exit(1)

    typer.echo(f"Upserted: {fm.slug} (published={fm.published})")


@app.command()
def delete(
    slug: str = typer.Argument(..., help="Slug of the post to delete."),
    yes: bool = typer.Option(False, "--yes", "-y", help="Skip confirmation prompt."),
) -> None:
    """Delete a post by slug."""
    settings = load_settings()

    if not yes:
        confirmed = typer.confirm(f"Delete post '{slug}'?", default=False)
        if not confirmed:
            typer.echo("Aborted.")
            raise typer.Exit(0)

    try:
        delete_post_s3(
            slug=slug,
            bucket=settings.s3_bucket_name,
            region=settings.aws_region,
        )
    except RuntimeError as exc:
        typer.echo(f"Error: {exc}", err=False)
        raise typer.Exit(1)

    with get_connection(settings.database_url) as conn:
        found = delete_post_db(conn, slug)

    if not found:
        typer.echo(f"Error: Post not found: {slug}")
        raise typer.Exit(1)

    typer.echo(f"Deleted: {slug}")


@app.command(name="list")
def list_posts_cmd(
    drafts_only: bool = typer.Option(False, "--drafts-only", help="Show only unpublished posts."),
    published_only: bool = typer.Option(False, "--published-only", help="Show only published posts."),
) -> None:
    """List all posts."""
    settings = load_settings()

    if drafts_only and published_only:
        typer.echo("Error: Cannot use --drafts-only and --published-only together.")
        raise typer.Exit(1)

    with get_connection(settings.database_url) as conn:
        rows = list_posts(conn, drafts_only=drafts_only, published_only=published_only)

    if not rows:
        typer.echo("No posts found.")
        raise typer.Exit(0)

    table = Table()
    table.add_column("Slug")
    table.add_column("Title")
    table.add_column("Published")
    table.add_column("Created At")

    for row in rows:
        published_str = "[green]yes[/green]" if row.published else "[red]no[/red]"
        created_str = row.created_at.strftime("%Y-%m-%d %H:%M UTC")
        table.add_row(row.slug, row.title, published_str, created_str)

    console.print(table)


@app.command()
def publish(
    slug: str = typer.Argument(..., help="Slug of the post to publish."),
) -> None:
    """Set a post as published."""
    settings = load_settings()

    with get_connection(settings.database_url) as conn:
        found = set_published(conn, slug=slug, published=True)

    if not found:
        typer.echo(f"Error: Post not found: {slug}")
        raise typer.Exit(1)

    typer.echo(f"{slug}: published=true")


@app.command()
def unpublish(
    slug: str = typer.Argument(..., help="Slug of the post to unpublish."),
) -> None:
    """Set a post as unpublished (draft)."""
    settings = load_settings()

    with get_connection(settings.database_url) as conn:
        found = set_published(conn, slug=slug, published=False)

    if not found:
        typer.echo(f"Error: Post not found: {slug}")
        raise typer.Exit(1)

    typer.echo(f"{slug}: published=false")


if __name__ == "__main__":
    app()
