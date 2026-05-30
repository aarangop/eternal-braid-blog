# Contract: specifications/07_cli_tool/contract.md
"""Unit tests for eternal_braid.db — all DB functions with mocked psycopg connections.

All tests in this file are RED phase: they will fail until db.py is implemented.
Mocks: unittest.mock.MagicMock for psycopg.Connection and cursor.
No real DB connection required.
"""
from datetime import datetime, timezone
from unittest.mock import MagicMock, call, patch
import pytest

from eternal_braid.db import (
    PostListRow,
    PostRow,
    delete_post,
    ensure_post_stats,
    list_posts,
    set_published,
    sync_tags,
    upsert_post,
)


def make_mock_conn():
    """Helper: return a MagicMock psycopg.Connection with a cursor context manager."""
    conn = MagicMock()
    cursor = MagicMock()
    conn.cursor.return_value.__enter__ = MagicMock(return_value=cursor)
    conn.cursor.return_value.__exit__ = MagicMock(return_value=False)
    return conn, cursor


NOW = datetime(2025, 1, 15, 9, 30, 0, tzinfo=timezone.utc)
SAMPLE_UUID = "00000000-0000-0000-0000-000000000001"


class TestUpsertPost:
    """Contract: INSERT ... ON CONFLICT (slug) DO UPDATE; returns (PostRow, is_new)."""

    def test_upsert_post_insert_new(self):
        """Contract: New slug — cursor returns is_insert=True; returns (PostRow, True)."""
        conn, cursor = make_mock_conn()
        cursor.fetchone.return_value = (
            SAMPLE_UUID,          # id
            "my-post",            # slug
            "My Post",            # title
            "A description",      # description
            "posts/my-post.md",   # s3_key
            False,                # published
            NOW,                  # created_at
            NOW,                  # updated_at
            True,                 # is_insert (xmax = 0 -> True)
        )

        row, is_new = upsert_post(
            conn=conn,
            slug="my-post",
            title="My Post",
            description="A description",
            s3_key="posts/my-post.md",
            published=False,
        )

        assert is_new is True
        assert isinstance(row, PostRow)
        assert row.slug == "my-post"
        assert row.title == "My Post"
        assert row.s3_key == "posts/my-post.md"
        # Verify execute was called (SQL verification)
        cursor.execute.assert_called_once()
        sql_used = cursor.execute.call_args[0][0]
        assert "ON CONFLICT" in sql_used.upper() or "on conflict" in sql_used.lower()

    def test_upsert_post_update_existing(self):
        """Contract: Existing slug — cursor returns is_insert=False; returns (PostRow, False)."""
        conn, cursor = make_mock_conn()
        cursor.fetchone.return_value = (
            SAMPLE_UUID,
            "my-post",
            "Updated Title",
            "Updated desc",
            "posts/my-post.md",
            True,
            NOW,
            NOW,
            False,  # is_insert = False (row was updated)
        )

        row, is_new = upsert_post(
            conn=conn,
            slug="my-post",
            title="Updated Title",
            description="Updated desc",
            s3_key="posts/my-post.md",
            published=True,
        )

        assert is_new is False
        assert isinstance(row, PostRow)
        assert row.title == "Updated Title"


class TestEnsurePostStats:
    """Contract: INSERT INTO post_stats ON CONFLICT DO NOTHING."""

    def test_ensure_post_stats_calls_correct_sql(self):
        """Contract: execute called with INSERT ... ON CONFLICT DO NOTHING SQL and post_id param."""
        conn, cursor = make_mock_conn()

        ensure_post_stats(conn, post_id=SAMPLE_UUID)

        cursor.execute.assert_called_once()
        sql_used = cursor.execute.call_args[0][0]
        params = cursor.execute.call_args[0][1] if len(cursor.execute.call_args[0]) > 1 else cursor.execute.call_args[1].get("params")

        assert "post_stats" in sql_used.lower()
        assert "on conflict" in sql_used.lower()
        # Verify post_id was passed
        assert SAMPLE_UUID in (params or ())


class TestSyncTags:
    """Contract: DELETE existing post_tags, then INSERT tags + post_tags."""

    def test_sync_tags_deletes_existing(self):
        """Contract: First SQL call is DELETE FROM post_tags WHERE post_id = %s."""
        conn, cursor = make_mock_conn()
        cursor.fetchone.return_value = (1,)  # for SELECT id FROM tags

        sync_tags(conn, post_id=SAMPLE_UUID, tag_names=["python"])

        # First execute call must be DELETE
        first_call_sql = cursor.execute.call_args_list[0][0][0]
        assert "delete" in first_call_sql.lower()
        assert "post_tags" in first_call_sql.lower()

    def test_sync_tags_inserts_new_tags(self):
        """Contract: INSERT INTO tags called for each tag name."""
        conn, cursor = make_mock_conn()
        cursor.fetchone.return_value = (1,)  # for SELECT id FROM tags

        sync_tags(conn, post_id=SAMPLE_UUID, tag_names=["python", "aws"])

        all_sqls = [c[0][0].lower() for c in cursor.execute.call_args_list]
        tag_inserts = [sql for sql in all_sqls if "insert" in sql and "tags" in sql]
        assert len(tag_inserts) >= 2  # at least 2 tag inserts

    def test_sync_tags_empty_list(self):
        """Contract: Empty tag list causes DELETE call but no tag INSERT calls."""
        conn, cursor = make_mock_conn()

        sync_tags(conn, post_id=SAMPLE_UUID, tag_names=[])

        all_sqls = [c[0][0].lower() for c in cursor.execute.call_args_list]
        # DELETE must still be called
        assert any("delete" in sql for sql in all_sqls)
        # No INSERT for tags when list is empty
        tag_inserts = [sql for sql in all_sqls if "insert" in sql and "tags" in sql]
        assert len(tag_inserts) == 0


