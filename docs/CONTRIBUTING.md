# SEvent Frontend – Quy ước làm việc

Quy ước branch/commit/PR giống team Backend (bản đầy đủ ở `doc/CONTRIBUTING.md` mục 9–11 của repo Backend); `pr-checks.yml` dùng chung, sửa thì sửa cả 2 bản. Claude Code đọc quy trình qua skill `.claude/skills/contribute/` (gõ `/contribute`); `/create-pr` để mở PR, `/review-pr <số>` để review. Cấu trúc thư mục `app/`: [`agent.md`](agent.md).

## Tóm tắt

- Mỗi việc 1 issue → branch `<loại>/<số-issue>-<mô-tả-ngắn>` từ `main` mới nhất, ví dụ `feat/21-login-page`.
- Commit và tiêu đề PR theo Conventional Commits, viết **tiếng Anh**: `<loại>(<phạm vi>): <mô tả>`, loại ∈ `feat|fix|docs|refactor|test|chore|ci`; phạm vi theo nghiệp vụ (`auth`, `event`, `registration`…) hoặc `ui`, `layout`, `api`. 1 commit = 1 mục đích.
- PR theo template, tiêu đề theo format commit, < ~400 dòng (không tính `package-lock.json`), có ảnh màn hình trước/sau. ≥ 1 approve kèm nhận xét cụ thể, merge bằng **Squash and merge**.
- API theo `doc/api-contract.md` của repo Backend; dùng endpoint mới thì chỉ merge sau khi PR Backend đã merge và deploy.
- `docs/api-contract.md`, `docs/00-overview.md`, `docs/01-business-rules.md`, `docs/report-spec.md` và `docs/use-cases/` là bản copy từ `doc/` của repo Backend. Không sửa tay; Backend đổi thì copy lại. Request/response mẫu nằm ở mục "Mẫu JSON" của từng use case.
- Không push thẳng `main`, không force push, không commit `.env`.

## Kiểm tra local = CI

```bash
npm ci
npm run lint            # ESLint, cảnh báo cũng là lỗi
npm run format:check    # Prettier; sửa bằng npm run format
npm run typecheck
npm run test:coverage   # Vitest + coverage v8
npm run build
```

- Lint: ESLint (`eslint.config.js`) + Prettier (`.prettierrc.json`) + `.editorconfig`. Tắt rule phải có comment lý do.
- Test: Vitest, file `app/**/*.test.{ts,tsx}` đặt cạnh file được test. CI đăng bảng coverage lên job summary; chưa có ngưỡng tối thiểu, PR thêm logic thì coverage không được giảm.

| Workflow | Check | Nội dung |
|---|---|---|
| `.github/workflows/ci.yml` | `build` | `npm ci` → lint → format check → typecheck → test + coverage → build (Node 24) |
| `.github/workflows/pr-checks.yml` | `pr-lint` | Tiêu đề PR theo Conventional Commits; tên branch đúng format |
