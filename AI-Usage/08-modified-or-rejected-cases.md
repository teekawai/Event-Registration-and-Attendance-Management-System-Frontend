# Modified or rejected cases

## Nguyễn Quang Khải

| ID | Decision | AI suggestion or approach | What the human changed and why | Result |
| --- | --- | --- | --- | --- |
| AI-KHAI-001 | Modified | AI dự định kiểm tra Git để xác định phần đã có trước khi viết kế hoạch. | Khải xác nhận chưa triển khai phần nào và yêu cầu bỏ bước kiểm tra Git. | Kế hoạch dùng mốc ban đầu 0/42 theo xác nhận của Khải. |

Còn chờ ít nhất hai ca có bằng chứng trực tiếp về việc Khải thay đổi hoặc bác bỏ đề xuất của AI.

## Nguyễn Minh Hiển

| ID | Decision | AI suggestion or approach | What the human changed and why | Result |
| --- | --- | --- | --- | --- |
| AI-HIEN-003 | Modified | AI định sửa `huong-dan-tich-hop-backend.md` theo kế hoạch có lẫn suy luận của mình, và lúc đầu tìm tài liệu sai chỗ. | Hiển chỉ đúng thư mục `docs`, hỏi nguồn từng chỗ sửa, rồi yêu cầu: không có tham chiếu trong docs thì giữ nguyên, không bịa. | Mọi chỗ sửa đều có liên kết nguồn; phần suy luận bị bỏ (`93fcbe2`). |
| AI-HIEN-004 | Modified | AI điều phối nhiều agent tích hợp API; agent làm đổi `package-lock.json`; tất cả agent dùng cùng một model. | Hiển hỏi "Bạn sửa cả code của BE à?", đặt quy tắc chỉ commit local, chỉ sửa nhánh `feat/25`, agent viết code dùng Sonnet còn Opus review theo docs, đọc lại docs thường xuyên. | AI hoàn tác thay đổi lockfile; 8 commit local, Hiển review rồi mới push (PR #45). |
| AI-HIEN-007 | Rejected | AI chia việc tích hợp thành 11 PR xếp chồng (#34–#44) dựng trên PR #28 chưa merge, và đề nghị tự tạo issue. | Hiển chọn tự tạo issue theo hướng dẫn; sau đó thấy chuỗi PR "merge nhiều nhánh phụ vào nhau quá, loạn hết lên" và yêu cầu xử lý lại. | PR #34–#43 bị đóng; toàn bộ gộp thành một PR #45 (AI-HIEN-010). |
| AI-HIEN-009 | Modified | AI bỏ ô mật khẩu khi gán Staff/Speaker (theo A4, BR-07/08 của Backend) mà không hỏi riêng và chưa ghi vào docs. | Hiển hỏi "Phần này bạn tự ý làm à", rồi yêu cầu ghi mọi thay đổi trên màn hình vào docs. | Thêm mục "Thay đổi giao diện khi nối API" (11 dòng, có nguồn) vào `lich-su-trien-khai.md`. |
| AI-HIEN-012 | Rejected | AI đề xuất sửa trang Thống kê cho khớp đặc tả: đủ 8 KPI (FR-AD-08), cột bảng khớp file xuất, hiện số 0, một tên cho mỗi trạng thái. | Hiển giữ bản giao diện đã duyệt, chỉ nhận sửa lỗi lint. | Giao diện của Hiển vào `main` qua PR #49–#51; các điểm lệch đặc tả còn mở. |
| AI-HIEN-013 | Rejected | AI viết prompt để agent thiết kế lại khối chỉ số và bảng tổng hợp theo đặc tả. | Hiển không dùng prompt, giữ bản đã duyệt. | Prompt không được triển khai. |
| AI-HIEN-014 | Modified | AI soạn 3 issue tiếng Anh có bối cảnh dài. | Hiển yêu cầu "Ngắn gọn thôi, ko cần dài dòng đâu." | Issue #46–#48 tạo bằng bản rút gọn một câu. |
| AI-HIEN-015 | Modified | AI hỏi chọn phương án (lỗi Backend, ngôn ngữ mặc định, chia PR) trước khi giải thích phạm vi; sau đó làm song ngữ theo từng PR, PR 1 chỉ dịch phần khung chung. | Hiển yêu cầu giải thích tác động và lý do liên quan Backend trước khi chọn; khi test thấy mới dịch header, yêu cầu dịch hết các nút, ô nhập, placeholder, chi tiết sự kiện. | AI dịch xong cả 5 phần trước khi đẩy PR; 305 test xanh. |
| AI-HIEN-018 | Rejected | AI đề xuất deploy theo phương án VPS + Caddy đã chốt, rồi demo bằng Cloudflare Quick Tunnel trên máy lab. | Hiển chọn Azure SQL, Azure App Service và ngrok. | Không triển khai VPS hay Cloudflare Tunnel; demo chạy trên Azure và ngrok (AI-HIEN-020, 021, 023). |
| AI-HIEN-021 | Modified | AI kết luận lỗi là thiếu `WEBSITES_PORT` và hướng dẫn thêm biến này. | Hiển phản bác: "WEBSITES-PORT của sevent-api là 8080 rồi mà. check lại xem", gửi ảnh app settings làm bằng chứng. | AI kiểm tra bằng Azure CLI, tìm ra app kiểu sitecontainers dùng `targetPort` (đang là 80); đổi sang 8080, `/health` trả 200. |
| AI-HIEN-021 | Rejected | AI dừng bản cài winget bị kẹt và tự tải Azure CLI bản ZIP về máy. | Hiển từ chối lệnh tải, tự cài Azure CLI rồi nhờ AI mở đăng nhập. | AI dùng bản Azure CLI Hiển cài, đăng nhập bằng mã thiết bị. |
| AI-HIEN-023 | Modified | AI hướng dẫn deploy FE lên Vercel (cần thêm preset và cấu hình Node). | Hiển: "Tôi ưu tiên dùng ngrok hơn nhé", yêu cầu deploy FE trên máy lab và tắt ngrok đang chạy. | FE chạy trên máy lab qua ngrok, không sửa code repo. |

**Ý kiến của Claude:** các ca có bằng chứng rõ nhất để đưa vào báo cáo cuối là AI-HIEN-007 (bác bỏ chuỗi 11 PR), AI-HIEN-009 (phát hiện AI tự ý đổi hành vi màn hình) và AI-HIEN-021 (phản bác chẩn đoán sai, dẫn tới nguyên nhân thật). Mỗi ca đều có prompt nguyên văn, kết quả kiểm chứng được (PR, commit hoặc `/health`) và lý do Hiển thay đổi. AI-HIEN-012 cũng hợp lệ nhưng để lại rủi ro lệch đặc tả, nên khi đưa vào báo cáo cần nêu kèm lý do giữ thiết kế. Hiển cần xác nhận từng ca trước khi nộp.
