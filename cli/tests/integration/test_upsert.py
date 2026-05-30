# Contract: specifications/07_cli_tool/contract.md
"""Integration tests for the 'eb upsert' command.

All tests in this file are RED phase: they will fail until main.py upsert command is implemented.
Uses typer.testing.CliRunner with mocked boto3 and psycopg.
"""
import os
from datetime import datetime, timezone
from unittest.mock import MagicMock, patch

import pytest
from typer.testing import CliRunner

from eternal_braid.main import app

runner = CliRunner()

NOW = datetime(2025, 1, 15, 9, 30, 0, tzinfo=timezone.utc)
SAMPLE_UUID = "00000000-0000-0000-0000-000000000001"

VALID_FRONTMATTER_MD = """\
---
slug: test-cli-upsert
title: Test Upsert Post
description: A test post for CLI upsert integration
tags:
  - python
published: false
---

# Test Content

This is the post body.
"""


def make_mock_settings():
    mock = MagicMock()
    mock.database_url = "postgresql://test:test@localhost/testdb"
    mock.s3_bucket_name = "test-bucket"
    mock.aws_region = "us-east-1"
    return mock


def make_mock_post_row(slug="test-cli-upsert", published=False):
    from eternal_braid.db import PostRow
    return PostRow(
        id=SAMPLE_UUID,
        slug=slug,
        title="Test Upsert Post",
        description="A test post for CLI upsert integration",
        s3_key=f"posts/{slug}.md",
        published=published,
        created_at=NOW,
        updated_at=NOW,
    )


class TestUpsertNewPostSuccess:
    """Contract: eb upsert <file> creates new post, exits 0, prints 'Upserted:'."""

    def test_upsert_new_post_success(self, tmp_path):
        """Contract: Full happy path — new post created, exit code 0, success message printed."""
        md_file = tmp_path / "test-cli-upsert.md"
        md_file.write_text(VALID_FRONTMATTER_MD)

        mock_settings = make_mock_settings()
        mock_post_row = make_mock_post_row()

        with patch("eternal_braid.main.load_settings", return_value=mock_settings), \
             patch("eternal_braid.main.upload_post", return_value="posts/test-cli-upsert.md") as mock_s3_upload, \
             patch("eternal_braid.main.get_connection") as mock_get_conn, \
             patch("eternal_braid.main.upsert_post", return_value=(mock_post_row, True)) as mock_db_upsert, \
             patch("eternal_braid.main.ensure_post_stats") as mock_stats, \
             patch("eternal_braid.main.sync_tags") as mock_sync:

            mock_conn = MagicMock()
            mock_get_conn.return_value.__enter__ = MagicMock(return_value=mock_conn)
            mock_get_conn.return_value.__exit__ = MagicMock(return_value=False)

            result = runner.invoke(app, ["upsert", str(md_file)])

        assert result.exit_code == 0, f"Expected exit 0, got {result.exit_code}. Output: {result.output}"
        assert "Upserted" in result.output
        assert "test-cli-upsert" in result.output

    def test_upsert_existing_post_updates(self, tmp_path):
        """Contract: Update path — existing post, exit code 0, success message printed."""
        md_file = tmp_path / "test-cli-upsert.md"
        md_file.write_text(VALID_FRONTMATTER_MD)

        mock_settings = make_mock_settings()
        mock_post_row = make_mock_post_row()

        with patch("eternal_braid.main.load_settings", return_value=mock_settings), \
             patch("eternal_braid.main.upload_post", return_value="posts/test-cli-upsert.md"), \
             patch("eternal_braid.main.get_connection") as mock_get_conn, \
             patch("eternal_braid.main.upsert_post", return_value=(mock_post_row, False)), \
             patch("eternal_braid.main.ensure_post_stats"), \
             patch("eternal_braid.main.sync_tags"):

            mock_conn = MagicMock()
            mock_get_conn.return_value.__enter__ = MagicMock(return_value=mock_conn)
            mock_get_conn.return_value.__exit__ = MagicMock(return_value=False)

            result = runner.invoke(app, ["upsert", str(md_file)])

        assert result.exit_code == 0, f"Expected exit 0, got {result.exit_code}. Output: {result.output}"
        assert "Upserted" in result.output


class TestUpsertFileNotFound:
    """Contract: eb upsert with nonexistent file exits non-zero."""

    def test_upsert_file_not_found_exits_1(self, tmp_path):
        """Contract: File not found — typer prints error, exit code non-zero."""
        nonexistent = tmp_path / "does_not_exist.md"

        result = runner.invoke(app, ["upsert", str(nonexistent)])

        assert result.exit_code != 0, f"Expected non-zero exit, got {result.exit_code}"


class TestUpsertFrontmatterErrors:
    """Contract: Frontmatter validation errors exit with code 1 and 'Error' in output."""

    def test_upsert_missing_slug_exits_1(self, tmp_path):
        """Contract: Frontmatter missing slug field — exit 1, output contains 'Error'."""
        md_file = tmp_path / "no-slug.md"
        md_file.write_text(
            "---\ntitle: No Slug Post\ndescription: A post without slug\n---\nBody content."
        )

        with patch("eternal_braid.main.load_settings", return_value=make_mock_settings()):
            result = runner.invoke(app, ["upsert", str(md_file)])

        assert result.exit_code == 1, f"Expected exit 1, got {result.exit_code}. Output: {result.output}"
        assert "Error" in result.output or "error" in result.output.lower()

    def test_upsert_invalid_slug_exits_1(self, tmp_path):
        """Contract: Invalid slug 'Invalid Slug!' — exit 1, output contains 'Error'."""
        md_file = tmp_path / "bad-slug.md"
        md_file.write_text(
            "---\nslug: Invalid Slug!\ntitle: Bad Slug\ndescription: Has invalid slug\n---\nBody."
        )

        with patch("eternal_braid.main.load_settings", return_value=make_mock_settings()):
            result = runner.invoke(app, ["upsert", str(md_file)])

        assert result.exit_code == 1, f"Expected exit 1, got {result.exit_code}. Output: {result.output}"
        assert "Error" in result.output or "error" in result.output.lower()

    def test_upsert_missing_title_exits_1(self, tmp_path):
        """Contract: Frontmatter missing title field — exit 1, output contains 'Error'."""
        md_file = tmp_path / "no-title.md"
        md_file.write_text(
            "---\nslug: no-title-post\ndescription: A post without title\n---\nBody."
        )

        with patch("eternal_braid.main.load_settings", return_value=make_mock_settings()):
            result = runner.invoke(app, ["upsert", str(md_file)])

        assert result.exit_code == 1, f"Expected exit 1, got {result.exit_code}. Output: {result.output}"
        assert "Error" in result.output or "error" in result.output.lower()

    def test_upsert_missing_description_exits_1(self, tmp_path):
        """Contract: Frontmatter missing description field — exit 1, output contains 'Error'."""
        md_file = tmp_path / "no-desc.md"
        md_file.write_text(
            "---\nslug: no-desc-post\ntitle: No Description Post\n---\nBody."
        )

        with patch("eternal_braid.main.load_settings", return_value=make_mock_settings()):
            result = runner.invoke(app, ["upsert", str(md_file)])

        assert result.exit_code == 1, f"Expected exit 1, got {result.exit_code}. Output: {result.output}"
        assert "Error" in result.output or "error" in result.output.lower()
