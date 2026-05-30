# Contract: specifications/07_cli_tool/contract.md
"""Unit tests for eternal_braid.s3 — upload_post and delete_post with mocked boto3.

All tests in this file are RED phase: they will fail until s3.py is implemented.
Uses unittest.mock.MagicMock for boto3 S3 client (or moto where appropriate).
"""
from unittest.mock import MagicMock, patch

import pytest
from botocore.exceptions import ClientError

from eternal_braid.s3 import delete_post, upload_post


def make_client_error(code: str, message: str = "Error") -> ClientError:
    """Helper: construct a botocore ClientError with given error code."""
    return ClientError(
        error_response={"Error": {"Code": code, "Message": message}},
        operation_name="TestOperation",
    )


class TestUploadPost:
    """Contract: upload_post uploads content to S3 at posts/{slug}.md."""

    def test_upload_post_puts_object(self):
        """Contract: put_object called with correct Key, Body, and ContentType."""
        mock_client = MagicMock()

        result = upload_post(
            slug="my-post",
            content=b"# Hello",
            bucket="test-bucket",
            region="us-east-1",
            s3_client=mock_client,
        )

        mock_client.put_object.assert_called_once_with(
            Bucket="test-bucket",
            Key="posts/my-post.md",
            Body=b"# Hello",
            ContentType="text/markdown; charset=utf-8",
        )

    def test_upload_post_returns_s3_key(self):
        """Contract: Return value is always 'posts/{slug}.md'."""
        mock_client = MagicMock()

        result = upload_post(
            slug="my-post",
            content=b"# Hello",
            bucket="test-bucket",
            region="us-east-1",
            s3_client=mock_client,
        )

        assert result == "posts/my-post.md"

    def test_s3_key_pattern(self):
        """Contract: S3 key pattern is always posts/{slug}.md."""
        mock_client = MagicMock()
        slug = "some-blog-post"

        result = upload_post(
            slug=slug,
            content=b"content",
            bucket="my-bucket",
            region="us-east-1",
            s3_client=mock_client,
        )

        assert result == f"posts/{slug}.md"
        call_kwargs = mock_client.put_object.call_args[1]
        assert call_kwargs["Key"] == f"posts/{slug}.md"

    def test_upload_post_raises_runtime_error_on_client_error(self):
        """Contract: boto3 ClientError is caught and re-raised as RuntimeError with 'S3 error'."""
        mock_client = MagicMock()
        mock_client.put_object.side_effect = make_client_error("AccessDenied", "Access Denied")

        with pytest.raises(RuntimeError, match="S3 error"):
            upload_post(
                slug="my-post",
                content=b"# Hello",
                bucket="test-bucket",
                region="us-east-1",
                s3_client=mock_client,
            )


class TestDeletePost:
    """Contract: delete_post deletes S3 object at posts/{slug}.md."""

    def test_delete_post_calls_delete_object(self):
        """Contract: delete_object called with correct Bucket and Key."""
        mock_client = MagicMock()

        delete_post(
            slug="my-post",
            bucket="test-bucket",
            region="us-east-1",
            s3_client=mock_client,
        )

        mock_client.delete_object.assert_called_once_with(
            Bucket="test-bucket",
            Key="posts/my-post.md",
        )

    def test_delete_post_existing(self):
        """Contract: Successful delete_object call does not raise."""
        mock_client = MagicMock()

        # Should not raise
        delete_post(
            slug="my-post",
            bucket="test-bucket",
            region="us-east-1",
            s3_client=mock_client,
        )
        mock_client.delete_object.assert_called_once()

    def test_delete_post_not_found_no_such_key(self):
        """Contract: NoSuchKey ClientError is silently ignored (object may already be gone)."""
        mock_client = MagicMock()
        mock_client.delete_object.side_effect = make_client_error("NoSuchKey", "The specified key does not exist.")

        # Should NOT raise — NoSuchKey is expected and silently swallowed
        delete_post(
            slug="my-post",
            bucket="test-bucket",
            region="us-east-1",
            s3_client=mock_client,
        )

    def test_delete_post_raises_on_other_client_error(self):
        """Contract: Non-NoSuchKey ClientError is re-raised as RuntimeError."""
        mock_client = MagicMock()
        mock_client.delete_object.side_effect = make_client_error("AccessDenied", "Access Denied")

        with pytest.raises(RuntimeError):
            delete_post(
                slug="my-post",
                bucket="test-bucket",
                region="us-east-1",
                s3_client=mock_client,
            )
