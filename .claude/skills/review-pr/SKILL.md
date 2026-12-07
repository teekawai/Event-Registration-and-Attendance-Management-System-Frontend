---
name: review-pr
description: Review a Pull Request in the SEvent Frontend repo against the team checklist - process, CI and coverage, match with the use case UI and the Backend API contract, React Router and folder conventions, UI states, TypeScript quality, tests, security - then draft specific comments with file:line and post them to GitHub with gh once the user agrees. Use when the user says "review PR", "xem PR #12", "check PR của X", "đánh giá PR", or types /review-pr <number>.
---

# Review a Pull Request – SEvent Frontend

Base rules: `/contribute`. Talk to the user in Vietnamese; review comments are written in Vietnamese.

The lecturer grades **peer review evidence**: every review has at least one specific comment (never just "LGTM") and is posted from the reviewer's (the user's) account. Never merge. Never approve unless the user explicitly says so.

## 0. Fresh session only

A review must not run in the session that wrote the code: that session carries the author's context and assumptions and tends to miss its own mistakes.

- If this conversation created or edited files that are in the PR (or opened the PR with `/create-pr`), **stop**. Tell the user to open a new Claude Code session (new terminal running `claude`, or `/clear`) and run `/review-pr <n>` there.
- Self-review (the user is the PR author) is encouraged before asking a teammate, but only in a fresh session, posted as a comment. It never replaces the teammate's approval.

## 1. Gather the PR

PR number from the argument; otherwise the PR of the current branch (`gh pr view --json number`).

```bash
gh pr view <n> --json number,title,body,author,headRefName,headRefOid,additions,deletions,files,commits,statusCheckRollup,reviews,url
gh pr diff <n>
gh pr checks <n>
```

- If the user is the author (`gh api user --jq .login` == `author.login`), GitHub will not let them approve – post as a comment only.
- To run the app or checks, use a separate worktree so the user's work in progress is untouched:
  ```bash
  git fetch origin pull/<n>/head:pr-<n>
  git worktree add ../pr-<n> pr-<n>
  # inside ../pr-<n>: npm ci, then the checks from /contribute section 4 (or npm run dev to look at the UI)
  git worktree remove ../pr-<n> && git branch -D pr-<n>
  ```

## 2. Read the specs before the code

The specs live in the Backend repo (`doc/`): use a local clone next to this repo or `gh api repos/<owner>/Event-Registration-and-Attendance-Management-System-Backend/contents/<path> --jq .content | base64 -d`.

- Issue from `Closes #<n>` → `gh issue view <n>`.
- Every FR mentioned → `doc/srs/use-cases/FR-xx-nn-*.md` (flows, errors, data fields, "Giao diện" section, acceptance criteria).
- Endpoints used → `doc/api-contract.md`. Roles/permissions → permission matrix in `doc/srs/00-overview.md`.
- Related Backend PR in the description → check it is merged (`gh pr view <n> -R <owner>/<backend-repo> --json state`).

## 3. Checklist

### Process
- [ ] Title Conventional Commits ≤ 72 chars; branch `<type>/<issue>-<desc>`; `Closes #<issue>` present.
- [ ] Template fully filled; **before/after screenshots** for UI changes; related Backend PR linked.
- [ ] < ~400 lines excluding `package-lock.json`; one purpose per commit; dependency changes in their own commit.
- [ ] `build` and `pr-lint` green. Check the coverage table in the run's job summary: new logic with flat/lower coverage → ask where the tests are.

### Spec and contract
- [ ] Screens show the fields and actions the use case requires; error flows show the Vietnamese messages from the API.
- [ ] API calls match `api-contract.md` exactly (method, path, query params `page`, `pageSize`, `sort`, `q`, body fields); no invented endpoints.
- [ ] Endpoints used are merged and deployed on the Backend, or the PR clearly waits for them.
- [ ] Role-based UI (FR-CM-05) matches the permission matrix; it is UX only, not relied upon for security.
- [ ] Nothing from the "KHÔNG làm" list.

### Structure and React Router (`docs/agent.md`)
- [ ] Route modules thin: `meta()` + default export returning `<PageMain />`; UI in `components/<page>/`; shared pieces in `components/sharedcomponents/`.
- [ ] New routes registered in `app/routes.ts`, attached to the right layout with `layout()`; layouts render `<Outlet />`.
- [ ] Data loading/mutations use React Router idioms (loaders/actions/fetchers/forms) correctly – consult the `react-router` skill in `.agents/skills/` when unsure.
- [ ] Naming: `PascalCase.tsx` components, `snake_case_layout.tsx` layouts, `~/` imports.

### UI quality
- [ ] Loading, error, and empty states handled; buttons disabled while submitting; no double submit.
- [ ] All user-facing text in Vietnamese; dates shown in local time from UTC values.
- [ ] Tailwind classes used consistently; no inline style without reason; basic accessibility (labels, alt text, button vs link).

### TypeScript and code
- [ ] No `any`, no unexplained `@ts-ignore` / `eslint-disable`; types for API responses.
- [ ] No `console.log`, no dead code, no hard-coded `localhost` or secrets; API base URL from `import.meta.env.VITE_API_URL`.
- [ ] Hooks follow the rules (deps arrays correct, no conditional hooks).

### Tests
- [ ] Non-trivial logic (data mapping, API client, loaders/actions, role logic) has Vitest tests next to it.
- [ ] Tests assert behaviour, not implementation details.

## 4. Draft the comments

Each finding: `file:line`, what is wrong, **why** (cite FR/contract/`docs/agent.md`/CONTRIBUTING), and a suggested fix (short code if helpful). Classify:

- **Bắt buộc sửa** – wrong against spec or contract, security issue, broken UX flow, red CI.
- **Nên sửa** – convention deviation, maintainability, missing UI state.
- **Gợi ý (nit)** – minor, author's choice.

Always include at least one specific comment, even for a good PR (e.g. point to a well-done part at `file:line` and why it is right). Verdict: **Approve** / **Request changes** (any "bắt buộc sửa") / **Comment**.

Show the draft to the user in Vietnamese and **wait for their OK** before posting.

## 5. Post to GitHub

Line comments, batched into one review:

```bash
gh api repos/{owner}/{repo}/pulls/<n>/reviews --method POST --input <file.json>
```

`file.json` (write it in the scratchpad):

```json
{
  "commit_id": "<headRefOid>",
  "event": "COMMENT",
  "body": "Tóm tắt review + kết luận",
  "comments": [
    { "path": "app/components/login/LoginMain.tsx", "line": 42, "side": "RIGHT", "body": "..." }
  ]
}
```

- `event`: `COMMENT`, `REQUEST_CHANGES`, or `APPROVE` – `APPROVE` only when the user explicitly asks and is not the author.
- `line` must be a line inside the diff (`RIGHT` = new code); anything outside the diff goes into `body`.
- General comment only: `gh pr review <n> --comment --body-file <file>` (or `--request-changes`, `--approve`).

Finish by giving the user the PR link and a summary of what was posted. **Never merge.**
