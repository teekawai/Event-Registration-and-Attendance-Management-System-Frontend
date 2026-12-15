# Reflection — Nguyễn Quang Khải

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