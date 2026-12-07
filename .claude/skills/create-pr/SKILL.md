---
name: create-pr
description: Prepare and open a Pull Request in the SEvent Frontend repo following the team process - verify branch and commits, scan for secrets, check PR size, make sure the Backend endpoints used are merged, run the same checks as CI (lint, format, typecheck, tests + coverage, build), write the title and description from the PR template, push, create the PR with gh and watch CI. Use when the user says "tạo PR", "mở PR", "prepare PR", "push rồi tạo PR", "xong việc rồi", or types /create-pr.
---

# Create a Pull Request – SEvent Frontend

Base rules: `/contribute` (`.claude/skills/contribute/SKILL.md`). Talk to the user in Vietnamese; the PR title is in English, the description in Vietnamese.

Go step by step. When a step fails, **stop, tell the user, fix it, then continue**. Never skip a step to go faster.

## 1. Branch and issue

```bash
git branch --show-current
git status -s
gh pr view --json url,number 2>/dev/null     # PR already exists for this branch?
```

- On `main` → never open a PR from `main`. Ask for the issue number, create `<type>/<issue>-<desc>` and move the unpushed commits onto it.
- Branch must match `^(feat|fix|docs|refactor|test|chore|ci)/[0-9]+-[a-z0-9]+(-[a-z0-9]+)*$`. Wrong and **not pushed** → `git branch -m <correct-name>`. Already pushed → create a correctly named branch from HEAD, push it, ask the user to delete the old one.
- Read the issue from the branch number: `gh issue view <n>` (title, description, FR).
- A PR already exists → only push new commits and jump to step 8.

## 2. Uncommitted changes

Group changed files by purpose, propose the commit list to the user, commit after they agree. One purpose per commit, selective staging, Conventional Commits message with `Refs #<issue>`. Dependency changes (`package.json` + `package-lock.json`) go in their own `chore(deps)` commit. Never commit `build/`, `.react-router/`, `coverage/`, `node_modules/`, or `.env`.

## 3. Sync with main

```bash
git fetch origin
git log --oneline HEAD..origin/main
```

- New commits on `main` and branch **not pushed** → `git rebase origin/main`.
- Branch already pushed → `git merge origin/main` (rebasing would require a force push, which is forbidden).
- `package-lock.json` conflict → take `main`'s version, re-run `npm install`, commit the regenerated lock file.

## 4. Review commits and diff

```bash
git log --format='%h %s%n%b' origin/main..HEAD
git diff --stat origin/main...HEAD
git diff --shortstat origin/main...HEAD -- . ':!package-lock.json'
```

- Every commit: `<type>(<scope>): <desc>`, one purpose, `Refs #<issue>`, no Claude co-author trailer or "Generated with Claude Code".
- Secrets: scan the diff for `.env`, tokens, API keys, hard-coded passwords. Found → stop and tell the user.
- No hard-coded `localhost` API URLs; no leftover `console.log`.
- Size > ~400 lines (excluding `package-lock.json`) → propose splitting before going on.
- Scope: nothing from the "KHÔNG làm" list (Backend `doc/srs/00-overview.md`).

## 5. Backend dependencies and evidence

- List the endpoints the diff calls and check each against the Backend's `doc/api-contract.md` (path, method, fields).
- An endpoint not yet on Backend `main` → find the Backend PR, link it in the description, and warn the user this PR must not be merged before that one is merged and deployed.
- UI change → the user must attach before/after screenshots (Claude cannot take them; write "cần bổ sung ảnh màn hình" in the description and remind the user).

## 6. Run the CI checks locally

```bash
npm ci
npm run lint
npm run format:check
npm run typecheck
npm run test:coverage
npm run build
```

All must pass. On format failures run `npm run format` and fold the fixes into the relevant commit. Note the coverage summary for the description; if the PR adds logic, coverage must not drop compared to `main`.

## 7. Title and description

- Title: Conventional Commits, ≤ 72 chars, describes the whole PR (it becomes the squash commit), e.g. `feat(auth): add login page and token storage (FR-CM-01)`.
- Description (Vietnamese): read `.github/pull_request_template.md` and fill **every** section:
  - **Tóm tắt**: 1–3 sentences on what and why, then `Closes #<issue>`.
  - **Thay đổi chính**: bullets grouped by purpose (pages, components, API calls).
  - **Liên quan**: FR code and the Backend PR link, or "Không".
  - **Ảnh màn hình**: before/after table; Claude cannot take screenshots – leave "cần bổ sung ảnh" and remind the user.
  - **Cách kiểm tra**: commands run + results, coverage, manual steps for the reviewer.
  - **Checklist**: tick only what was actually verified.
- Write the description to a temp file in the scratchpad, not in the repo.

**Show the title, description, and the list of commits to be pushed; wait for the user's OK** before pushing.

## 8. Push and create

```bash
git push -u origin HEAD
gh pr create --base main --title "<title>" --body-file <file> --assignee @me
```

Add labels/milestone only if they already exist (`gh label list`, `gh api repos/{owner}/{repo}/milestones`); never create new ones.

## 9. Watch CI

```bash
gh pr checks <n> --watch --interval 10
```

- Red → `gh run view <run-id> --log-failed`, fix, commit, push, repeat.
- Green → give the user the PR link, CI result with coverage, and remind them: attach screenshots, one other member must review and approve, merge with **Squash and merge** (after the Backend PR if any), delete the branch afterwards.
- Suggest a self-review before asking a teammate: open a **new** Claude Code session (not this one, it wrote the code) and run `/review-pr <n>` there.
- **Never merge the PR yourself.**