class TestDeletePost:
    """Contract: DELETE FROM posts WHERE slug = %s RETURNING id."""

    def test_delete_post_existing(self):
        """Contract: cursor fetchone returns a row -> returns True."""
        conn, cursor = make_mock_conn()
        cursor.fetchone.return_value = (SAMPLE_UUID,)

        result = delete_post(conn, slug="my-post")

        assert result is True

    def test_delete_post_not_found(self):
        """Contract: cursor fetchone returns None -> returns False."""
        conn, cursor = make_mock_conn()
        cursor.fetchone.return_value = None

        result = delete_post(conn, slug="nonexistent-slug")

        assert result is False


class TestListPosts:
    """Contract: SELECT slug, title, published, created_at FROM posts ORDER BY created_at DESC."""

    def test_list_posts_empty(self):
        """Contract: Empty cursor returns []."""
        conn, cursor = make_mock_conn()
        cursor.fetchall.return_value = []

        result = list_posts(conn)

        assert result == []

    def test_list_posts_multiple(self):
        """Contract: Returns list[PostListRow] with correct fields."""
        conn, cursor = make_mock_conn()
        cursor.fetchall.return_value = [
            ("first-post", "First Post", True, NOW),
            ("second-post", "Second Post", False, NOW),
        ]

        result = list_posts(conn)

        assert len(result) == 2
        assert all(isinstance(r, PostListRow) for r in result)
        assert result[0].slug == "first-post"
        assert result[1].slug == "second-post"

    def test_list_posts_no_filter(self):
        """Contract: No filter -> SQL does not include WHERE clause."""
        conn, cursor = make_mock_conn()
        cursor.fetchall.return_value = []

        list_posts(conn, drafts_only=False, published_only=False)

        sql_used = cursor.execute.call_args[0][0].lower()
        assert "where" not in sql_used

    def test_list_posts_drafts_only(self):
        """Contract: drafts_only=True -> SQL includes WHERE published = false."""
        conn, cursor = make_mock_conn()
        cursor.fetchall.return_value = []

        list_posts(conn, drafts_only=True, published_only=False)

        sql_used = cursor.execute.call_args[0][0].lower()
        assert "where" in sql_used
        assert "published" in sql_used
        assert "false" in sql_used or "= false" in sql_used

    def test_list_posts_published_only(self):
        """Contract: published_only=True -> SQL includes WHERE published = true."""
        conn, cursor = make_mock_conn()
        cursor.fetchall.return_value = []

        list_posts(conn, drafts_only=False, published_only=True)

        sql_used = cursor.execute.call_args[0][0].lower()
        assert "where" in sql_used
        assert "published" in sql_used
        assert "true" in sql_used or "= true" in sql_used

    def test_list_posts_both_flags_raises(self):
        """Contract: Both drafts_only=True and published_only=True raises ValueError."""
        conn, cursor = make_mock_conn()

        with pytest.raises(ValueError):
            list_posts(conn, drafts_only=True, published_only=True)


class TestSetPublished:
    """Contract: UPDATE posts SET published = %s, updated_at = NOW() WHERE slug = %s RETURNING id."""

    def test_set_published_true(self):
        """Contract: cursor fetchone returns row -> returns True."""
        conn, cursor = make_mock_conn()
        cursor.fetchone.return_value = (SAMPLE_UUID,)

        result = set_published(conn, slug="my-post", published=True)

        assert result is True

    def test_set_published_false(self):
        """Contract: published=False still returns True when slug found."""
        conn, cursor = make_mock_conn()
        cursor.fetchone.return_value = (SAMPLE_UUID,)

        result = set_published(conn, slug="my-post", published=False)

        assert result is True

    def test_set_published_slug_not_found(self):
        """Contract: cursor fetchone returns None -> returns False."""
        conn, cursor = make_mock_conn()
        cursor.fetchone.return_value = None

        result = set_published(conn, slug="nonexistent", published=True)

        assert result is False

    def test_set_published_passes_correct_value(self):
        """Contract: SQL parameters include the published boolean value."""
        conn, cursor = make_mock_conn()
        cursor.fetchone.return_value = (SAMPLE_UUID,)

        set_published(conn, slug="my-post", published=True)

        call_args = cursor.execute.call_args
        params = call_args[0][1] if len(call_args[0]) > 1 else None
        # published=True must be in the SQL parameters
        assert params is not None
        assert True in params
