# SDD Workflow: Specification-Driven Development with Agents

This document defines the strict SDD (Specification-Driven Development) process for eternal-braid. All development must follow this workflow.

## Agent Definitions

The project uses four specialized agents located in `.claude/agents/`:

1. **architect** — Writes specifications (intent, roadmap, contract, tasks)
2. **test-writer** — Writes failing tests (red phase)
3. **executor** — Writes production code to pass tests (green phase)
4. **auditor** — Validates implementation against contract

## The Workflow

### Phase 1: Architecture (Architect Agent)

**When:** Starting a new feature or phase of work

**Input:** User request or product requirements

**Process:**
1. Read existing context: `CLAUDE.md`, `intent.md`, all frozen specs in `specifications/`
2. Create new spec directory: `specifications/XX_feature_name/`
3. Write four files:
   - `intent.md` — What and why (plain language, <300 words)
   - `roadmap.md` — Ordered sub-steps with completion criteria
   - `contract.md` — Full technical specification:
     - Database schema changes (Drizzle)
     - API endpoint contracts (method, path, types, auth, errors)
     - Component interfaces (props, events, slots)
     - Type definitions
     - **Test specifications** — for EVERY contract item:
       - Test file names and test function names
       - Input → expected output
       - Edge cases to cover
       - Required fixtures/mocks
   - `tasks.md` — TDD checklist in order:
     ```
     [ ] Write tests for X (red phase)
     [ ] Implement X (green phase)
     [ ] Verify tests pass
     ```

**Output:** Frozen specification in `specifications/XX_feature_name/`

**Rules:**
- Every API endpoint, function, and component MUST have test specifications
- Never modify frozen specs; create amendments with new spec numbers
- Minimal interfaces; no "just in case" features
- Specify auth requirements for all endpoints
- Include migration approach for DB changes

---

### Phase 2: Test Writing (Test-Writer Agent)

**When:** After architect freezes a contract, before any production code

**Input:** Frozen contract from `specifications/XX_name/contract.md`

**Process:**
1. Read the contract's test specifications
2. Create test files in `tests/`:
   - `tests/unit/` — Isolated function/utility tests (Vitest)
   - `tests/integration/` — API endpoint and DB tests (Vitest)
   - `tests/e2e/` — End-to-end flows (Playwright)
3. Write tests that cover:
   - Every test case from contract
   - Every edge case from contract
   - Proper mocking (DB, S3, external APIs for unit tests)
4. Run tests and **confirm they all FAIL**

**Output:**
- Test files in `tests/`
- Confirmation: "X tests written, X failing (red phase confirmed)"

**Rules:**
- Write ONLY tests, never production code
- Tests must fail initially (red phase)
- Mock external dependencies in unit tests
- Use test database for integration tests
- Every test references its contract item in comments
- If a test passes before implementation, flag it as an issue

---

### Phase 3: Implementation (Executor Agent)

**When:** After test-writer confirms red phase

**Input:**
- Failing tests in `tests/`
- Frozen contract
- Task list from `specifications/XX_name/tasks.md`

**Process:**
1. Work through tasks.md in order
2. For each task:
   - Read the relevant failing test(s)
   - Write minimum code to pass those tests
   - Run test suite to confirm green
   - Mark task complete
3. After all tasks, run full test suite

**Output:**
- Production code in `src/`
- Confirmation: "X tests passing, 0 failing (green phase confirmed)"

**Rules:**
- Never modify tests
- Never modify specs
- Match contract signatures exactly
- Use project tech stack (SvelteKit, Drizzle, etc.)
- TypeScript strict mode
- Follow SvelteKit conventions:
  - API routes: `src/routes/api/**/+server.ts`
  - Page server logic: `src/routes/**/+page.server.ts`
  - Client components: `src/routes/**/+page.svelte`
  - Shared code: `src/lib/`
- Flag ambiguities; don't guess silently

---

### Phase 3.5: Commit (Executor Agent, after green phase)

**When:** Immediately after the executor confirms all tests pass

**Process:**
1. Stage only production code and test files changed in this spec (`src/`, `tests/`, `drizzle/migrations/`)
2. Do NOT stage spec files (`specifications/`) — they accumulate across phases and should be committed separately
3. Write a single commit message: `"Implement <spec-name> (#XX)"` — one line, no body needed
4. Confirm commit hash in output

**Rules:**
- One commit per completed spec phase (green phase = commit)
- Never batch multiple spec implementations into one commit
- If the executor touches files outside the spec's scope, flag them rather than staging blindly
- The auditor runs AFTER the commit; a FAIL verdict means a follow-up fix commit, not amending

---

### Phase 4: Audit (Auditor Agent)

**When:** After executor confirms green phase

**Input:**
- Frozen spec from `specifications/XX_name/`
- Implementation in `src/`
- Tests in `tests/`

**Process:**
1. Run full test suite yourself
2. Check every contract item is implemented
3. Check every specified test exists and passes
4. Check for deviations from contract
5. Check edge cases are covered
6. Write audit report

