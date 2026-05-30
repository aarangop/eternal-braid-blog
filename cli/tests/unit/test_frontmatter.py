# Contract: specifications/07_cli_tool/contract.md
"""Unit tests for eternal_braid.frontmatter — Frontmatter model and parse_frontmatter().

All tests in this file are RED phase: they will fail until frontmatter.py is implemented.
No fixtures or mocks needed — these are pure function tests.
"""
import pytest

from eternal_braid.frontmatter import Frontmatter, parse_frontmatter


FULL_FRONTMATTER_MD = """\
---
slug: my-post
title: My Post
description: Short desc
tags:
  - tag1
  - tag2
published: true
---

# Heading

Body text here.
"""

MINIMAL_FRONTMATTER_MD = """\
---
slug: my-post
title: X
description: Y
---

Body.
"""


class TestParseFullFrontmatter:
    """Contract: All fields present including slug, tags, published=true."""

    def test_parse_full_frontmatter(self):
        """Contract: Full frontmatter parses to correct Frontmatter model."""
        fm, body = parse_frontmatter(FULL_FRONTMATTER_MD)

        assert fm.slug == "my-post"
        assert fm.title == "My Post"
        assert fm.description == "Short desc"
        assert fm.tags == ["tag1", "tag2"]
        assert fm.published is True
        assert body.startswith("# Heading")


class TestParseMinimalFrontmatter:
    """Contract: Only required fields; defaults applied for tags and published."""

    def test_parse_minimal_frontmatter(self):
        """Contract: Minimal frontmatter sets tags=[] and published=False by default."""
        fm, body = parse_frontmatter(MINIMAL_FRONTMATTER_MD)

        assert fm.slug == "my-post"
        assert fm.title == "X"
        assert fm.description == "Y"
        assert fm.tags == []
        assert fm.published is False


class TestParseTagsBehavior:
    """Contract: tags defaults and coercion behavior."""

    def test_parse_tags_default_empty_list(self):
        """Contract: Missing tags key produces empty list."""
        md = "---\nslug: my-post\ntitle: T\ndescription: D\n---\nBody"
        fm, _ = parse_frontmatter(md)
        assert fm.tags == []

    def test_parse_tags_as_strings(self):
        """Contract: Integer tag values in YAML are coerced to strings."""
        md = "---\nslug: my-post\ntitle: T\ndescription: D\ntags: [1, 2, 3]\n---\nBody"
        fm, _ = parse_frontmatter(md)
        assert fm.tags == ["1", "2", "3"]


class TestParsePublishedBehavior:
    """Contract: published defaults to False."""

    def test_parse_published_default_false(self):
        """Contract: Missing published key defaults to False."""
        md = "---\nslug: my-post\ntitle: T\ndescription: D\n---\nBody"
        fm, _ = parse_frontmatter(md)
        assert fm.published is False


class TestParseBodyStripping:
    """Contract: Body is the text after frontmatter block with leading/trailing whitespace stripped."""

    def test_parse_body_stripped(self):
        """Contract: Body starts with first non-whitespace content after closing ---."""
        md = "---\nslug: my-post\ntitle: T\ndescription: D\n---\n\n# Heading\n\nBody text"
        _, body = parse_frontmatter(md)
        assert body.startswith("# Heading")


class TestParseSlugValidation:
    """Contract: slug is required and must match ^[a-z0-9]+(?:-[a-z0-9]+)*$."""

    def test_parse_missing_slug_raises(self):
        """Contract: Frontmatter missing slug key raises ValueError containing 'slug'."""
        md = "---\ntitle: My Post\ndescription: Desc\n---\nBody"
        with pytest.raises(ValueError, match="slug"):
            parse_frontmatter(md)

    def test_parse_invalid_slug_raises(self):
        """Contract: Slug with spaces/uppercase fails regex validation."""
        md = "---\nslug: My Post Title\ntitle: T\ndescription: D\n---\nBody"
        with pytest.raises(ValueError, match="[Ii]nvalid slug"):
            parse_frontmatter(md)

    def test_parse_valid_slug_formats(self):
        """Contract: Valid slug formats: 'my-post', 'post-123', single char 'a'."""
        for slug in ["my-first-post", "post-123", "a", "my-first-post-2024"]:
            md = f"---\nslug: {slug}\ntitle: T\ndescription: D\n---\nBody"
            fm, _ = parse_frontmatter(md)
            assert fm.slug == slug

    def test_parse_slug_with_valid_format(self):
        """Contract: 'my-first-post-2024' is a valid slug format."""
        md = "---\nslug: my-first-post-2024\ntitle: T\ndescription: D\n---\nBody"
        fm, _ = parse_frontmatter(md)
        assert fm.slug == "my-first-post-2024"

    def test_slug_from_frontmatter_not_filename(self):
        """Contract: Slug is read from frontmatter slug: key, not from any filename context."""
        # The parse_frontmatter function takes content only — no filename parameter.
        # Passing content that would normally come from a file named "other.md"
        # should still use the frontmatter slug.
        md = "---\nslug: post-slug\ntitle: T\ndescription: D\n---\nBody"
        fm, _ = parse_frontmatter(md)
        assert fm.slug == "post-slug"


class TestParseTitleValidation:
    """Contract: title is required and must be non-empty."""

    def test_parse_missing_title_raises(self):
        """Contract: Frontmatter missing title key raises ValueError containing 'title'."""
        md = "---\nslug: my-post\ndescription: D\n---\nBody"
        with pytest.raises(ValueError, match="title"):
            parse_frontmatter(md)

    def test_parse_empty_title_raises(self):
        """Contract: Whitespace-only title fails non-empty validator."""
        md = "---\nslug: my-post\ntitle: '   '\ndescription: D\n---\nBody"
        with pytest.raises(ValueError):
            parse_frontmatter(md)


class TestParseDescriptionValidation:
    """Contract: description is required and must be non-empty."""

    def test_parse_missing_description_raises(self):
        """Contract: Frontmatter missing description key raises ValueError containing 'description'."""
        md = "---\nslug: my-post\ntitle: T\n---\nBody"
        with pytest.raises(ValueError, match="description"):
            parse_frontmatter(md)

    def test_parse_empty_description_raises(self):
        """Contract: Whitespace-only description fails non-empty validator."""
        md = "---\nslug: my-post\ntitle: T\ndescription: '   '\n---\nBody"
        with pytest.raises(ValueError):
            parse_frontmatter(md)


class TestParseMissingFrontmatterDelimiter:
    """Contract: File without --- delimiters raises ValueError for missing required fields."""

    def test_parse_missing_frontmatter_delimiter_raises(self):
        """Contract: Content with no --- delimiters has no frontmatter; raises ValueError."""
        md = "# Just a heading\n\nSome content without frontmatter."
        with pytest.raises(ValueError):
            parse_frontmatter(md)


class TestParseMalformedYaml:
    """Contract: Malformed YAML in frontmatter raises ValueError wrapping YAMLError."""

    def test_parse_malformed_yaml_raises(self):
        """Contract: Unclosed YAML construct raises ValueError containing 'Malformed frontmatter'."""
        md = "---\ntitle: [unclosed\n---\nBody"
        with pytest.raises(ValueError, match="[Mm]alformed frontmatter"):
            parse_frontmatter(md)
