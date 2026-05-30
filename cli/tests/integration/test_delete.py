# Contract: specifications/07_cli_tool/contract.md
"""Integration tests for the 'eb delete' command.

All tests in this file are RED phase: they will fail until main.py delete command is implemented.
Uses typer.testing.CliRunner with mocked boto3 and psycopg.
"""
from unittest.mock import MagicMock, patch

import pytest
from typer.testing import CliRunner

from eternal_braid.main import app

runner = CliRunner()


def make_mock_settings():
    mock = MagicMock()
    mock.database_url = "postgresql://test:test@localhost/testdb"
    mock.s3_bucket_name = "test-bucket"
    mock.aws_region = "us-east-1"
    return mock


class TestDeleteExistingPostWithYesFlag:
    """Contract: eb delete SLUG --yes skips confirmation, deletes, exits 0, prints 'Deleted:'."""

    def test_delete_existing_post_with_yes_flag(self):
        """Contract: --yes flag skips confirmation prompt; exit 0; 'Deleted:' in output."""
        with patch("eternal_braid.main.load_settings", return_value=make_mock_settings()), \
             patch("eternal_braid.main.delete_post_s3") as mock_s3_delete, \
             patch("eternal_braid.main.get_connection") as mock_get_conn, \
             patch("eternal_braid.main.delete_post_db", return_value=True) as mock_db_delete:

            mock_conn = MagicMock()
            mock_get_conn.return_value.__enter__ = MagicMock(return_value=mock_conn)
            mock_get_conn.return_value.__exit__ = MagicMock(return_value=False)

            result = runner.invoke(app, ["delete", "my-post", "--yes"])

        assert result.exit_code == 0, f"Expected exit 0, got {result.exit_code}. Output: {result.output}"
        assert "Deleted" in result.output
        assert "my-post" in result.output

    def test_delete_existing_post_with_y_shortflag(self):
        """Contract: -y short flag also skips confirmation; exit 0."""
        with patch("eternal_braid.main.load_settings", return_value=make_mock_settings()), \
             patch("eternal_braid.main.delete_post_s3"), \
             patch("eternal_braid.main.get_connection") as mock_get_conn, \
             patch("eternal_braid.main.delete_post_db", return_value=True):

            mock_conn = MagicMock()
            mock_get_conn.return_value.__enter__ = MagicMock(return_value=mock_conn)
            mock_get_conn.return_value.__exit__ = MagicMock(return_value=False)

            result = runner.invoke(app, ["delete", "my-post", "-y"])

        assert result.exit_code == 0


class TestDeletePostNotFound:
    """Contract: eb delete SLUG --yes with nonexistent slug exits 1."""

    def test_delete_post_not_found_exits_1(self):
        """Contract: DB delete returns False -> exit 1, output contains 'Post not found'."""
        with patch("eternal_braid.main.load_settings", return_value=make_mock_settings()), \
             patch("eternal_braid.main.delete_post_s3"), \
             patch("eternal_braid.main.get_connection") as mock_get_conn, \
             patch("eternal_braid.main.delete_post_db", return_value=False):

            mock_conn = MagicMock()
            mock_get_conn.return_value.__enter__ = MagicMock(return_value=mock_conn)
            mock_get_conn.return_value.__exit__ = MagicMock(return_value=False)

            result = runner.invoke(app, ["delete", "nonexistent-slug", "--yes"])

        assert result.exit_code == 1, f"Expected exit 1, got {result.exit_code}. Output: {result.output}"
        assert "Post not found" in result.output or "not found" in result.output.lower()


class TestDeleteConfirmationPrompt:
    """Contract: Without --yes flag, user is prompted for confirmation."""

    def test_delete_without_yes_flag_prompts(self):
        """Contract: Without --yes, confirmation prompt is shown."""
        with patch("eternal_braid.main.load_settings", return_value=make_mock_settings()), \
             patch("eternal_braid.main.delete_post_s3"), \
             patch("eternal_braid.main.get_connection") as mock_get_conn, \
             patch("eternal_braid.main.delete_post_db", return_value=True):

            mock_conn = MagicMock()
            mock_get_conn.return_value.__enter__ = MagicMock(return_value=mock_conn)
            mock_get_conn.return_value.__exit__ = MagicMock(return_value=False)

            # Send "n" to decline the confirmation prompt
            result = runner.invoke(app, ["delete", "my-post"], input="n\n")

        # User declined — should be Aborted and exit 0
        assert result.exit_code == 0, f"Expected exit 0 on abort, got {result.exit_code}. Output: {result.output}"
        assert "Aborted" in result.output or "abort" in result.output.lower()

    def test_delete_without_yes_confirms_with_y(self):
        """Contract: Without --yes, user enters 'y' -> deletion proceeds, exit 0."""
        with patch("eternal_braid.main.load_settings", return_value=make_mock_settings()), \
             patch("eternal_braid.main.delete_post_s3"), \
             patch("eternal_braid.main.get_connection") as mock_get_conn, \
             patch("eternal_braid.main.delete_post_db", return_value=True):

            mock_conn = MagicMock()
            mock_get_conn.return_value.__enter__ = MagicMock(return_value=mock_conn)
            mock_get_conn.return_value.__exit__ = MagicMock(return_value=False)

            result = runner.invoke(app, ["delete", "my-post"], input="y\n")

        assert result.exit_code == 0
        assert "Deleted" in result.output
