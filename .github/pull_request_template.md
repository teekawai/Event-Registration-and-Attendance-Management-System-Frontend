<!--
Tiêu đề PR (tiếng Anh, ≤ 72 ký tự, thành commit khi Squash merge):
  <type>(<scope>): <mô tả>     ví dụ: feat(auth): add login page and token storage (FR-CM-01)
Phần mô tả bên dưới viết tiếng Việt. Có thể xóa các khối hướng dẫn như khối này trước khi gửi.
-->

## Tóm tắt

<!-- 1–3 câu: PR này làm gì và vì sao. -->

Closes #

## Thay đổi chính

-

## Liên quan

- Use case: <!-- FR-xx-nn; hoặc "Không" -->
- PR Backend: <!-- link (phải merge + deploy trước PR này), hoặc "Không" -->

## Ảnh màn hình

<!-- Trước / sau cho mọi thay đổi giao diện. Không đổi UI thì ghi "Không". -->

| Trước | Sau |
|---|---|
|  |  |

## Cách kiểm tra

<!-- Lệnh đã chạy + kết quả, các bước thao tác để người review tự thử. -->

## Checklist

- [ ] Đã chạy local giống CI: `npm run lint`, `format:check`, `typecheck`, `test:coverage`, `build`
- [ ] Gọi API đúng `doc/api-contract.md` (repo Backend), không hard-code URL
- [ ] Xử lý đủ trạng thái loading / lỗi / rỗng
- [ ] Có test cho logic mới, coverage không giảm
- [ ] Đúng cấu trúc `docs/agent.md`
- [ ] PR < ~400 dòng (không tính `package-lock.json`), mỗi commit 1 mục đích
