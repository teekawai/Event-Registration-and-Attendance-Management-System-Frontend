# Reflection

## Nguyễn Quang Khải

1. Những công việc đã dùng AI để làm:
    + Chia use-case thành các giai đoạn tương tự như sprint để làm và theo dõi tiến độ
    + Triển khai code theo phương án và kế hoạch đã duyệt
2. Những công việc tự làm và tự kiểm tra:
    + Thiết kế cấu trúc code ( cách đặt tên thư mục, cách tổ chức và quản lý code trong thư mục để agent coding tuân thủ theo xuyên suốt quá trình triển khai chức năng thành code)
    + Quản lý phiên bản bằng Git: Tự commit, tự push, tự review và tạo merge/pull request
    + Lựa chọn thiết kế tổng thể cho giao diện FE, yêu cầu AI vẽ và mô tả giao diện cho agent coding, duyệt bản phác thảo giao diện và luồng hoạt động do AI mô tả sao cho đúng với trong use-case
    + Kiểm thử thủ công chức năng của giao diện
    + Yêu cầu, mô tả cách AI chuyển từ dùng mockup data sang kết nối API từ backend
    + Kiểm soát api key, các thông tin bí mật bằng biến môi trường và file .env, không cho AI đọc
3. Tôi điều chỉnh cách AI làm việc ở đâu:
    + Tôi không cho AI tự commit và push code, tạo pull/merge request để đảm bảo bản thân có thể nắm bắt sự phát triển của dự án
    + Tôi yêu cầu AI làm theo đúng cấu trúc code mà mình thiết kế để sau này có thể đọc lại và tự hiểu được code khi cần
4. Lần sau tôi sẽ làm gì khác:
    + Tôi sẽ tự tạo thêm các kịch bản test cho AI thay vì để AI tự test vì AI vẫn còn bỏ qua bug và chưa thể tự kiểm thử độc lập một cách hiệu quả
    + Tôi sẽ thiết kế, bổ sung thêm quy ước để AI viết log những gì nó đã làm ngay từ khi bắt đầu dự án để tiện theo dõi hơn thay vì sau khi AI code xong mới bảo thêm log
    + Tôi sẽ tự thiết kế giao diện chi tiết hơn vì AI vẫn còn kém trong việc tối ưu UI/UX

## Nguyễn Minh Hiển

> **Bản nháp do Claude đề xuất** từ hội thoại 14/12–17/12/2026, theo yêu cầu của Hiển. Mỗi ý có mã AI-HIEN để đối chiếu. Hiển đọc, sửa thành lời của mình và xác nhận trước khi nộp; ý nào không đúng với trải nghiệm thật thì xóa.

1. Những công việc đã dùng AI để làm:
    + Nối các màn hình FE với API thật của Backend: adapter, phiên đăng nhập bằng cookie phía server, nhiều role (AI-HIEN-004)
    + Đối chiếu code và tài liệu với use case, business rule, api-contract của Backend (AI-HIEN-003, AI-HIEN-006, AI-HIEN-012)
    + Làm giao diện song ngữ VI/EN và menu cài đặt (AI-HIEN-015, AI-HIEN-019)
    + Chia PR, soạn mô tả PR, issue và lệnh `gh` (AI-HIEN-007, AI-HIEN-014, AI-HIEN-016)
    + Chẩn đoán lỗi khi đưa DB, API và FE lên Azure và máy lab (AI-HIEN-020, AI-HIEN-021, AI-HIEN-023)
    + Trích prompt và soạn hồ sơ AI-Usage (AI-HIEN-022)
