"""Frontmatter parser module.

Contract: specifications/07_cli_tool/contract.md
"""
import re

import frontmatter as pyfrontmatter
import yaml
from pydantic import BaseModel, ValidationError, field_validator


SLUG_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")


class Frontmatter(BaseModel):
    slug: str
    title: str
    description: str
    tags: list[str] = []
    published: bool = False
    pinned: bool = False

    @field_validator("slug")
    @classmethod
    def slug_must_be_url_safe(cls, v: str) -> str:
        if not SLUG_RE.match(v):
            raise ValueError(
                f"Invalid slug '{v}': must match ^[a-z0-9]+(?:-[a-z0-9]+)*$"
            )
        return v

    @field_validator("title", "description")
    @classmethod
    def must_be_non_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("must be a non-empty string")
        return v

    @field_validator("tags", mode="before")
    @classmethod
    def coerce_tags_to_strings(cls, v: object) -> list[str]:
        if v is None:
            return []
        return [str(item) for item in v]


def parse_frontmatter(content: str) -> tuple["Frontmatter", str]:
    """
    Extract and validate YAML frontmatter from a Markdown string.

    Returns:
        A tuple of (Frontmatter, body).

    Raises:
        ValueError: If frontmatter is missing, malformed, or invalid.
    """
    try:
        post = pyfrontmatter.loads(content)
    except yaml.YAMLError as exc:
        raise ValueError(f"Malformed frontmatter: {exc}") from exc

    metadata = dict(post.metadata)
    body = post.content.strip()

    try:
        fm = Frontmatter(**metadata)
    except ValidationError as exc:
        raise ValueError(str(exc)) from exc

    return fm, body
