# Tasks: Python CLI Tool

TDD order: write failing tests first (red), then implement (green), then verify.

---

## Phase 1: Scaffold

- [ ] Create `cli/` directory at repo root with the structure defined in contract.md
- [ ] Write `cli/pyproject.toml` with all dependencies from contract.md (includes `pydantic>=2.0`, `pydantic-settings>=2.0`, `python-frontmatter>=1.0.0`; no `python-dotenv`, no `PyYAML` direct dependency)
- [ ] Write `cli/cli/__init__.py` (empty)
- [ ] Write `cli/cli/__main__.py` entry point that imports and runs the typer app
- [ ] Write `cli/cli/main.py` with a Typer app instance and no commands yet
- [ ] Verify: `pip install -e ./cli` succeeds and `posts --help` prints help text

---

## Phase 2: Configuration module

- [ ] Write tests for `config.py` (`cli/tests/unit/test_config.py`) — red phase
  - `test_load_settings_from_env`
  - `test_load_settings_from_dot_env_file`
  - `test_load_settings_env_overrides_dot_env`
  - `test_load_settings_missing_database_url_exits`
  - `test_load_settings_missing_bucket_exits`
  - `test_load_settings_custom_region`
- [ ] Implement `cli/cli/config.py` using `pydantic-settings` `BaseSettings` with `SettingsConfigDict(env_file=".env", extra="ignore")` — green phase
- [ ] Verify all `test_config.py` tests pass

---

## Phase 3: Frontmatter parser

- [ ] Write tests for `frontmatter.py` (`cli/tests/unit/test_frontmatter.py`) — red phase
  - `test_parse_full_frontmatter`
  - `test_parse_minimal_frontmatter`
  - `test_parse_no_frontmatter_raises`
  - `test_parse_missing_slug_raises`
  - `test_parse_invalid_slug_raises`
  - `test_parse_slug_with_valid_format`
  - `test_parse_missing_title_raises`
  - `test_parse_missing_description_raises`
  - `test_parse_empty_title_raises`
  - `test_parse_malformed_yaml_raises`
  - `test_parse_tags_defaults_to_empty_list`
  - `test_parse_published_defaults_to_false`
  - `test_parse_body_stripped`
  - `test_parse_tags_as_strings`
  - `test_slug_from_frontmatter_not_filename`
- [ ] Implement `cli/cli/frontmatter.py` using `python-frontmatter` for parsing and a Pydantic `BaseModel` for validation — green phase
  - `Frontmatter` model: `slug` (required, regex-validated), `title` (required, non-empty), `description` (required, non-empty), `tags` (default `[]`), `published` (default `False`)
  - Slug comes from frontmatter `slug:` key, never from the filename
- [ ] Verify all `test_frontmatter.py` tests pass

---

## Phase 4: Database module

- [ ] Write tests for `db.py` (`cli/tests/unit/test_db.py`) — red phase
  - `test_upsert_post_insert_new`
  - `test_upsert_post_update_existing`
  - `test_ensure_post_stats_calls_correct_sql`
  - `test_sync_tags_deletes_existing`
  - `test_sync_tags_inserts_new_tags`
  - `test_sync_tags_empty_list`
  - `test_delete_post_returns_true_when_found`
  - `test_delete_post_returns_false_when_not_found`
  - `test_list_posts_no_filter`
  - `test_list_posts_drafts_only`
  - `test_list_posts_published_only`
  - `test_list_posts_both_flags_raises`
  - `test_set_published_true_returns_true`
  - `test_set_published_false_when_not_found`
  - `test_set_published_passes_correct_value`
- [ ] Implement `cli/cli/db.py` using plain psycopg (no SQLAlchemy); `PostRow` and `PostListRow` are Pydantic `BaseModel` subclasses — green phase
- [ ] Verify all `test_db.py` tests pass

---

## Phase 5: S3 module

- [ ] Write tests for `s3.py` (`cli/tests/unit/test_s3.py`) — red phase
  - `test_upload_post_puts_object`
  - `test_upload_post_returns_s3_key`
  - `test_upload_post_raises_runtime_error_on_client_error`
  - `test_delete_post_calls_delete_object`
  - `test_delete_post_ignores_no_such_key`
  - `test_delete_post_raises_on_other_client_error`
- [ ] Implement `cli/cli/s3.py` — green phase
- [ ] Verify all `test_s3.py` tests pass

---

## Phase 6: `posts upsert` command — integration tests

- [ ] Write integration tests for upsert (`cli/tests/integration/test_upsert.py`) — red phase
  - `test_upsert_creates_new_post`
  - `test_upsert_updates_existing_post`
  - `test_sync_tags_replaces_old_tags`
  - `test_upsert_command_end_to_end`
  - `test_upsert_command_missing_slug_exits_1`
  - `test_upsert_command_invalid_slug_exits_1`
  - `test_upsert_command_missing_title_exits_1`
  - `test_upsert_command_file_not_found`
- [ ] Implement `posts upsert` command in `cli/cli/main.py` — green phase
  - Slug is read from `fm.slug` (frontmatter), not from the filename
  - No `--config` option; configuration loaded via `load_settings()` from env / `.env`
- [ ] Verify all `test_upsert.py` tests pass

---

## Phase 7: `posts delete` command — integration tests

- [ ] Write integration tests for delete (`cli/tests/integration/test_delete.py`) — red phase
  - `test_delete_removes_db_row`
  - `test_delete_returns_false_for_missing_slug`
  - `test_delete_command_end_to_end`
  - `test_delete_command_slug_not_found`
  - `test_delete_command_prompts_without_yes`
- [ ] Implement `posts delete` command in `cli/cli/main.py` — green phase (no `--config` option; use `load_settings()`)
- [ ] Verify all `test_delete.py` tests pass

---

## Phase 8: `posts list` command — integration tests

- [ ] Write integration tests for list (`cli/tests/integration/test_list.py`) — red phase
  - `test_list_returns_all_posts`
  - `test_list_drafts_only`
  - `test_list_published_only`
  - `test_list_empty`
  - `test_list_both_flags_exits_1`
- [ ] Implement `posts list` command in `cli/cli/main.py` — green phase (no `--config` option; use `load_settings()`)
- [ ] Verify all `test_list.py` tests pass

---

## Phase 9: `posts publish` and `posts unpublish` commands — integration tests

- [ ] Write integration tests for publish/unpublish (`cli/tests/integration/test_publish.py`) — red phase
  - `test_publish_sets_published_true`
  - `test_publish_not_found_exits_1`
  - `test_publish_idempotent`
  - `test_unpublish_sets_published_false`
  - `test_unpublish_not_found_exits_1`
  - `test_unpublish_idempotent`
- [ ] Implement `posts publish` command in `cli/cli/main.py` — green phase (no `--config` option; use `load_settings()`)
- [ ] Implement `posts unpublish` command in `cli/cli/main.py` — green phase (no `--config` option; use `load_settings()`)
- [ ] Verify all `test_publish.py` tests pass

---

## Phase 10: Final verification

- [ ] Run full unit test suite: `pytest cli/tests/unit/ -v`
- [ ] Verify unit test coverage >= 90%: `pytest cli/tests/unit/ --cov=cli --cov-report=term-missing`
- [ ] Run full integration test suite: `pytest cli/tests/integration/ -v`
- [ ] Verify zero test failures across all test files
- [ ] Verify `posts --help` shows all five subcommands
- [ ] Verify `posts upsert --help`, `posts delete --help`, `posts list --help`, `posts publish --help`, `posts unpublish --help` each show correct arguments and options
