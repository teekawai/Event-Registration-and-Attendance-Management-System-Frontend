# Các điểm cần thống nhất với backend

Từ 14/12/2026, frontend có adapter API thật cho cả sáu giai đoạn, chọn bằng `SEVENT_DATA_MODE`. Các bảng Phase 4–6 bên dưới ghi giả định của bản mock lúc viết; nhiều mục đã được trả lời trong `doc/` của repo Backend. Các điểm còn mở khi nối API nằm ở [mục Tích hợp API thật](#tích-hợp-api-thật).

## Tích hợp API thật

| Nội dung | Nguồn | Frontend đang xử lý |
| --- | --- | --- |
| **Đã chốt: sửa nhầm vắng.** Dùng check-in #41 kèm `note` bắt buộc, không áp cửa sổ giờ, khóa khi sự kiện `Completed`. | BR-30, FR-ST-03 luồng 3d | Adapter gửi `note` cho lượt `Absent`. |
| **Đã chốt: điều kiện chứng nhận.** Không còn ngưỡng tỷ lệ; đủ điều kiện khi có ít nhất một lượt `Attended` và sự kiện `Completed`. | BR-12, BR-33, BR-34 | UI chỉ đọc cờ `eligible`; mock đã sửa theo BR-34. |
| **#16 bỏ qua `organiserId` khi người gọi là Organiser** và trả thêm sự kiện công khai của người khác, nên không lấy được riêng sự kiện của mình. | FR-AD-07; chú thích `EventQuery.OrganiserId` trong code Backend | Khu Organiser đọc tối đa 20 trang (100 sự kiện mỗi trang) rồi lọc theo chủ sự kiện. Đề nghị backend có tham số lọc sự kiện của chính Organiser. |
| **#33 trả `[]` cả khi Staff đã được gán sự kiện nhưng sự kiện chưa có phiên.** | FR-ST-01 luồng 2a | Màn hình hiện "Bạn chưa được gán vào sự kiện nào" theo FR-ST-01. Mục `hasAssignment` ở Phase 4 vẫn còn mở. |
| **Role trong access token có thể cũ tới 15 phút** sau khi người dùng được gán Staff/Speaker: `/auth/me` đọc role từ DB, còn `[Authorize(Roles)]` đọc claim của token. | BR-03; `AuthService.GetMeAsync` và các controller dùng `[Authorize(Roles = …)]` trong code Backend | Menu có thể hiện mục Staff/Speaker trước khi API cho phép; #33/#34 trả 403 thì trang chuyển `/403`. Cần backend xác nhận cách làm mới quyền. |
| **#17 chỉ trả tên diễn giả** (`speakers` là mảng chuỗi), trong khi tiêu chí chấp nhận của FR-OR-05 yêu cầu trang chi tiết sự kiện công khai hiện tên và đơn vị của Speaker. | FR-OR-05 tiêu chí chấp nhận, FR-PA-03 mẫu JSON #17; `EventSessionDto` | Trang công khai chỉ hiện tên diễn giả, nên chưa đạt tiêu chí này. Đề nghị backend trả thêm đơn vị trong `speakers` của #17. |
| **#35 không trả tên phiên**, #46 không có tổng số phiên. | `RegistrationResultDto`, `EligibilityItemDto` | Đăng ký gọi thêm #39 để lấy tên phiên; cột "Phiên có mặt" chỉ hiện số phiên có mặt. |
| **`title`, `detail` và thông báo lỗi từng ô của ProblemDetails chỉ có tiếng Việt.** Không bắt buộc: đề nghị hỗ trợ header `Accept-Language` (vi/en) cho các thông báo này. | api-contract mục 1.4 | Khi người dùng chọn English, frontend dịch theo `code` rồi theo mã HTTP, không hiện `title`/`detail`; lỗi từng ô giữ nguyên văn tiếng Việt. |

## Phase 4 · Điểm danh và theo dõi người tham dự

| Ưu tiên | Cần thống nhất | Tình trạng hiện tại |
| --- | --- | --- |
| Cao | **Sửa nhầm vắng sau giờ kết thúc (BR-30, #41).** Xác nhận có cho phép `Absent → Attended` sau `endAt` hay không, đến mốc nào, cách xác định lượt và giới hạn độ dài ghi chú. Xác nhận giờ trả về là giờ sửa hay giờ điểm danh thực tế. | Mock cho phép sau `endAt` đến khi sự kiện `Completed`, yêu cầu ghi chú 1–500 ký tự, thời điểm mới là giờ ghi nhận thao tác. UI dùng hộp thoại riêng. Quy tắc này là giả định. |
| Cao | **Cửa sổ check-in và trạng thái sự kiện (#41, #42).** Xác nhận hai biên đóng/mở, dùng đồng hồ máy chủ, điều kiện với `Draft`, `Cancelled`, `Completed`, cách gửi thời gian hiện tại hoặc các cờ thao tác. | Mock check-in thường trong `[startAt − 30 phút, endAt]`, chốt sau `endAt`, chặn sự kiện hủy. UI ước lượng từ giờ loader, adapter quyết định khi ghi. Chưa có cờ hoặc timestamp từ API thật. |
| Cao | **Gửi lặp, cạnh tranh và mất kết nối (#41, #42).** Xác nhận tính nguyên tử, kết quả hai Staff gửi đồng thời, lần check-in lặp, thứ tự chọn lượt khi email có cả lượt hủy và lượt đăng ký lại, cơ chế xác minh khi phản hồi bị mất. | Mock ưu tiên lượt còn hiệu lực trong đúng phiên, check-in lặp trả giờ cũ và giữ lịch sử, finalize lặp trả `markedAbsent = 0`. UI khóa gửi khi đang xử lý. Kết quả không xác định yêu cầu tải lại dữ liệu trước khi gửi lại. Backend cần bảo đảm nguyên tử và xác nhận cách đối soát chính xác theo lượt. |
| Cao | **Quyền trên phiên và dữ liệu cá nhân (#33, #34, #38, #43).** Xác nhận Staff được gán theo sự kiện, Speaker theo phiên và chỉ đọc. Chốt các trường Speaker được thấy, đặc biệt email và mã đăng ký, cùng hành vi sau khi gỡ phân công và khi truy cập phiên không tồn tại. | Mock kiểm tra quyền theo từng thao tác. Staff có tên, email, mã và giờ; Speaker đang thấy cùng các trường trong chế độ chỉ đọc. Nếu contract ẩn trường, adapter sẽ ánh xạ sang DTO phù hợp. Khi mất quyền trên phiên, UI quay về danh sách và bỏ dữ liệu chi tiết. |
| Cao | **Contract request/response và HTTP lỗi (#33, #34, #38, #41–43).** Cần mẫu JSON cho luồng thành công, lỗi theo trường, `401/403/404/422`, `CHECKIN_NOT_ALLOWED`, `INVALID_STATE` và response khi đã điểm danh. Chốt endpoint lấy metadata phiên, cấp `hasAssignment` để phân biệt chưa phân công với chưa có phiên. | Frontend dùng View DTO trong `app/attendance/contracts.ts` và factory tại `app/attendance/gateway.server.ts`. Màn hình hiện lấy dữ liệu từ kho mock dùng chung, chưa gọi HTTP backend thật. |
| Thường | **Tập trạng thái, query và tổng hợp (#38, #43).** Xác nhận `q`, `status`, `sort`, `page/pageSize`, tập trạng thái mặc định theo role, giá trị đếm cho Speaker, độ chính xác tỷ lệ và payload phân trang. | Staff xem `Confirmed/Attended/Absent`, Speaker xem các trạng thái trên dữ liệu mock. Tổng hợp toàn phiên độc lập bộ lọc, tỷ lệ dùng `Attended / (Attended + Absent)`, `null` khi mẫu số 0. UI hiển thị tối đa hai chữ số thập phân. |
| Thường | **Lịch sử và dữ liệu liên vai trò.** Xác nhận trường audit cho từng lượt khi check-in, sửa nhầm vắng và chốt, gồm actor, timestamp và ghi chú. Cần dữ liệu demo ở trước, trong, sau phiên và khi bị gỡ quyền. | Mock dùng chung dữ liệu với “Đăng ký của tôi” và màn Organiser. Các thao tác ghi cập nhật lịch sử bằng cùng hàm chuyển trạng thái của Phase 3. |

Nguồn đối chiếu gồm [thiết kế Phase 4](./interfaces-design/SEvent-Giai-doan-4-Diem-danh-va-nguoi-tham-du.docx), [FR-ST-03](./use-cases/FR-ST-03-check-in.md), [FR-ST-04](./use-cases/FR-ST-04-danh-dau-vang.md) và [FR-SP-02](./use-cases/FR-SP-02-nguoi-tham-du.md).

## Phase 5 · Đánh giá và chứng nhận

| Nội dung cần thống nhất | Tình trạng hiện tại |
| --- | --- |
| **Đánh giá và quyền gửi (#44).** Chốt nơi trả `canFeedback`, mã lỗi trùng hoặc sai trạng thái, phản hồi xác nhận gửi thành công và cách đối soát khi mất kết nối. Xác nhận cách đếm ký tự Unicode. | Mock kiểm tra quyền sở hữu, `Attended`, sự kiện chưa hủy và mỗi lượt chỉ gửi một lần. UI dùng chung dữ liệu đăng ký để kiểm tra lại quyền. Giới hạn nhận xét là 1.000 Unicode code point. |
| **Phản hồi theo vai trò (#45).** Xác nhận điểm trung bình và tổng lượt tính trên toàn phiên hay theo lọc, cấu trúc phân trang, trường định danh được phép trả cho Speaker. | Mock trả trung bình và tổng lượt của toàn phiên. Với Speaker, `participantName = null`, ID là ID đánh giá. Payload bỏ email, mã đăng ký và ID Participant. |
| **Điều kiện chứng nhận (#46, BR-34).** Xác nhận ngưỡng theo sự kiện, mẫu số và cách làm tròn, các trường tổng hợp và mã chứng nhận đã cấp. | Mock dùng mặc định 80% theo schema thiết kế, yêu cầu ít nhất một lượt `Attended`. Mẫu số gồm `Confirmed/Attended/Absent`. UI chỉ đọc cờ `eligible` từ adapter. |
| **Cấp hàng loạt (#47).** Chốt response `issued`, tính nguyên tử và xử lý hai yêu cầu đồng thời cho cùng sự kiện. | Mock cấp theo toàn sự kiện đã `Completed`, bỏ qua chứng nhận đã có bằng khóa sự kiện–Participant. Hai lần gọi trong cùng tiến trình không tạo trùng. Backend cần bảo đảm khóa duy nhất và ghi nguyên tử. |
| **Danh sách và bản in (#48–49).** Xác nhận nguồn số chứng nhận, múi giờ lấy năm cấp, quyền theo vai trò và tên người nhận, đơn vị cùng lịch sự kiện là dữ liệu lưu lúc cấp hay dữ liệu hiện tại. | Mock đệm ID sáu chữ số, dùng năm cấp theo giờ Việt Nam và đọc thông tin từ dữ liệu hiện tại. Participant chỉ xem của mình, Organiser chỉ xem sự kiện mình phụ trách, Admin được xem. Bản in dùng hộp thoại trình duyệt. |

Nguồn đối chiếu gồm [thiết kế Phase 5](./interfaces-design/SEvent-Giai-doan-5-Danh-gia-va-chung-nhan.docx) và [schema thiết kế](./sevent_schema.sql). Adapter nằm tại `app/outcomes/gateway.server.ts`.

## Phase 6 · Thống kê, báo cáo và XML

| Nội dung cần thống nhất | Tình trạng hiện tại |
| --- | --- |
| **Chỉ số và điều kiện lọc (#53–54).** Cần contract tám KPI, công thức tỷ lệ nếu có, tên trường và cách điền những ngày không phát sinh lượt. | Mock dùng tổng lượt, năm số đếm trạng thái, số sự kiện và số phiên. Khoảng mặc định 90 ngày theo ngày bắt đầu phiên giờ Việt Nam, tính cả hai đầu, loại sự kiện Draft/Cancelled. Xu hướng nhóm theo ngày đăng ký thực tế của cùng tập phiên. |
| **Chi tiết và xuất báo cáo (#55–56).** Cần tên tham số nhóm, trạng thái và phân trang, chính sách đồng nhất số liệu khi có thay đổi đồng thời, cấu trúc XML báo cáo và tên cột CSV. | Mock dùng cùng hàm lọc cho bảng, xu hướng, chi tiết và xuất. CSV có BOM UTF-8 và bảo vệ tên nhóm bắt đầu bằng công thức bảng tính. Organiser chỉ nhận báo cáo của sự kiện được giao. |
| **Schema xuất và nhập đăng ký (#50–52).** Cần XSD chính thức, namespace, thứ tự/trường tùy chọn, quy tắc định dạng giờ và mẫu lỗi `line/column/field/message`. | Mock cấp XSD do frontend định nghĩa để chạy thử. Xuất đủ năm trạng thái, nhập chỉ Confirmed/Waitlisted. Từ chối DTD, giới hạn 2 MB và 2.000 lượt. Vị trí lỗi nghiệp vụ là vị trí phần tử đăng ký. |
| **Quy tắc nhập và khóa giao dịch (#51, BR-52–56).** Chốt ngưỡng sức chứa, trùng lịch, quy tắc nhập sau hạn đăng ký/giờ phiên, cấp mã và thời điểm nhập; cách xử lý mất kết nối và hai tệp nhập đồng thời. | Mock kiểm tra hết dữ liệu trước khi ghi, phát hiện trùng trong tệp và dữ liệu hiện hữu, chặn trùng lịch và quá sức chứa Confirmed. Ghi theo trạng thái trong tệp, sinh mã mới và ghi `XmlImport`. Khung thời gian nhập hiện dựa vào trạng thái Published/RegistrationClosed. Backend cần giao dịch và ràng buộc nhất quán. |
| **Onboarding Participant nhập từ XML.** Chốt gửi lời mời, đặt mật khẩu và cập nhật hồ sơ của tài khoản đã có. | Mock tạo tài khoản mới không có mật khẩu đăng nhập và giữ hồ sơ tài khoản đã tồn tại. Khi mất phản hồi, UI yêu cầu tải lại danh sách để kiểm tra trước khi nhập lại. |

Adapter mock nằm tại `app/reports/mock.server.ts`, adapter API tại `app/reports/api.server.ts`; factory `app/reports/gateway.server.ts` chọn theo `SEVENT_DATA_MODE`. Đối chiếu [thiết kế Phase 6](./interfaces-design/SEvent-Giai-doan-6-Thong-ke-bao-cao-va-XML.docx) trước khi ánh xạ API thật.
