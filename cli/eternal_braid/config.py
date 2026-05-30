"""Configuration module using pydantic-settings.

Contract: specifications/07_cli_tool/contract.md
"""

import sys

from pydantic import Field, ValidationError
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file="../.env", extra="ignore")

    database_url: str = Field(default=..., description="Database connection string")
    s3_bucket_name: str = Field(default=..., description="S3 bucket name")
    aws_region: str = Field(default="us-east-2", description="AWS region")


def load_settings() -> Settings:
    """
    Load configuration using pydantic-settings.

    Raises:
        SystemExit(1): If DATABASE_URL or S3_BUCKET_NAME are not set.
    """
    try:
        return Settings()
    except ValidationError as exc:
        for error in exc.errors():
            loc = error.get("loc", ())
            field = loc[0] if loc else "unknown"
            if field == "database_url":
                print("Error: DATABASE_URL is not set. Add it to .env or export it.")
            elif field == "s3_bucket_name":
                print("Error: S3_BUCKET_NAME is not set.")
            else:
                print(f"Error: {field} is not set.")
        sys.exit(1)
