# Progress timeline

## Nguyễn Quang Khải

### 07/12/2026 – Nguyễn Quang Khải (OpenAI Codex)

#### AI-KHAI-001

- **Initial state** · Cần chia phạm vi triển khai theo phụ thuộc.
- **AI action** · [P001-1](03-prompt-log/khai/2026-12-07-codex.md#p001-1), [P001-2](03-prompt-log/khai/2026-12-07-codex.md#p001-2), [P001-3](03-prompt-log/khai/2026-12-07-codex.md#p001-3), [P001-4](03-prompt-log/khai/2026-12-07-codex.md#p001-4).
- **AI output** · Đọc 42 use case, đối chiếu schema và lập kế hoạch 6 phase.
- **Human evaluation** · Khải đã kiểm tra và xác nhận kế hoạch. Khi lập kế hoạch, Khải xác nhận dự án chưa triển khai use case nào và yêu cầu bỏ bước kiểm tra Git.
- **Decision** · Modified
- **Implementation** · docs/ke-hoach-trien-khai.md
- **Verification** · Đã đối chiếu đủ 42 mã use case. Chưa xác định commit riêng.
- **Reflection** · Chờ Khải tự ghi.

### 07/12/2026 – Nguyễn Quang Khải (OpenAI Codex)

#### AI-KHAI-002

- **Initial state** · Cần triển khai nhóm chức năng theo đặc tả.
- **AI action** · [P002-1](03-prompt-log/khai/2026-12-07-codex.md#p002-1), [P002-2](03-prompt-log/khai/2026-12-07-codex.md#p002-2).
- **AI output** · Triển khai xác thực mock, phân quyền và quản trị sự kiện.
- **Human evaluation** · Khải đã kiểm tra và xác nhận mục này.
- **Decision** · Accepted — Khải đã kiểm tra và xác nhận.
- **Implementation** · 892a3b8 · PR #22
- **Verification** · Lịch sử ghi typecheck, build và kiểm tra HTTP. 
- **Reflection** · Chờ Khải tự ghi.

### 07/12/2026 – Nguyễn Quang Khải (OpenAI ChatGPT)

#### AI-KHAI-008

- **Initial state** · Cần đặc tả giao diện và ca nghiệm thu.
- **AI action** · [P008-1](03-prompt-log/khai/2026-12-07-chatgpt.md#p008-1).
- **AI output** · Thiết kế đăng nhập email/mật khẩu và điều hướng theo năm role.
- **Human evaluation** · Khải đã kiểm tra và xác nhận mục này.
- **Decision** · Accepted — Khải đã kiểm tra và xác nhận.
- **Implementation** · SEvent-Dac-ta-giao-dien-dang-nhap.docx
- **Verification** · Bản nguồn dẫn FR-CM-01/05. Thiếu commit thiết kế riêng.
- **Reflection** · Chờ Khải tự ghi.

### 07/12/2026 – Nguyễn Quang Khải (OpenAI ChatGPT)

#### AI-KHAI-009

- **Initial state** · Cần đặc tả giao diện và ca nghiệm thu.
- **AI action** · [P009-1](03-prompt-log/khai/2026-12-07-chatgpt.md#p009-1).
- **AI output** · Thiết kế sidebar Admin, form sự kiện và Organiser.
- **Human evaluation** · Khải đã kiểm tra và xác nhận mục này.
- **Decision** · Accepted — Khải đã kiểm tra và xác nhận.
- **Implementation** · SEvent-Dac-ta-giao-dien-Admin.docx
- **Verification** · Bản nguồn ánh xạ tám use case Admin. Khải đã xác nhận phần thiết kế.
- **Reflection** · Chờ Khải tự ghi.

### 07/12/2026 – Nguyễn Quang Khải (OpenAI ChatGPT)

#### AI-KHAI-010

- **Initial state** · Cần đặc tả giao diện và ca nghiệm thu.
- **AI action** · [P010-1](03-prompt-log/khai/2026-12-07-chatgpt.md#p010-1).
- **AI output** · Đặc tả đăng ký, sức chứa, vị trí chờ và tự nâng lượt.
- **Human evaluation** · Khải đã kiểm tra và xác nhận mục này.
- **Decision** · Accepted — Khải đã kiểm tra và xác nhận.
- **Implementation** · SEvent-Giai-doan-3-Dang-ky-phien-va-danh-sach-cho.docx
- **Verification** · Đề xuất ca hai người tranh chỗ cuối. Kết quả chạy ca riêng chưa được cung cấp.
- **Reflection** · Chờ Khải tự ghi.

### 12/12/2026 – Nguyễn Quang Khải (OpenAI Codex)

#### AI-KHAI-004

- **Initial state** · Cần triển khai nhóm chức năng theo đặc tả.
- **AI action** · [P004-1](03-prompt-log/khai/2026-12-12-codex.md#p004-1), [P004-2](03-prompt-log/khai/2026-12-12-codex.md#p004-2).
- **AI output** · Triển khai điểm danh Staff và bảng chỉ đọc cho Speaker.
- **Human evaluation** · Khải đã kiểm tra và xác nhận mục này.
- **Decision** · Accepted — Khải đã kiểm tra và xác nhận.
- **Implementation** · 212402b · PR #27
- **Verification** · 29 test. HTTP ghi nhận Participant và Speaker cùng thấy trạng thái Có mặt.
- **Reflection** · Chờ Khải tự ghi.

### 12/12/2026 – Nguyễn Quang Khải (OpenAI Codex)

#### AI-KHAI-005

- **Initial state** · Cần triển khai nhóm chức năng theo đặc tả.
- **AI action** · [P005-1](03-prompt-log/khai/2026-12-12-codex.md#p005-1), [P005-2](03-prompt-log/khai/2026-12-12-codex.md#p005-2).
- **AI output** · Triển khai đánh giá một lần, ẩn danh và cấp/in chứng nhận.
- **Human evaluation** · Khải đã kiểm tra và xác nhận mục này.
- **Decision** · Accepted — Khải đã kiểm tra và xác nhận.
- **Implementation** · 212402b · PR #27
- **Verification** · 33 test. HTTP kiểm tra ẩn danh, gửi lặp và quyền xem chứng nhận. 
- **Reflection** · Chờ Khải tự ghi.

### 12/12/2026 – Nguyễn Quang Khải (OpenAI ChatGPT)

#### AI-KHAI-011

- **Initial state** · Cần đặc tả giao diện và ca nghiệm thu.
- **AI action** · [P011-1](03-prompt-log/khai/2026-12-12-chatgpt.md#p011-1).
- **AI output** · Thiết kế check-in mobile, chốt vắng và màn Speaker.
- **Human evaluation** · Khải đã kiểm tra và xác nhận mục này.
- **Decision** · Accepted — Khải đã kiểm tra và xác nhận.
- **Implementation** · SEvent-Giai-doan-4-Diem-danh-va-nguoi-tham-du.docx
- **Verification** · Đặc tả có ca 07:29 và 07:30. Xem AI-KHAI-004 cho kết quả triển khai.
- **Reflection** · Chờ Khải tự ghi.

### 12/12/2026 – Nguyễn Quang Khải (OpenAI ChatGPT)

#### AI-KHAI-012

- **Initial state** · Cần đặc tả giao diện và ca nghiệm thu.
- **AI action** · [P012-1](03-prompt-log/khai/2026-12-12-chatgpt.md#p012-1).
- **AI output** · Thiết kế đánh giá, ẩn danh và bản in chứng nhận.
- **Human evaluation** · Khải đã kiểm tra và xác nhận mục này.
- **Decision** · Accepted — Khải đã kiểm tra và xác nhận.
- **Implementation** · SEvent-Giai-doan-5-Danh-gia-va-chung-nhan.docx
- **Verification** · Đề xuất ca cấp 120 rồi 0. Xem AI-KHAI-005 cho kết quả triển khai.
- **Reflection** · Chờ Khải tự ghi.

### 12/12/2026 – Nguyễn Quang Khải (OpenAI ChatGPT)

#### AI-KHAI-013

- **Initial state** · Cần đặc tả giao diện và ca nghiệm thu.
- **AI action** · [P013-1](03-prompt-log/khai/2026-12-12-chatgpt.md#p013-1).
- **AI output** · Thiết kế dashboard, drill-down và lỗi nhập tệp.
- **Human evaluation** · Khải đã kiểm tra và xác nhận mục này.
- **Decision** · Accepted — Khải đã kiểm tra và xác nhận.
- **Implementation** · SEvent-Giai-doan-6-Thong-ke-bao-cao-va-XML.docx
- **Verification** · Đề xuất ca trùng dòng cuối không ghi một phần. Xem AI-KHAI-006 cho kết quả triển khai.
- **Reflection** · Chờ Khải tự ghi.

### 13/12/2026 – Nguyễn Quang Khải (OpenAI Codex)

#### AI-KHAI-006

- **Initial state** · Cần triển khai nhóm chức năng theo đặc tả.
- **AI action** · [P006-1](03-prompt-log/khai/2026-12-13-codex.md#p006-1), [P006-2](03-prompt-log/khai/2026-12-13-codex.md#p006-2).
- **AI output** · Triển khai báo cáo, xem chi tiết, xuất tệp và nhập XML.
- **Human evaluation** · Khải đã kiểm tra và xác nhận mục này.
- **Decision** · Accepted — Khải đã kiểm tra và xác nhận.
- **Implementation** · 043b88b · PR #28
- **Verification** · 38 test. HTTP kiểm tra BOM, số liệu sau nhập. Hai XML xuất qua kiểm tra XSD mock.
- **Reflection** · Chờ Khải tự ghi.

## Nguyễn Minh Hiển

### 14/12/2026 – Nguyễn Minh Hiển (Claude Code)

#### AI-HIEN-001

- **Initial state** · Máy chưa có repo Backend và GitHub CLI.
- **AI action** · Claude Code · [P001-1](03-prompt-log/hien/2026-12-14-claude-code.md#p001-1), [P001-2](03-prompt-log/hien/2026-12-14-claude-code.md#p001-2), [P001-3](03-prompt-log/hien/2026-12-14-claude-code.md#p001-3), [P001-4](03-prompt-log/hien/2026-12-14-claude-code.md#p001-4), [P001-5](03-prompt-log/hien/2026-12-14-claude-code.md#p001-5).
- **AI output** · Kéo FE về `main` (`04c29dc`), clone Backend, cài `gh` 2.106.1, hướng dẫn `gh auth login`.
- **Human evaluation** · Hiển đồng ý cho clone và cài `gh`, tự chạy `gh auth login`. Lệnh đầu lỗi cú pháp; Hiển chạy lại theo hướng dẫn mới.
- **Decision** · Accepted
- **Implementation** · Không có commit.
- **Verification** · Đăng nhập thành công; `gh` đọc được issue và PR của Backend.
- **Reflection** · Chờ Hiển tự ghi.

### 14/12/2026 – Nguyễn Minh Hiển (Claude Code)

#### AI-HIEN-002

- **Initial state** · Cần biết FE đang ở đâu so với kế hoạch trước khi nối Backend.
- **AI action** · Claude Code · [P002-1](03-prompt-log/hien/2026-12-14-claude-code.md#p002-1).
- **AI output** · 6 giai đoạn đã có giao diện nhưng chạy mock, chưa nối API; giai đoạn 6 còn ở PR #28; checklist 0/42.
- **Human evaluation** · Hiển dùng báo cáo để chuyển sang việc tích hợp, không yêu cầu sửa.
- **Decision** · Learning only
- **Implementation** · Không có.
- **Verification** · Chưa có kiểm tra độc lập của Hiển.
- **Reflection** · Chờ Hiển tự ghi.

### 14/12/2026 – Nguyễn Minh Hiển (Claude Code)

#### AI-HIEN-003

- **Initial state** · Hiển đã viết tài liệu hướng dẫn tích hợp Backend, chưa commit.
- **AI action** · Claude Code · [P003-1](03-prompt-log/hien/2026-12-14-claude-code.md#p003-1), [P003-2](03-prompt-log/hien/2026-12-14-claude-code.md#p003-2), [P003-3](03-prompt-log/hien/2026-12-14-claude-code.md#p003-3), [P003-4](03-prompt-log/hien/2026-12-14-claude-code.md#p003-4), [P003-5](03-prompt-log/hien/2026-12-14-claude-code.md#p003-5), [P003-6](03-prompt-log/hien/2026-12-14-claude-code.md#p003-6).
- **AI output** · Chỉ ra 2 lỗi sai sự thật, 1 chỗ lệch cấu hình deploy, 6 điểm lệch contract; sửa file kèm nguồn.
- **Human evaluation** · AI tìm nhầm chỗ, Hiển hai lần chỉ đúng thư mục `docs`. Hiển hỏi nguồn từng chỗ sửa; AI thừa nhận có chỗ là suy luận và 2 chỗ nói chưa chính xác. Hiển yêu cầu: không có nguồn thì giữ nguyên, không bịa.
- **Decision** · Modified — Hiển chỉ đúng vị trí tài liệu và yêu cầu mọi chỗ sửa phải có nguồn trong docs, bỏ phần AI tự suy luận.
- **Implementation** · `docs/huong-dan-tich-hop-backend.md` · `93fcbe2` · PR #45
- **Verification** · AI đối chiếu lại từng nguồn trước khi viết. Chưa ghi nhận Hiển kiểm tra từng liên kết.
- **Reflection** · Chờ Hiển tự ghi.

### 14/12/2026 – Nguyễn Minh Hiển (Claude Code)

#### AI-HIEN-004

- **Initial state** · FE chạy hoàn toàn bằng dữ liệu mock.
- **AI action** · Claude Code · [P004-1](03-prompt-log/hien/2026-12-14-claude-code.md#p004-1), [P004-2](03-prompt-log/hien/2026-12-14-claude-code.md#p004-2), [P004-3](03-prompt-log/hien/2026-12-14-claude-code.md#p004-3), [P004-4](03-prompt-log/hien/2026-12-14-claude-code.md#p004-4), [P004-5](03-prompt-log/hien/2026-12-14-claude-code.md#p004-5), [P004-6](03-prompt-log/hien/2026-12-14-claude-code.md#p004-6), [P004-7](03-prompt-log/hien/2026-12-14-claude-code.md#p004-7), [P004-8](03-prompt-log/hien/2026-12-14-claude-code.md#p004-8), [P004-9](03-prompt-log/hien/2026-12-14-claude-code.md#p004-9).
- **AI output** · Adapter API cho 5 khu vực; phiên đăng nhập bằng cookie HttpOnly phía server; nhiều role; ô mã kích hoạt; 8 commit local.
- **Human evaluation** · Hiển yêu cầu chỉ commit local, hỏi lại khi thấy có thay đổi ngoài phạm vi, chuyển agent viết code sang Sonnet và yêu cầu AI review theo docs.
- **Decision** · Modified — Hiển đặt ràng buộc: chỉ commit local, không sửa Backend, agent viết code dùng Sonnet còn Opus review theo docs, đọc lại docs thường xuyên. Khi Hiển hỏi về thay đổi ngoài phạm vi, AI hoàn tác thay đổi lockfile.
- **Implementation** · Nhánh `feat/25-backend-integration` (8 commit), sau gộp vào PR #45 (merge `7fae9a2`), đóng issue #29–#33.
- **Verification** · Lint, typecheck, 187/187 test, build xanh; nghiệm thu 12/12 bước với Backend Docker. Chưa kiểm trên trình duyệt: nhập XML lỗi, mất mạng, giao diện mobile.
- **Reflection** · Chờ Hiển tự ghi.

### 14/12/2026 – Nguyễn Minh Hiển (Claude Code)

#### AI-HIEN-005

- **Initial state** · Hiển muốn biết DB dùng gì và chạy ở đâu.
- **AI action** · Claude Code · [P005-1](03-prompt-log/hien/2026-12-14-claude-code.md#p005-1), [P005-2](03-prompt-log/hien/2026-12-14-claude-code.md#p005-2).
- **AI output** · SQL Server qua Entity Framework Core, chạy bằng container SQL Server 2022 trong Docker.
- **Human evaluation** · Hiển hỏi tiếp cách dựng DB, không cần kiểm tra thêm.
- **Decision** · Learning only
- **Implementation** · Không có.
- **Verification** · —
- **Reflection** · Chờ Hiển tự ghi.

### 14/12/2026 – Nguyễn Minh Hiển (Claude Code)

#### AI-HIEN-006

- **Initial state** · 8 commit tích hợp chưa được đối chiếu lại với toàn bộ docs.
- **AI action** · Claude Code · [P006-1](03-prompt-log/hien/2026-12-14-claude-code.md#p006-1), [P006-2](03-prompt-log/hien/2026-12-14-claude-code.md#p006-2).
- **AI output** · Không lệch contract hay luật nghiệp vụ; 5 điểm lệch ở code và 3 ở docs, sửa thành 5 commit.
- **Human evaluation** · Hiển duyệt sửa. AI tự đính chính đã xếp một điểm ở mức rủi ro quá cao.
- **Decision** · Accepted
- **Implementation** · `5902bee`, `9014fd6`, `1203023`, `a729837`, `1ab6bcd` · PR #45
- **Verification** · Lint, typecheck, 192/192 test, build xanh; thử bản production thiếu `SEVENT_API_URL`, cookie `Secure` qua proxy HTTPS.
- **Reflection** · Chờ Hiển tự ghi.

### 14/12/2026 – Nguyễn Minh Hiển (Claude Code)

#### AI-HIEN-007

- **Initial state** · Nhánh tích hợp lớn, cần chia thành các PR khoảng 400 dòng.
- **AI action** · Claude Code · [P007-1](03-prompt-log/hien/2026-12-14-claude-code.md#p007-1), [P007-2](03-prompt-log/hien/2026-12-14-claude-code.md#p007-2), [P007-3](03-prompt-log/hien/2026-12-14-claude-code.md#p007-3), [P007-4](03-prompt-log/hien/2026-12-14-claude-code.md#p007-4), [P007-5](03-prompt-log/hien/2026-12-14-claude-code.md#p007-5), [P007-6](03-prompt-log/hien/2026-12-14-claude-code.md#p007-6), [P007-7](03-prompt-log/hien/2026-12-14-claude-code.md#p007-7), [P007-8](03-prompt-log/hien/2026-12-14-claude-code.md#p007-8), [P007-9](03-prompt-log/hien/2026-12-14-claude-code.md#p007-9), [P007-10](03-prompt-log/hien/2026-12-14-claude-code.md#p007-10), [P007-11](03-prompt-log/hien/2026-12-14-claude-code.md#p007-11), [P007-12](03-prompt-log/hien/2026-12-14-claude-code.md#p007-12), [P007-13](03-prompt-log/hien/2026-12-14-claude-code.md#p007-13).
- **AI output** · Đề xuất 11 PR xếp chồng, tách 11 nhánh, soạn mô tả từng PR, lệnh tạo issue và cách mời reviewer.
- **Human evaluation** · Hiển chọn tự tạo issue và push theo hướng dẫn, tự chạy lệnh rồi dán kết quả để AI kiểm tra. Sau đó Hiển thấy chuỗi PR quá rối.
- **Decision** · Rejected — Hiển thấy chuỗi 11 PR xếp chồng quá rối, không biết xử lý; PR #34–#43 bị đóng và gộp thành một PR (AI-HIEN-010). Trước đó Hiển cũng chọn tự tạo issue và push theo hướng dẫn thay vì để AI làm.
- **Implementation** · Issue #29–#33; PR #34–#44, thay bằng PR #45.
- **Verification** · AI đối chiếu SHA trên remote với local sau mỗi bước Hiển chạy.
- **Reflection** · Chờ Hiển tự ghi.

### 14/12/2026 – Nguyễn Minh Hiển (Claude Code)

#### AI-HIEN-008

- **Initial state** · Tích hợp xong, Hiển muốn tự kiểm tra.
- **AI action** · Claude Code · [P008-1](03-prompt-log/hien/2026-12-14-claude-code.md#p008-1), [P008-2](03-prompt-log/hien/2026-12-14-claude-code.md#p008-2).
- **AI output** · Chạy FE nối Backend Docker; liệt kê tài khoản demo; giải thích nguồn gốc mật khẩu demo.
- **Human evaluation** · Hiển tự kiểm tra trên trình duyệt; hỏi ai đã đổi mật khẩu demo.
- **Decision** · Accepted
- **Implementation** · Không có commit.
- **Verification** · AI thử `/events`, `/login` và đăng nhập Admin.
- **Reflection** · Chờ Hiển tự ghi.

### 14/12/2026 – Nguyễn Minh Hiển (Claude Code)

#### AI-HIEN-009

- **Initial state** · Cần biết phiên đã làm gì, có thêm màn hình nào không.
- **AI action** · Claude Code · [P009-1](03-prompt-log/hien/2026-12-14-claude-code.md#p009-1), [P009-2](03-prompt-log/hien/2026-12-14-claude-code.md#p009-2), [P009-3](03-prompt-log/hien/2026-12-14-claude-code.md#p009-3), [P009-4](03-prompt-log/hien/2026-12-14-claude-code.md#p009-4), [P009-5](03-prompt-log/hien/2026-12-14-claude-code.md#p009-5), [P009-6](03-prompt-log/hien/2026-12-14-claude-code.md#p009-6), [P009-7](03-prompt-log/hien/2026-12-14-claude-code.md#p009-7).
- **AI output** · Thống kê tuần tự công việc; liệt kê các sửa nhỏ trên màn hình có sẵn; ghi bổ sung vào docs; đối chiếu 14 use case đổi hành vi.
- **Human evaluation** · Hiển hỏi "Phần này bạn tự ý làm à" khi thấy màn gán Staff/Speaker bỏ ô mật khẩu; AI thừa nhận chưa hỏi riêng. Hiển đồng ý đề xuất ghi vào docs.
- **Decision** · Modified — Hiển phát hiện AI sửa màn gán Staff/Speaker mà không hỏi, yêu cầu ghi mọi thay đổi màn hình vào docs.
- **Implementation** · `docs/agent-history/lich-su-trien-khai.md` · PR #45
- **Verification** · Mỗi dòng ghi có nguồn FR/BR và số endpoint.
- **Reflection** · Chờ Hiển tự ghi.

### 14/12/2026 – Nguyễn Minh Hiển (Claude Code)

#### AI-HIEN-010

- **Initial state** · Hiển resolve nhầm conflict của PR #28; chuỗi 11 PR quá rối.
- **AI action** · Claude Code · [P010-1](03-prompt-log/hien/2026-12-14-claude-code.md#p010-1), [P010-2](03-prompt-log/hien/2026-12-14-claude-code.md#p010-2), [P010-3](03-prompt-log/hien/2026-12-14-claude-code.md#p010-3), [P010-4](03-prompt-log/hien/2026-12-14-claude-code.md#p010-4), [P010-5](03-prompt-log/hien/2026-12-14-claude-code.md#p010-5).
- **AI output** · Khuyên không force push `main`; khôi phục đoạn mất bằng commit mới; merge `main` vào `feat/25`; soạn lệnh mở một PR và đóng chuỗi cũ.
- **Human evaluation** · Hiển tự chạy từng bước (push, mở PR #45, đóng PR cũ) và dán kết quả để AI kiểm tra.
- **Decision** · Accepted
- **Implementation** · PR #45 (`7fae9a2`)
- **Verification** · PR #45 không conflict, 16 commit, 84 file.
- **Reflection** · Chờ Hiển tự ghi.

### 15/12/2026 – Nguyễn Minh Hiển (Claude Code)

#### AI-HIEN-011

- **Initial state** · Dev server bị dừng do máy thiếu RAM.
- **AI action** · Claude Code · [P011-1](03-prompt-log/hien/2026-12-15-claude-code.md#p011-1).
- **AI output** · Xác nhận FE và Backend vẫn chạy; khuyên chạy FE trong cửa sổ riêng.
- **Human evaluation** · Hiển tiếp tục test.
- **Decision** · Accepted
- **Implementation** · Không có.
- **Verification** · AI gọi FE và `/health`.
- **Reflection** · Chờ Hiển tự ghi.

### 15/12/2026 – Nguyễn Minh Hiển (Claude Code)

#### AI-HIEN-012

- **Initial state** · Hiển tự làm lại UI trang Thống kê (biểu đồ SVG, khối chỉ số, bảng).
- **AI action** · Claude Code · [P012-1](03-prompt-log/hien/2026-12-15-claude-code.md#p012-1), [P012-2](03-prompt-log/hien/2026-12-15-claude-code.md#p012-2).
- **AI output** · 1 lỗi lint chặn merge và 4 chỗ lệch đặc tả: 8 KPI (FR-AD-08), cột bảng so với file xuất, ẩn số 0, một trạng thái hai tên.
- **Human evaluation** · Hiển giữ bản đã duyệt, chỉ sửa lỗi lint.
- **Decision** · Rejected — AI đề xuất khôi phục đủ 8 KPI, khớp cột bảng với file xuất, hiện số 0 và thống nhất tên trạng thái; Hiển giữ bản đã duyệt, chỉ nhận sửa lỗi lint.
- **Implementation** · Xem AI-HIEN-014.
- **Verification** · AI chạy lint, typecheck, test báo cáo và Prettier.
- **Reflection** · Chờ Hiển tự ghi.

### 15/12/2026 – Nguyễn Minh Hiển (Claude Code)

#### AI-HIEN-013

- **Initial state** · Trang Thống kê lệch đặc tả ở AI-HIEN-012.
- **AI action** · Claude Code · [P013-1](03-prompt-log/hien/2026-12-15-claude-code.md#p013-1).
- **AI output** · Prompt giữ 2 biểu đồ của Hiển, làm lại khối chỉ số và bảng tổng hợp.
- **Human evaluation** · Hiển giữ bản hiện tại.
- **Decision** · Rejected — Hiển không dùng prompt, giữ bản giao diện đã duyệt.
- **Implementation** · Không có.
- **Verification** · —
- **Reflection** · Chờ Hiển tự ghi.

### 15/12/2026 – Nguyễn Minh Hiển (Claude Code)

#### AI-HIEN-014

- **Initial state** · Bản giao diện Hiển duyệt chưa commit.
- **AI action** · Claude Code · [P014-1](03-prompt-log/hien/2026-12-15-claude-code.md#p014-1), [P014-2](03-prompt-log/hien/2026-12-15-claude-code.md#p014-2), [P014-3](03-prompt-log/hien/2026-12-15-claude-code.md#p014-3), [P014-4](03-prompt-log/hien/2026-12-15-claude-code.md#p014-4), [P014-5](03-prompt-log/hien/2026-12-15-claude-code.md#p014-5), [P014-6](03-prompt-log/hien/2026-12-15-claude-code.md#p014-6), [P014-7](03-prompt-log/hien/2026-12-15-claude-code.md#p014-7), [P014-8](03-prompt-log/hien/2026-12-15-claude-code.md#p014-8), [P014-9](03-prompt-log/hien/2026-12-15-claude-code.md#p014-9), [P014-10](03-prompt-log/hien/2026-12-15-claude-code.md#p014-10), [P014-11](03-prompt-log/hien/2026-12-15-claude-code.md#p014-11), [P014-12](03-prompt-log/hien/2026-12-15-claude-code.md#p014-12).
- **AI output** · 3 nhánh, mỗi nhánh một commit; mô tả PR; lệnh tạo issue; giả lập conflict khi squash merge PR xếp chồng.
- **Human evaluation** · Hiển hỏi kỹ vì sao phải chờ PR trước merge; tự push và merge #49 (merge commit), #50 (squash); TooLeizy merge #51.
- **Decision** · Modified — Hiển yêu cầu nội dung issue ngắn gọn, và chọn chờ từng PR merge rồi mới push PR sau.
- **Implementation** · PR #49 (`07276e8`), #50 (`df478dd`), #51 (`362f6ed`); issue #46–#48 đóng.
- **Verification** · Lint, typecheck, 192 test, build xanh trên cả 3 nhánh.
- **Reflection** · Chờ Hiển tự ghi.

### 15/12/2026 – Nguyễn Minh Hiển (Claude Code)

#### AI-HIEN-015

- **Initial state** · Toàn bộ chữ giao diện viết cứng tiếng Việt (khoảng 890 dòng trong 60 file).
- **AI action** · Claude Code · [P015-1](03-prompt-log/hien/2026-12-15-claude-code.md#p015-1), [P015-2](03-prompt-log/hien/2026-12-15-claude-code.md#p015-2), [P015-3](03-prompt-log/hien/2026-12-15-claude-code.md#p015-3), [P015-4](03-prompt-log/hien/2026-12-15-claude-code.md#p015-4), [P015-5](03-prompt-log/hien/2026-12-16-claude-code.md#p015-5), [P015-6](03-prompt-log/hien/2026-12-16-claude-code.md#p015-6).
- **AI output** · Kế hoạch: từ điển `app/i18n/messages`, cookie `sevent_lang`, route `/language`, mặc định tiếng Việt (NFR-09), không sửa Backend; triển khai thành 5 phần.
- **Human evaluation** · Hiển chưa chọn phương án khi chưa được giải thích vì sao liên quan Backend; duyệt kế hoạch; test trên trình duyệt thấy chỉ header được dịch và yêu cầu dịch hết; kiểm tra mọi role đều có nút.
- **Decision** · Modified — Hiển yêu cầu giải thích phạm vi trước khi chọn phương án; khi test thấy mới dịch phần header, yêu cầu dịch toàn bộ thay vì chờ từng PR.
- **Implementation** · 5 nhánh `feat/53…57-i18n-*`; PR #58–#63 (AI-HIEN-016, 017).
- **Verification** · Lint, typecheck, 305 test, build xanh; AI kiểm trên trình duyệt phần 1.
- **Reflection** · Chờ Hiển tự ghi.

### 16/12/2026 – Nguyễn Minh Hiển (Claude Code)

#### AI-HIEN-016

- **Initial state** · 5 nhánh song ngữ nối tiếp nhau.
- **AI action** · Claude Code · [P016-1](03-prompt-log/hien/2026-12-16-claude-code.md#p016-1), [P016-2](03-prompt-log/hien/2026-12-16-claude-code.md#p016-2), [P016-3](03-prompt-log/hien/2026-12-16-claude-code.md#p016-3), [P016-4](03-prompt-log/hien/2026-12-16-claude-code.md#p016-4), [P016-5](03-prompt-log/hien/2026-12-16-claude-code.md#p016-5), [P016-6](03-prompt-log/hien/2026-12-16-claude-code.md#p016-6), [P016-7](03-prompt-log/hien/2026-12-16-claude-code.md#p016-7), [P016-8](03-prompt-log/hien/2026-12-16-claude-code.md#p016-8).
- **AI output** · Mô tả 5 PR; cách mở PR xếp chồng (PR 2–5 để Draft, merge bằng Create a merge commit, xóa nhánh để GitHub đổi base).
- **Human evaluation** · Hiển tự tạo issue, push, mở PR; tự soạn tin nhắn gửi reviewer, AI bổ sung 2 ý (PR Draft, kiểm tra base trước khi merge).
- **Decision** · Accepted
- **Implementation** · PR #58 (`05149cf`); #59–#62 merge vào nhánh xếp chồng.
- **Verification** · AI kiểm tra base và trạng thái từng PR trên GitHub.
- **Reflection** · Chờ Hiển tự ghi.

### 16/12/2026 – Nguyễn Minh Hiển (Claude Code)

#### AI-HIEN-017

- **Initial state** · #59–#62 merge vào nhánh xếp chồng, phần 2–5 chưa vào `main`.
- **AI action** · Claude Code · [P017-1](03-prompt-log/hien/2026-12-16-claude-code.md#p017-1), [P017-2](03-prompt-log/hien/2026-12-16-claude-code.md#p017-2).
- **AI output** · Kiểm tra không mất code; mở PR từ `feat/57-i18n-reports` vào `main`.
- **Human evaluation** · Hiển phát hiện có người merge nhầm; mở và tự merge PR #63.
- **Decision** · Accepted
- **Implementation** · PR #63 (`6cd6b5e`)
- **Verification** · `main` trùng khớp nhánh đã chạy 305 test.
- **Reflection** · Chờ Hiển tự ghi.

### 16/12/2026 – Nguyễn Minh Hiển (Claude Code)

#### AI-HIEN-018

- **Initial state** · Chưa có môi trường deploy; Hiển có máy lab.
- **AI action** · Claude Code · [P018-1](03-prompt-log/hien/2026-12-16-claude-code.md#p018-1), [P018-2](03-prompt-log/hien/2026-12-16-claude-code.md#p018-2), [P018-3](03-prompt-log/hien/2026-12-16-claude-code.md#p018-3), [P018-4](03-prompt-log/hien/2026-12-16-claude-code.md#p018-4).
- **AI output** · Đề xuất phương án VPS đã chốt; đo cấu hình và RAM máy lab; đề xuất demo bằng Cloudflare Quick Tunnel.
- **Human evaluation** · Hiển cho AI kiểm tra máy lab, xác định chỉ dùng để demo ngắn hạn, sau đó chọn hướng Azure và ngrok.
- **Decision** · Rejected — AI đề xuất giữ VPS + Caddy theo `doc/deploy.md`, sau đó Cloudflare Quick Tunnel trên máy lab; Hiển chọn Azure SQL, Azure App Service và ngrok.
- **Implementation** · Không có.
- **Verification** · Số liệu đo bằng lệnh đọc trên máy lab.
- **Reflection** · Chờ Hiển tự ghi.

### 16/12/2026 – Nguyễn Minh Hiển (Claude Code)

#### AI-HIEN-019

- **Initial state** · Có thay đổi chưa commit (menu bánh răng) trên máy.
- **AI action** · Claude Code · [P019-1](03-prompt-log/hien/2026-12-16-claude-code.md#p019-1), [P019-2](03-prompt-log/hien/2026-12-16-claude-code.md#p019-2), [P019-3](03-prompt-log/hien/2026-12-16-claude-code.md#p019-3).
- **AI output** · Chỉ ra phần chưa commit; nhánh `feat/64-settings-menu` 3 commit; sửa bảng ẩn làm trang dài thêm khoảng 25 px mỗi ngày.
- **Human evaluation** · Hiển yêu cầu kiểm tra diff, tự tạo issue #64, push và mở PR #65; TooLeizy merge.
- **Decision** · Accepted
- **Implementation** · PR #65 (`6ead3b7`)
- **Verification** · Lint, typecheck, 305 test, build xanh; kiểm bằng Playwright.
- **Reflection** · Chờ Hiển tự ghi.

### 16/12/2026 – Nguyễn Minh Hiển (Claude Code)

#### AI-HIEN-020

- **Initial state** · Hiển tạo Azure SQL và tự chạy lệnh migrate, seed.
- **AI action** · Claude Code · [P020-1](03-prompt-log/hien/2026-12-16-claude-code.md#p020-1), [P020-2](03-prompt-log/hien/2026-12-16-claude-code.md#p020-2), [P020-3](03-prompt-log/hien/2026-12-16-claude-code.md#p020-3), [P020-4](03-prompt-log/hien/2026-12-16-claude-code.md#p020-4), [P020-5](03-prompt-log/hien/2026-12-16-claude-code.md#p020-5), [P020-6](03-prompt-log/hien/2026-12-16-claude-code.md#p020-6), [P020-7](03-prompt-log/hien/2026-12-16-claude-code.md#p020-7), [P020-8](03-prompt-log/hien/2026-12-16-claude-code.md#p020-8), [P020-9](03-prompt-log/hien/2026-12-16-claude-code.md#p020-9), [P020-10](03-prompt-log/hien/2026-12-16-claude-code.md#p020-10), [P020-11](03-prompt-log/hien/2026-12-16-claude-code.md#p020-11).
- **AI output** · Chẩn đoán 3 lỗi (thiếu `Jwt__Key` cho migrator, DB tạm dừng 40613, thiếu `Seed:DemoPassword`); kiểm tra dữ liệu sau khi nạp.
- **Human evaluation** · Hiển tự chạy lệnh, yêu cầu AI không tạo tiến trình mới hay ngắt lệnh đang chạy; tự đặt mật khẩu demo.
- **Decision** · Accepted
- **Implementation** · Dữ liệu trên Azure SQL `sevent`.
- **Verification** · AI chạy truy vấn đếm dữ liệu, không ghi gì vào DB.
- **Reflection** · Chờ Hiển tự ghi.

### 16/12/2026 – Nguyễn Minh Hiển (Claude Code)

#### AI-HIEN-021

- **Initial state** · DB đã ở Azure, API chưa có địa chỉ công khai.
- **AI action** · Claude Code · [P021-1](03-prompt-log/hien/2026-12-16-claude-code.md#p021-1), [P021-2](03-prompt-log/hien/2026-12-16-claude-code.md#p021-2), [P021-3](03-prompt-log/hien/2026-12-16-claude-code.md#p021-3), [P021-4](03-prompt-log/hien/2026-12-16-claude-code.md#p021-4), [P021-5](03-prompt-log/hien/2026-12-16-claude-code.md#p021-5), [P021-6](03-prompt-log/hien/2026-12-16-claude-code.md#p021-6), [P021-7](03-prompt-log/hien/2026-12-16-claude-code.md#p021-7), [P021-8](03-prompt-log/hien/2026-12-16-claude-code.md#p021-8), [P021-9](03-prompt-log/hien/2026-12-16-claude-code.md#p021-9), [P021-10](03-prompt-log/hien/2026-12-16-claude-code.md#p021-10), [P021-11](03-prompt-log/hien/2026-12-16-claude-code.md#p021-11), [P021-12](03-prompt-log/hien/2026-12-16-claude-code.md#p021-12), [P021-13](03-prompt-log/hien/2026-12-16-claude-code.md#p021-13).
- **AI output** · Hướng dẫn tạo Web App; giải thích lỗi giới hạn region; chẩn đoán lỗi cổng; đổi `targetPort` 80 → 8080 qua ARM API rồi restart.
- **Human evaluation** · Hiển chọn App Service (phương án 1), tự tạo tài nguyên trên Portal, gửi Overview, log và app settings; phản bác chẩn đoán `WEBSITES_PORT`; tự cài Azure CLI, đăng nhập bằng mã thiết bị và yêu cầu AI sửa.
- **Decision** · Modified — Hiển phản bác chẩn đoán `WEBSITES_PORT` vì đã đặt đúng, và từ chối lệnh tải Azure CLI bản ZIP, tự cài; AI tìm ra nguyên nhân thật là `targetPort` của sitecontainers.
- **Implementation** · Cấu hình Web App `sevent-api` (không có commit).
- **Verification** · AI gọi `/health` và `/api/categories` sau khi restart.
- **Reflection** · Chờ Hiển tự ghi.

### 16/12/2026 – Nguyễn Minh Hiển (Claude Code)

#### AI-HIEN-022

- **Initial state** · AI-Usage mới có hồ sơ của Khải.
- **AI action** · Claude Code · [P022-1](03-prompt-log/hien/2026-12-16-claude-code.md#p022-1), [P022-2](03-prompt-log/hien/2026-12-17-claude-code.md#p022-2).
- **AI output** · Prompt log 122 prompt (AI-HIEN-001 đến 023); các mục của Hiển trong 01–08.
- **Human evaluation** · Chưa.
- **Decision** · Deferred
- **Implementation** · `AI-Usage/` · nhánh `docs/ai-usage-hien`
- **Verification** · Quét chuỗi bí mật, Prettier sạch.
- **Reflection** · Chờ Hiển tự ghi.

### 16/12/2026 – Nguyễn Minh Hiển (Claude Code)

#### AI-HIEN-023

- **Initial state** · API chạy trên Azure, FE chưa có địa chỉ công khai.
- **AI action** · Claude Code · [P023-1](03-prompt-log/hien/2026-12-16-claude-code.md#p023-1), [P023-2](03-prompt-log/hien/2026-12-16-claude-code.md#p023-2), [P023-3](03-prompt-log/hien/2026-12-16-claude-code.md#p023-3), [P023-4](03-prompt-log/hien/2026-12-16-claude-code.md#p023-4), [P023-5](03-prompt-log/hien/2026-12-17-claude-code.md#p023-5).
- **AI output** · Build image FE trên máy lab, container `127.0.0.1:3001`; proxy nginx `127.0.0.1:3002` đổi Origin cho đúng domain ngrok; ngrok domain cố định; bật lại sau khi máy khởi động lại.
- **Human evaluation** · Hiển chọn ngrok thay cho Vercel, yêu cầu tắt ngrok đang chạy; tự thử đăng nhập và báo lỗi 2 lần.
- **Decision** · Modified — AI đề xuất deploy FE lên Vercel; Hiển chọn ngrok trên máy lab và yêu cầu tắt instance ngrok đang chạy.
- **Implementation** · Cấu hình trên máy lab (`~/sevent-fe`, `~/sevent-fe-proxy`); không có commit.
- **Verification** · AI đăng nhập thử qua URL công khai và kiểm tra Origin lạ bị chặn.
- **Reflection** · Chờ Hiển tự ghi.