2. Những công việc tự làm và tự kiểm tra:
    + Tự thiết kế lại giao diện trang Thống kê và quyết định giữ bản đã duyệt (AI-HIEN-012, AI-HIEN-014)
    + Tự tạo issue, push, mở PR, merge PR #49, #50, #63; AI chỉ soạn lệnh và kiểm tra kết quả (AI-HIEN-007, AI-HIEN-014, AI-HIEN-017)
    + Tự test trên trình duyệt và phát hiện lỗi: song ngữ mới dịch phần header, đăng nhập lỗi qua ngrok (AI-HIEN-015, AI-HIEN-023)
    + Phát hiện PR bị merge nhầm base và tự merge PR sửa (AI-HIEN-017)
    + Tự tạo Azure SQL và App Service, tự chạy migrate và seed, tự đặt mật khẩu demo (AI-HIEN-020, AI-HIEN-021)
    + Đọc kỹ báo cáo của AI và chất vấn chỗ AI tự ý sửa màn hình (AI-HIEN-009)
3. Tôi điều chỉnh cách AI làm việc ở đâu:
    + AI chỉ được commit local; tôi review rồi tự push (AI-HIEN-004)
    + Mọi chỉnh sửa tài liệu phải có nguồn trong docs, không có thì giữ nguyên (AI-HIEN-003)
    + Không sửa code Backend; agent viết code dùng Sonnet, AI chính (Opus) review theo docs; đọc lại docs thường xuyên; pull code mới trước khi push (AI-HIEN-004, AI-HIEN-007)
    + Yêu cầu AI giải thích phạm vi trước khi bắt tôi chọn phương án, và trả lời ngắn gọn (AI-HIEN-014, AI-HIEN-015)
    + Không cho AI tạo tiến trình mới hay ngắt lệnh tôi đang chạy (AI-HIEN-020)
    + Không đồng ý khi AI chẩn đoán sai hoặc chọn cách làm tôi không muốn (tải Azure CLI bản ZIP, deploy Vercel), tự chọn cách khác (AI-HIEN-021, AI-HIEN-023)
4. Lần sau tôi sẽ làm gì khác (ý kiến của Claude, Hiển chọn ý phù hợp):
    + Tránh PR xếp chồng khi reviewer chưa quen quy trình: hai lần gây rối (11 PR #34–#44 phải đóng; #59–#62 merge nhầm base). Mở lần lượt từng PR, hoặc bật tự xóa nhánh sau khi merge (AI-HIEN-007, AI-HIEN-016, AI-HIEN-017)
    + Yêu cầu AI báo trước mọi thay đổi hành vi màn hình, thay vì chỉ phát hiện khi đọc báo cáo (AI-HIEN-009)
    + Khi cố ý làm khác đặc tả (ví dụ bớt KPI ở trang Thống kê), thống nhất với nhóm và ghi vào `can_trao_doi_voi_backend.md` trước khi merge (AI-HIEN-012)
    + Không dán mật khẩu, chuỗi kết nối hay khóa bí mật vào khung chat; dùng biến môi trường hoặc `Read-Host`, và đổi các giá trị đã lộ sau demo (AI-HIEN-020, AI-HIEN-021, AI-HIEN-023)
    + Thêm bước thử đăng nhập qua HTTPS (proxy, tunnel) vào checklist trước khi bàn giao deploy (AI-HIEN-023)
    + Viết test cùng lúc khi sửa giao diện để coverage không giảm (AI-HIEN-014)
    + Khôi phục CI cho repo FE (đã bị xóa ngày 07/12) để không phải chạy kiểm tra bằng tay (AI-HIEN-014)
    + Ghi AI-Usage ngay sau mỗi việc thay vì gom cuối đợt (AI-HIEN-022)

**Nhận xét của Claude về chỗ AI làm chưa tốt trong phiên này** (để Hiển tham khảo khi viết phần trên):
- Đề xuất PR xếp chồng hai lần dù lần đầu đã gây rối.
- Sửa màn gán Staff/Speaker theo tài liệu Backend mà không hỏi riêng Hiển.
- Tự chọn mật khẩu demo khi seed DB local mà không báo rõ.
- Chẩn đoán `WEBSITES_PORT` khi chưa kiểm tra kiểu cấu hình container của App Service.
- Bàn giao FE qua ngrok trước khi thử đăng nhập bằng trình duyệt thật, nên lỗi CSRF sau proxy do Hiển phát hiện.
- Kế hoạch sửa tài liệu ban đầu trộn suy luận của AI với dữ kiện có nguồn.
