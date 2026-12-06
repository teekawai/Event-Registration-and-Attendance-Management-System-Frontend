---
name: contribute
description: Contribution rules for the SEvent Frontend (React Router 8 framework mode, Vite, Tailwind 4, TypeScript) - issue/branch/commit/PR workflow, folder structure, lint and format (ESLint, Prettier), tests and coverage (Vitest), CI, Definition of Done. Use when starting a task or issue, creating a branch, writing a commit message, running checks before pushing, fixing red CI, or when the user asks about "quy trình", "convention", "commit thế nào", "CI", "lint", "coverage". Trigger: /contribute
---

# SEvent Frontend – Contribution rules

The team is split into Backend and Frontend; this repo is the Frontend. The API, the business specs (SRS), and the API contract live in the Backend repo `Event-Registration-and-Attendance-Management-System-Backend` under `doc/`.

Source of truth: `docs/CONTRIBUTING.md` and `docs/agent.md` (folder structure). If they disagree with this skill, the repo docs win – tell the user so the skill gets fixed.

Related skills: `/create-pr` (prepare and open a PR), `/review-pr <number>` (review a PR), `react-router` in `.agents/skills/` (React Router APIs: loaders, actions, forms, fetchers…).

## Language

- Talk to the user in Vietnamese.
- Commit messages and PR titles: **English** (the PR title becomes the squash commit on `main`).
- PR descriptions, review comments, and all UI text: Vietnamese.
- Code identifiers (components, variables, routes): English, following the glossary in the Backend repo `doc/srs/00-overview.md` section 4.

## 1. Workflow for one task

```
issue → branch from latest main → code + tests → local checks (= CI) → commits → push → PR → self-review in a new session → teammate review → Squash and merge → delete branch
```

1. **Issue first.** Every task has an issue with an assignee. If there is none, ask the user for the issue number – never invent one.
2. **Branch** from the latest `main`:
   ```bash
   git switch main && git pull --ff-only
   git switch -c <type>/<issue>-<short-desc>
   ```
   CI enforces `^(feat|fix|docs|refactor|test|chore|ci)/[0-9]+-[a-z0-9]+(-[a-z0-9]+)*$`, e.g. `feat/21-login-page`.
3. **Task given as an FR code** (e.g. "làm FR-PA-04"): before writing code, read the use case `doc/srs/use-cases/FR-PA-04-*.md` (the "Giao diện" and data sections), the BRs it references, and the endpoints in `doc/api-contract.md` – all in the Backend repo (local clone next to this one, or `gh api repos/<owner>/Event-Registration-and-Attendance-Management-System-Backend/contents/doc/...`).
4. **Run the local checks (section 4) before pushing.** Do not ask for review while CI is red.
5. **Open the PR** with `/create-pr`.
6. **Self-review in a fresh session:** open a new Claude Code session and run `/review-pr <n>`. Never review in the session that wrote the code. Then ask a teammate to review.

## 2. Commits (Conventional Commits)

```
<type>(<scope>): <short imperative description>

[body: why, not what]

Refs #12
```

- `type`: `feat`, `fix`, `docs`, `refactor`, `test`, `chore`, `ci`.
- `scope`: business areas `auth`, `event`, `session`, `registration`, `attendance`, `feedback`, `certificate`, `xml`, `report`, plus `ui`, `layout`, `api`, `deps`. Omit it for repo-wide changes (`ci: ...`).
- Subject: English, imperative mood, lowercase start, no trailing period, whole line ≤ 72 chars, e.g. `feat(auth): add login page and token storage (FR-CM-01)`.
- **One commit = one purpose.** Never mix a feature with formatting or a dependency bump. Dependencies go in their own `chore(deps): ...` commit with `package.json` + `package-lock.json` together. If the message needs "and", split it; stage selectively.
- Use `npm` only (no yarn/pnpm).
- Each member commits with their own GitHub account (`git config user.email` = GitHub email).
- No `Co-Authored-By: Claude` trailer, no "Generated with Claude Code".

## 3. Code conventions (see `docs/agent.md`)

```
app/
├── routes.ts                 # routes, index, layout()
├── routes/<page>.tsx         # only meta() + default export returning <PageMain />
├── components/
│   ├── sharedcomponents/     # used by several pages (Button.tsx…)
│   └── <page>/               # <Page>Main.tsx + components only this page uses
├── layouts/<name>_layout.tsx # header/nav/footer + <Outlet />
└── assets/                   # images, video, audio
```

