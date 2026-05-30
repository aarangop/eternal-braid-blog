"""Database module using psycopg3.

Contract: specifications/07_cli_tool/contract.md
"""
from contextlib import contextmanager
from datetime import datetime
from typing import Generator

import psycopg
from pydantic import BaseModel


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


@contextmanager
def get_connection(database_url: str) -> Generator[psycopg.Connection, None, None]:
    """Open and yield a psycopg connection, committing on success and rolling back on error."""
    conn = psycopg.connect(database_url)
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def upsert_post(
    conn: psycopg.Connection,
    slug: str,
    title: str,
    description: str | None,
    s3_key: str,
    published: bool,
    pinned: bool = False,
) -> tuple[PostRow, bool]:
    """
    Insert or update a posts row.

    Returns:
        (PostRow, is_new) where is_new=True if the row was inserted.
    """
    sql = """
INSERT INTO posts (slug, title, description, s3_key, published, pinned, updated_at)
VALUES (%s, %s, %s, %s, %s, %s, NOW())
ON CONFLICT (slug) DO UPDATE SET
    title = EXCLUDED.title,
    description = EXCLUDED.description,
    s3_key = EXCLUDED.s3_key,
    published = EXCLUDED.published,
    pinned = EXCLUDED.pinned,
    updated_at = NOW()
RETURNING id, slug, title, description, s3_key, published, created_at, updated_at,
    (xmax = 0) AS is_insert
"""
    with conn.cursor() as cur:
        cur.execute(sql, (slug, title, description, s3_key, published, pinned))
        row = cur.fetchone()

    post_row = PostRow(
        id=str(row[0]),
        slug=row[1],
        title=row[2],
        description=row[3],
        s3_key=row[4],
        published=row[5],
        created_at=row[6],
        updated_at=row[7],
    )
    is_new: bool = bool(row[8])
    return post_row, is_new


def ensure_post_stats(conn: psycopg.Connection, post_id: str) -> None:
    """Insert a post_stats row for post_id if it does not already exist."""
    sql = """
INSERT INTO post_stats (post_id, views, likes)
VALUES (%s, 0, 0)
ON CONFLICT (post_id) DO NOTHING
"""
    with conn.cursor() as cur:
        cur.execute(sql, (post_id,))


def sync_tags(conn: psycopg.Connection, post_id: str, tag_names: list[str]) -> None:
    """Replace the tag associations for a post."""
    with conn.cursor() as cur:
        # Step 1: Delete existing post_tags for this post
        cur.execute("DELETE FROM post_tags WHERE post_id = %s", (post_id,))

        # Step 2 & 3: For each tag, upsert into tags and then link to post
        for name in tag_names:
            cur.execute(
                "INSERT INTO tags (name) VALUES (%s) ON CONFLICT (name) DO NOTHING",
                (name,),
            )
            cur.execute("SELECT id FROM tags WHERE name = %s", (name,))
            tag_row = cur.fetchone()
            tag_id = tag_row[0]
            cur.execute(
                "INSERT INTO post_tags (post_id, tag_id) VALUES (%s, %s) ON CONFLICT DO NOTHING",
                (post_id, tag_id),
            )


def delete_post(conn: psycopg.Connection, slug: str) -> bool:
    """
    Delete a post by slug.

    Returns True if a row was deleted, False if slug was not found.
    ON DELETE CASCADE handles post_stats and post_tags automatically.
    """
    with conn.cursor() as cur:
        cur.execute("DELETE FROM posts WHERE slug = %s RETURNING id", (slug,))
        row = cur.fetchone()
    return row is not None


def list_posts(
    conn: psycopg.Connection,
    drafts_only: bool = False,
    published_only: bool = False,
) -> list[PostListRow]:
    """
    Return all posts ordered by created_at DESC.

    If drafts_only=True, filter to published=false.
    If published_only=True, filter to published=true.
    If both are True, raises ValueError.
    """
    if drafts_only and published_only:
        raise ValueError("Cannot use --drafts-only and --published-only together")

    if drafts_only:
        sql = "SELECT slug, title, published, created_at FROM posts WHERE published = false ORDER BY created_at DESC"
    elif published_only:
        sql = "SELECT slug, title, published, created_at FROM posts WHERE published = true ORDER BY created_at DESC"
    else:
        sql = "SELECT slug, title, published, created_at FROM posts ORDER BY created_at DESC"

    with conn.cursor() as cur:
        cur.execute(sql)
        rows = cur.fetchall()

    return [
        PostListRow(slug=r[0], title=r[1], published=r[2], created_at=r[3])
        for r in rows
    ]


def set_published(conn: psycopg.Connection, slug: str, published: bool) -> bool:
    """
    Set published status for a post.

    Returns True if the row was found and updated, False if slug not found.
    """
    with conn.cursor() as cur:
        cur.execute(
            "UPDATE posts SET published = %s, updated_at = NOW() WHERE slug = %s RETURNING id",
            (published, slug),
        )
        row = cur.fetchone()
    return row is not None
