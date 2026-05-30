# Contract: specifications/07_cli_tool/contract.md
"""Unit tests for eternal_braid.config — Settings and load_settings().

All tests in this file are RED phase: they will fail until config.py is implemented.
"""
import os
import pytest

from eternal_braid.config import Settings, load_settings


class TestLoadSettingsFromEnvVars:
    """Contract: Settings resolved from environment variables."""

    def test_load_settings_from_env_vars(self, monkeypatch):
        """Contract: DATABASE_URL and S3_BUCKET_NAME set as env vars populate Settings."""
        monkeypatch.setenv("DATABASE_URL", "postgresql://user:pass@host/db")
        monkeypatch.setenv("S3_BUCKET_NAME", "my-test-bucket")
        monkeypatch.delenv("AWS_REGION", raising=False)

        settings = load_settings()

        assert settings.database_url == "postgresql://user:pass@host/db"
        assert settings.s3_bucket_name == "my-test-bucket"
        # Contract: aws_region defaults to "us-east-1" when not set
        assert settings.aws_region == "us-east-1"

    def test_load_settings_aws_region_default(self, monkeypatch):
        """Contract: aws_region defaults to 'us-east-1' when AWS_REGION not set."""
        monkeypatch.setenv("DATABASE_URL", "postgresql://user:pass@host/db")
        monkeypatch.setenv("S3_BUCKET_NAME", "my-bucket")
        monkeypatch.delenv("AWS_REGION", raising=False)

        settings = load_settings()

        assert settings.aws_region == "us-east-1"

    def test_load_settings_custom_region(self, monkeypatch):
        """Contract: AWS_REGION env var overrides default 'us-east-1'."""
        monkeypatch.setenv("DATABASE_URL", "postgresql://user:pass@host/db")
        monkeypatch.setenv("S3_BUCKET_NAME", "my-bucket")
        monkeypatch.setenv("AWS_REGION", "eu-west-1")

        settings = load_settings()

        assert settings.aws_region == "eu-west-1"


class TestLoadSettingsFromDotEnvFile:
    """Contract: Settings resolved from a .env file in the current working directory."""

    def test_load_settings_from_dot_env_file(self, tmp_path, monkeypatch):
        """Contract: .env file in cwd is read when no env vars are set."""
        env_file = tmp_path / ".env"
        env_file.write_text(
            "DATABASE_URL=postgresql://file_user:pass@filehost/filedb\n"
            "S3_BUCKET_NAME=file-bucket\n"
        )
        monkeypatch.delenv("DATABASE_URL", raising=False)
        monkeypatch.delenv("S3_BUCKET_NAME", raising=False)
        monkeypatch.delenv("AWS_REGION", raising=False)
        monkeypatch.chdir(tmp_path)

        settings = load_settings()

        assert settings.database_url == "postgresql://file_user:pass@filehost/filedb"
        assert settings.s3_bucket_name == "file-bucket"

    def test_load_settings_env_vars_override_dot_env(self, tmp_path, monkeypatch):
        """Contract: env vars take precedence over .env file values (pydantic-settings default)."""
        env_file = tmp_path / ".env"
        env_file.write_text(
            "DATABASE_URL=postgresql://from_file:pass@host/db\n"
            "S3_BUCKET_NAME=file-bucket\n"
        )
        monkeypatch.chdir(tmp_path)
        monkeypatch.setenv("DATABASE_URL", "postgresql://from_env:pass@host/db")
        monkeypatch.setenv("S3_BUCKET_NAME", "env-bucket")

        settings = load_settings()

        # Contract: env var value wins
        assert settings.database_url == "postgresql://from_env:pass@host/db"
        assert settings.s3_bucket_name == "env-bucket"


class TestLoadSettingsMissingRequiredFields:
    """Contract: Missing DATABASE_URL or S3_BUCKET_NAME calls sys.exit(1)."""

    def test_load_settings_missing_database_url_raises(self, tmp_path, monkeypatch, capsys):
        """Contract: Missing DATABASE_URL causes SystemExit(1) with 'DATABASE_URL' in output."""
        monkeypatch.chdir(tmp_path)  # no .env file here
        monkeypatch.delenv("DATABASE_URL", raising=False)
        monkeypatch.delenv("S3_BUCKET_NAME", raising=False)
        monkeypatch.delenv("AWS_REGION", raising=False)

        with pytest.raises(SystemExit) as exc_info:
            load_settings()

        assert exc_info.value.code == 1
        captured = capsys.readouterr()
        assert "DATABASE_URL" in captured.out or "DATABASE_URL" in captured.err

    def test_load_settings_missing_bucket_name_raises(self, tmp_path, monkeypatch, capsys):
        """Contract: Missing S3_BUCKET_NAME causes SystemExit(1) with 'S3_BUCKET_NAME' in output."""
        monkeypatch.chdir(tmp_path)  # no .env file here
        monkeypatch.setenv("DATABASE_URL", "postgresql://user:pass@host/db")
        monkeypatch.delenv("S3_BUCKET_NAME", raising=False)
        monkeypatch.delenv("AWS_REGION", raising=False)

        with pytest.raises(SystemExit) as exc_info:
            load_settings()

        assert exc_info.value.code == 1
        captured = capsys.readouterr()
        assert "S3_BUCKET_NAME" in captured.out or "S3_BUCKET_NAME" in captured.err