- Route modules stay thin: page metadata in `meta()`, UI in `components/<page>/`. Attach child routes to layouts with `layout()` in `app/routes.ts`.
- Component files `PascalCase.tsx`; layouts `snake_case_layout.tsx`; route modules lowercase. Import via the `~/` alias (→ `app/`).
- TypeScript `strict`; no `any`, no `@ts-ignore` without a written reason.
- API calls follow `doc/api-contract.md` exactly (paths, fields, error format) – never invent endpoints or fields. API base URL from `import.meta.env.VITE_API_URL`; never hard-code `localhost`. Never commit `.env`.
- Every data view handles loading, error (Vietnamese message from the API's ProblemDetails), and empty states.
- Role-based UI (FR-CM-05) is UX only; real authorization is enforced by the Backend.
- Using a new endpoint: merge only after the Backend PR is merged and deployed.

## 4. Local checks = CI

```bash
npm ci
npm run lint            # ESLint, --max-warnings 0
npm run format:check    # Prettier; on failure: npm run format
npm run typecheck       # react-router typegen && tsc
npm run test:coverage   # Vitest + v8 coverage (HTML at coverage/index.html)
npm run build
```

- **Lint:** ESLint (`eslint.config.js`): `@eslint/js` + `typescript-eslint` recommended + `react-hooks`, `consistent-type-imports`, unused vars must be prefixed `_`. Warnings fail CI. Disabling a rule needs a reason: `// eslint-disable-next-line <rule> -- <reason>`.
- **Format:** Prettier (`.prettierrc.json`: printWidth 100, double quotes, trailing commas) + `.editorconfig`. Markdown is not formatted. Fold formatting fixes into the commit that introduced the code.
- **Tests:** Vitest (`vitest.config.ts`, separate from `vite.config.ts` because the `reactRouter()` plugin cannot run under Vitest). Files `app/**/*.test.{ts,tsx}` next to the code under test. Prioritise data mapping, API client, loaders/actions, role logic.
- **Coverage:** no minimum threshold yet; a PR that adds logic must not lower coverage.

## 5. CI

| Workflow | Check | Runs on | Does |
|---|---|---|---|
| `.github/workflows/ci.yml` | `build` | PR to `main`, push to `main`, manual | the commands in section 4 (Node 24); coverage table in the job summary, HTML in artifact `coverage-report` |
| `.github/workflows/pr-checks.yml` | `pr-lint` | PR opened/edited/synchronized | PR title = Conventional Commits ≤ 72 chars; branch name format |

Red CI:
1. `gh run list --branch <branch>` → `gh run view <id> --log-failed`.
2. Reproduce with the same command locally, fix, commit, push.
3. `pr-lint` red: fix the title with `gh pr edit --title "..."`; wrong branch name → push a correctly named branch, open a new PR, close the old one.
4. Never weaken CI to get green (`continue-on-error`, deleting steps, `--no-verify`). Broken workflow → separate PR of type `ci`. `pr-checks.yml` is shared with the Backend repo; keep both copies identical.

There is **no branch protection**: GitHub will not stop a push to `main` or a merge on red CI. Everyone follows the rules manually.

## 6. Pull requests

- Title in commit format (Squash and merge turns it into the commit on `main`). Description follows `.github/pull_request_template.md`, with before/after screenshots for UI changes.
- Small: < ~400 changed lines excluding `package-lock.json`. Bigger → split.
- **Merge only when:** `build` + `pr-lint` are green, ≥ 1 approval from another member (GitHub does not let authors approve their own PR), the Backend endpoints it uses are merged and deployed. **Squash and merge**, then delete the branch.
- Review within 24 h with at least one specific comment – never just "LGTM" (peer review evidence is graded).

## 7. Never

- Push directly to `main`, `git push --force`.
- Commit `.env` or any secret.
- Build features listed under "KHÔNG làm" in the Backend's `doc/srs/00-overview.md`, or guess business rules – if the spec is missing or contradictory, ask the user.
- Deviate from the API contract; if the contract looks wrong, raise it with the Backend team instead of working around it.

## 8. Definition of Done

- [ ] Follows `docs/agent.md` structure; lint, format, typecheck clean.
- [ ] Matches the use case UI/data and the API contract; loading/error/empty states handled.
- [ ] Tests for non-trivial logic; coverage not lower.
- [ ] CI green, PR reviewed and merged, branch deleted.
- [ ] Deployed and verified on the deployed URL against the deployed API (not localhost – NFR-02).
