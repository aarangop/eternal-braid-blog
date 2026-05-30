# Contract: specifications/07_cli_tool/contract.md
"""Integration tests for 'eb list', 'eb publish', and 'eb unpublish' commands.

All tests in this file are RED phase: they will fail until main.py commands are implemented.
Uses typer.testing.CliRunner with mocked psycopg.
"""
from datetime import datetime, timezone
from unittest.mock import MagicMock, patch

import pytest
from typer.testing import CliRunner

from eternal_braid.main import app

runner = CliRunner()

NOW = datetime(2025, 1, 15, 9, 30, 0, tzinfo=timezone.utc)


def make_mock_settings():
    mock = MagicMock()
    mock.database_url = "postgresql://test:test@localhost/testdb"
    mock.s3_bucket_name = "test-bucket"
    mock.aws_region = "us-east-1"
    return mock


def make_post_list_rows(*slugs_and_published):
    """Helper: return a list of PostListRow instances."""
    from eternal_braid.db import PostListRow
    rows = []
    for slug, published in slugs_and_published:
        rows.append(PostListRow(
            slug=slug,
            title=f"Title for {slug}",
            published=published,
            created_at=NOW,
        ))
    return rows


class TestListPostsEmpty:
    """Contract: eb list with no posts prints 'No posts found.' and exits 0."""

    def test_list_posts_empty(self):
        """Contract: Empty posts table -> 'No posts found.' printed, exit 0."""
        with patch("eternal_braid.main.load_settings", return_value=make_mock_settings()), \
             patch("eternal_braid.main.get_connection") as mock_get_conn, \
             patch("eternal_braid.main.list_posts", return_value=[]):

            mock_conn = MagicMock()
            mock_get_conn.return_value.__enter__ = MagicMock(return_value=mock_conn)
            mock_get_conn.return_value.__exit__ = MagicMock(return_value=False)

            result = runner.invoke(app, ["list"])

        assert result.exit_code == 0, f"Expected exit 0, got {result.exit_code}. Output: {result.output}"
        assert "No posts found" in result.output


class TestListPostsShowsAll:
    """Contract: eb list shows all posts in a table."""

    def test_list_posts_shows_all(self):
        """Contract: All posts (published and unpublished) appear in output."""
        rows = make_post_list_rows(
            ("first-post", True),
            ("second-post", True),
            ("wip-post", False),
        )

        with patch("eternal_braid.main.load_settings", return_value=make_mock_settings()), \
             patch("eternal_braid.main.get_connection") as mock_get_conn, \
             patch("eternal_braid.main.list_posts", return_value=rows):

            mock_conn = MagicMock()
            mock_get_conn.return_value.__enter__ = MagicMock(return_value=mock_conn)
            mock_get_conn.return_value.__exit__ = MagicMock(return_value=False)

            result = runner.invoke(app, ["list"])

        assert result.exit_code == 0, f"Expected exit 0, got {result.exit_code}. Output: {result.output}"
        assert "first-post" in result.output
        assert "second-post" in result.output
        assert "wip-post" in result.output


class TestPublishExistingSlug:
    """Contract: eb publish SLUG sets published=True; exit 0; '{slug}: published=true' printed."""

    def test_publish_existing_slug(self):
        """Contract: publish finds slug, sets published=True, exits 0."""
        with patch("eternal_braid.main.load_settings", return_value=make_mock_settings()), \
             patch("eternal_braid.main.get_connection") as mock_get_conn, \
             patch("eternal_braid.main.set_published", return_value=True):

            mock_conn = MagicMock()
            mock_get_conn.return_value.__enter__ = MagicMock(return_value=mock_conn)
            mock_get_conn.return_value.__exit__ = MagicMock(return_value=False)

            result = runner.invoke(app, ["publish", "my-post"])

        assert result.exit_code == 0, f"Expected exit 0, got {result.exit_code}. Output: {result.output}"
        assert "published=true" in result.output or "published=True" in result.output


class TestPublishSlugNotFound:
    """Contract: eb publish with nonexistent slug exits 1."""

    def test_publish_slug_not_found_exits_1(self):
        """Contract: set_published returns False -> exit 1, 'Post not found' in output."""
        with patch("eternal_braid.main.load_settings", return_value=make_mock_settings()), \
             patch("eternal_braid.main.get_connection") as mock_get_conn, \
             patch("eternal_braid.main.set_published", return_value=False):

            mock_conn = MagicMock()
            mock_get_conn.return_value.__enter__ = MagicMock(return_value=mock_conn)
            mock_get_conn.return_value.__exit__ = MagicMock(return_value=False)

            result = runner.invoke(app, ["publish", "nonexistent-slug"])

        assert result.exit_code == 1, f"Expected exit 1, got {result.exit_code}. Output: {result.output}"
        assert "Post not found" in result.output or "not found" in result.output.lower()


class TestUnpublishExistingSlug:
    """Contract: eb unpublish SLUG sets published=False; exit 0; '{slug}: published=false' printed."""

    def test_unpublish_existing_slug(self):
        """Contract: unpublish finds slug, sets published=False, exits 0."""
        with patch("eternal_braid.main.load_settings", return_value=make_mock_settings()), \
             patch("eternal_braid.main.get_connection") as mock_get_conn, \
             patch("eternal_braid.main.set_published", return_value=True):

            mock_conn = MagicMock()
            mock_get_conn.return_value.__enter__ = MagicMock(return_value=mock_conn)
            mock_get_conn.return_value.__exit__ = MagicMock(return_value=False)

            result = runner.invoke(app, ["unpublish", "my-post"])

        assert result.exit_code == 0, f"Expected exit 0, got {result.exit_code}. Output: {result.output}"
        assert "published=false" in result.output or "published=False" in result.output


class TestUnpublishSlugNotFound:
    """Contract: eb unpublish with nonexistent slug exits 1."""

    def test_unpublish_slug_not_found_exits_1(self):
        """Contract: set_published returns False -> exit 1, 'Post not found' in output."""
        with patch("eternal_braid.main.load_settings", return_value=make_mock_settings()), \
             patch("eternal_braid.main.get_connection") as mock_get_conn, \
             patch("eternal_braid.main.set_published", return_value=False):

            mock_conn = MagicMock()
            mock_get_conn.return_value.__enter__ = MagicMock(return_value=mock_conn)
            mock_get_conn.return_value.__exit__ = MagicMock(return_value=False)

            result = runner.invoke(app, ["unpublish", "nonexistent-slug"])

        assert result.exit_code == 1, f"Expected exit 1, got {result.exit_code}. Output: {result.output}"
        assert "Post not found" in result.output or "not found" in result.output.lower()