**Output:** `specifications/XX_name/audit.md` with:
- **Contract Alignment Table** — every item checked
- **Test Coverage Table** — every specified test verified
- **Edge Cases Table** — all cases from contract covered
- **Deviations** — any differences from contract
- **Observations** — code quality, potential issues
- **Verdict:** PASS | PASS WITH NOTES | FAIL

**Verdicts:**
- **PASS** — All contract items implemented, all tests pass, no deviations
- **PASS WITH NOTES** — Complete but with minor deviations or extras
- **FAIL** — Missing items, failing tests, or incorrect implementation

**Rules:**
- Be thorough and specific (file paths, line numbers)
- Run tests yourself, don't trust reports
- Deviations aren't always failures
- Missing contract items = always FAIL
- Extra features not in contract = PASS WITH NOTES (flag for scope creep)

---

## Workflow Enforcement

### ❌ NEVER:
- Write production code without tests first
- Write tests without a frozen contract
- Modify frozen specs (create amendments instead)
- Skip agents or phases
- Use generic summaries instead of audit.md
- Commit untested code
- Modify tests to make them pass (fix code instead)
- Batch multiple spec completions into one commit

### ✅ ALWAYS:
- Follow the order: Architect → Test-Writer → Executor → **Commit** → Auditor
- Write tests first (red phase)
- Make tests pass with minimum code (green phase)
- Commit immediately after green phase, before audit
- Validate with audit (audit phase)
- Reference contract items in tests and code
- Use test database for integration tests
- Mock external dependencies in unit tests

---

## Artifacts by Phase

| Phase | Agent | Artifacts |
|-------|-------|-----------|
| Architecture | architect | `specifications/XX_name/{intent,roadmap,contract,tasks}.md` |
| Red Phase | test-writer | `tests/{unit,integration,e2e}/**/*.test.ts` |
| Green Phase | executor | `src/**/*.ts`, `src/**/*.svelte` |
| **Commit** | executor | git commit `"Implement <spec-name> (#XX)"` |
| Validation | auditor | `specifications/XX_name/audit.md` |

---

## Example Workflow

```
User: "Add user authentication"

1. Claude invokes architect agent
   → Creates specifications/04_authentication/
   → Writes intent.md, roadmap.md, contract.md, tasks.md
   → Contract includes detailed test specifications

2. Claude invokes test-writer agent
   → Creates tests/integration/auth/session.test.ts
   → Creates tests/integration/auth/lucia.test.ts
   → Runs tests: "15 tests written, 15 failing ✅"

3. Claude invokes executor agent
   → Implements src/lib/auth.ts
   → Implements src/hooks.server.ts
   → Runs tests: "15 tests passing, 0 failing ✅"
   → Commits: "Implement authentication (#04)"

4. Claude invokes auditor agent
   → Checks all contract items
   → Verifies all test cases
   → Writes specifications/04_authentication/audit.md
   → Verdict: PASS ✅
```

---

## Red Flags

If you see any of these, the SDD process was violated:

- Production code exists without corresponding tests
- Summary files instead of audit.md (e.g., `IMPLEMENTATION_SUMMARY.md`)
- Tests written after production code
- Missing test files for contract items
- Agents used out of order
- Frozen specs modified instead of amended

**Action:** Stop and restart with proper SDD workflow.

---

## Testing Strategy

### Unit Tests (`tests/unit/`)
- **Purpose:** Test isolated functions and utilities
- **Mocks:** Database, S3, external APIs
- **Framework:** Vitest
- **Example:** `tests/unit/lib/markdown.test.ts`

### Integration Tests (`tests/integration/`)
- **Purpose:** Test API endpoints, database operations, service layers
- **Setup:** Test database with fixtures
- **Mocks:** S3, external APIs (NOT database)
- **Framework:** Vitest with SvelteKit test utilities
- **Example:** `tests/integration/api/posts.test.ts`

### E2E Tests (`tests/e2e/`)
- **Purpose:** Test full user flows through UI
- **Setup:** Full stack with seeded test database
- **Framework:** Playwright
- **Example:** `tests/e2e/blog-post-flow.spec.ts`

### Coverage Requirements
- **Minimum:** 90% coverage for service layer and API routes
- **Contract:** Every contract item must have at least one test
- **Edge Cases:** All edge cases from contract must be covered

---

## Spec Numbering

Specs are numbered sequentially:

```
specifications/
├── 01_project_setup/
├── 02_database_setup/
├── 03_api_layer/
├── 04_authentication/     ← next spec
└── ...
```

When amending a frozen spec, create a new spec:
```
05_api_amendments/
  intent.md: "Amends: 03_api_layer"
```

---

## Summary

**SDD ensures:**
1. Complete specifications before implementation
2. Tests written before production code (TDD)
3. Minimal, contract-driven implementations
4. Validated compliance with specifications
5. High test coverage and quality
6. Clear audit trail

**Follow this process religiously.** Deviations introduce technical debt, scope creep, and bugs.
