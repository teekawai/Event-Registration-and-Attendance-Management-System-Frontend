# Kế hoạch triển khai frontend SEvent

## Tiến độ hiện tại

**Phase 1–6 đã có bản mock cho 42 use case và adapter API thật** trên nhánh `feat/25-backend-integration` (14/12/2026). `SEVENT_DATA_MODE=api|mock` chọn nguồn dữ liệu, `SEVENT_API_URL` là địa chỉ API, theo [hướng dẫn tích hợp backend](./huong-dan-tich-hop-backend.md). Luồng end-to-end đủ 5 role đã chạy với backend chạy trên máy. Checklist bên dưới chưa đánh dấu vì còn chờ review nhánh và nghiệm thu trên bản deploy. Tài liệu hiện có gồm [42 use case](./use-cases) (đồng bộ từ Backend ngày 13/12/2026, kèm [API contract](../api-contract.md), [tổng quan](./00-overview.md) và [quy tắc nghiệp vụ](./01-business-rules.md)), [quy ước tổ chức frontend](./agent.md) và [schema PostgreSQL thiết kế](./sevent_schema.sql).

**Việc tiếp theo** là review và merge nhánh tích hợp, nghiệm thu trên URL deploy ([issue #25](https://github.com/teekawai/Event-Registration-and-Attendance-Management-System-Frontend/issues/25)), rồi thống nhất các điểm còn mở trong [trao đổi với backend](./can_trao_doi_voi_backend.md#tích-hợp-api-thật).

## Cách tiếp tục công việc

- Đọc use case theo mã trong checklist. Dùng phần giao diện, API, luồng lỗi và tiêu chí chấp nhận trong từng use case để xác định việc cần làm.
- Theo [quy ước frontend](./agent.md) khi thêm route, layout và component. Dùng lại màn hình hoặc component khi các vai trò có cùng luồng và dùng quyền từ API để xác định dữ liệu, thao tác được phép.
- Trước khi tích hợp từng nhóm API, đối chiếu URL, request, response, mã lỗi và phạm vi quyền với backend. Các use case tham chiếu `api-contract.md`, `00-overview.md` và `01-business-rules.md`. Nếu chưa có tài liệu đối chiếu, ghi rõ phần cần xác nhận. Dữ liệu giả có thể dùng để làm giao diện trong lúc chờ API.
- Mỗi nhóm màn hình cần xử lý trạng thái tải, dữ liệu rỗng, lỗi và làm mới dữ liệu sau thao tác ghi. Giữ cách hiển thị giờ Việt Nam và chuyển đổi tham số thời gian đúng theo contract.
- Đánh dấu `[x]` khi toàn bộ mã FR của mục đã đạt tiêu chí chấp nhận. Nếu mục triển khai dở, ghi mã đã hoàn thành hoặc tách checklist theo mã để theo dõi. Cập nhật tổng tiến độ và ghi ngày, kết quả kiểm tra, phần còn vướng vào nhật ký cuối file.
- Khi có thay đổi mã, chạy `npm run typecheck` và `npm run build`, rồi kiểm tra luồng thực tế với API bằng các role liên quan. Ghi rõ nếu chỉ kiểm tra được với dữ liệu giả.

## Giai đoạn 1 · Xác thực và phân quyền

**Chạy bản mock** bằng `npm run dev` rồi mở `/login`. Email Admin là `admin@sevent.local` và mật khẩu là `admin`. Đăng nhập Admin chuyển tới `/admin/events`. Có thể tạo Participant từ `/register`. Phiên, tài khoản và dữ liệu quản trị mock nằm trong bộ nhớ máy chủ phát triển và mất khi khởi động lại.

**Đã triển khai ở mức mock** · Form đăng nhập theo [đặc tả Word](./interfaces-design/SEvent-Dac-ta-giao-dien-dang-nhap.docx), đăng ký Participant, phiên cookie HttpOnly với mô phỏng gia hạn, đăng xuất, điều hướng và bảo vệ các trang đích theo role. Cần tích hợp API thật, hoàn thiện menu từng role và nghiệm thu trước khi đánh dấu hoàn thành.

- [ ] **FR-CM-01** · Làm trang đăng nhập, kiểm tra form và tích hợp login. Khi access token hết hạn, gọi refresh và thử lại yêu cầu theo API.
- [ ] **FR-CM-02** · Thêm đăng xuất, xóa thông tin phiên, chuyển về trang đăng nhập và thông báo khi refresh token hết hạn.
- [ ] **FR-CM-05** · Lấy người dùng hiện tại qua `/auth/me`. Thiết lập menu, trang đích và bảo vệ route theo 5 role. Xử lý `/403` và quay lại route hợp lệ sau đăng nhập.
- [ ] **FR-PA-01** · Làm form đăng ký tài khoản Participant, hiển thị lỗi theo trường và xử lý email trùng.

**Nghiệm thu** · Participant tạo được tài khoản. Cả 5 role vào đúng khu vực. Kiểm tra truy cập URL trực tiếp, phiên hết hạn và đăng xuất.

## Giai đoạn 2 · Thiết lập và công bố sự kiện

**Đã triển khai ở mức mock**

| Mã use case | Phần có thể dùng thử |
| --- | --- |
| FR-AD-01, FR-AD-02 | Danh sách 137 tài khoản ban đầu, lọc và phân trang. Tạo Organiser, báo lỗi trùng email và dùng tài khoản vừa tạo để đăng nhập. |
| FR-AD-04, FR-AD-05 | Thêm, sửa và xóa mềm danh mục. Báo lỗi tên trùng, đang sử dụng hoặc sức chứa thấp hơn phiên sắp tới. |
| FR-AD-06, FR-AD-07 | Lọc danh sách theo URL, tạo bản nháp, đổi Organiser, sửa sự kiện, xem lịch sử, đổi trạng thái và xóa bản nháp. Form giờ Việt Nam chuyển sang UTC. |
| FR-OR-01–03 | Organiser xem và sửa sự kiện của mình, thao tác vòng đời và quản lý phiên. Mock kiểm tra trùng địa điểm theo khoảng nửa mở và mô phỏng số lượt chờ được nâng khi tăng sức chứa. |
| FR-OR-04, FR-OR-05 | Tạo, gán và gỡ Staff/Speaker. Chế độ mock: Organiser đặt mật khẩu khi tạo tài khoản mới, tài khoản đăng nhập được ngay và xem danh sách phiên được gán. Chế độ API: không đặt mật khẩu; tài khoản mới ở trạng thái chưa kích hoạt, Organiser nhận mã kích hoạt một lần để báo người được phân công kích hoạt qua Đăng ký (A4, BR-08). Chi tiết sự kiện công khai hiển thị Speaker và lịch sử từng lượt đăng ký thuộc giai đoạn 3. |

Giao diện Admin bám [thiết kế Word](./interfaces-design/SEvent-Dac-ta-giao-dien-Admin.docx). Có thể dùng `organiser1@sevent.local` đến `organiser3@sevent.local` với mật khẩu `organiser123`, hoặc đăng nhập bằng Organiser vừa tạo. Mục Thống kê có route trong menu. KPI, biểu đồ và xuất báo cáo thuộc giai đoạn 6.

### Thay mock bằng API thật

1. Tạo adapter phía máy chủ triển khai `ManagementGateway` trong [contracts.ts](../app/management/contracts.ts). Dùng các mã endpoint trong use case để ánh xạ thao tác danh sách, chi tiết và `execute(command)` sang HTTP. DTO giao diện dùng chuỗi UTC, dữ liệu phân trang `{ items, total, page, pageSize }` và ID số theo schema thiết kế.
2. Đổi factory [gateway.server.ts](../app/management/gateway.server.ts) để trả adapter API theo phiên của `request`. Route loader/action và component không cần gọi thẳng endpoint. Phiên đăng nhập đi qua [session.server.ts](../app/auth/session.server.ts); chế độ mock dùng [mock-auth.server.ts](../app/auth/mock-auth.server.ts) bên dưới.
3. Ánh xạ lỗi API sang `ManagementError` gồm HTTP status, thông báo và lỗi theo tên trường. Nút chuyển trạng thái theo sơ đồ ở mục 2 của [quy tắc nghiệp vụ Backend](https://github.com/teekawai/Event-Registration-and-Attendance-Management-System-Backend/blob/main/doc/srs/01-business-rules.md): `Draft → Published → RegistrationClosed → Completed`, và `Cancelled` từ ba trạng thái đầu (FR-OR-02). API vẫn kiểm tra điều kiện chuyển và quyền theo tài nguyên.
4. Kiểm tra lại các luồng 400/403/404/409/422, tải lại sau thao tác lưu, quyền sau khi đổi Organiser và các trường hợp đăng ký liên quan tới thay đổi sức chứa hoặc hủy sự kiện.

- [ ] **FR-AD-01, FR-AD-02** · Làm danh sách người dùng có tìm kiếm, lọc, sắp xếp và phân trang. Thêm form tạo Organiser.
- [ ] **FR-AD-04, FR-AD-05** · Làm màn quản lý loại sự kiện và địa điểm, gồm thêm, sửa, xác nhận xóa và hiển thị lỗi ràng buộc từ API.
- [ ] **FR-AD-06, FR-AD-07** · Admin tạo sự kiện `Draft`, gán Organiser và quản lý danh sách, chi tiết, trạng thái sự kiện. Xử lý quy tắc chỉ xóa sự kiện `Draft`.
- [ ] **FR-OR-01, FR-OR-02** · Organiser xem và sửa sự kiện của mình, chuyển trạng thái, nhập lý do khi hủy và xem lịch sử trạng thái. Dùng chung phần chi tiết phù hợp với Admin.
- [ ] **FR-OR-03** · Quản lý phiên, địa điểm, khung giờ và sức chứa. Hiển thị lỗi lịch, sức chứa và ràng buộc khi xóa phiên.
- [ ] **FR-OR-04, FR-OR-05** · Thêm, gán và gỡ Staff theo sự kiện, Speaker theo phiên. Gán theo email, tài khoản chưa có thì Backend tạo tài khoản chưa kích hoạt và trả `activationCode` (BR-07, BR-08).

**Nghiệm thu** · Admin tạo và giao sự kiện. Organiser tạo phiên, gán nhân sự và công bố được sự kiện hợp lệ. Luồng công bố yêu cầu sự kiện có phiên và còn hạn đăng ký.

## Giai đoạn 3 · Đăng ký phiên và danh sách chờ

**Đã triển khai ở mức mock** theo [đặc tả Giai đoạn 3](./interfaces-design/SEvent-Giai-doan-3-Dang-ky-phien-va-danh-sach-cho.docx). Bảng [đối chiếu đặc tả](./agent-history/phase-3-doi-chieu-dac-ta.md) ghi từng yêu cầu, bằng chứng và điểm cần backend xác nhận. Cách chia việc và nhật ký nằm trong [kế hoạch multi-agent](./agent-history/phase-3-ke-hoach-multi-agent.md).

| Mã use case | Phần có thể dùng thử |
| --- | --- |
| FR-PA-02, FR-PA-03 | `/events` cho khách và mọi role: thẻ 3/2/1 cột, tìm, lọc loại, khoảng ngày, sắp xếp. `/events/:id`: thông tin, liên hệ, phiên có địa điểm, diễn giả, số chỗ và số người chờ. Draft/Cancelled trả 404. |
| FR-PA-04 | Đăng ký từng phiên: mã khi Confirmed, số thứ tự khi Waitlisted, lỗi đăng ký lặp, trùng giờ (có tên phiên), đóng đăng ký, lỗi mạng tại thẻ phiên. Khách đăng nhập xong quay về đúng phiên. |
| FR-PA-05, FR-PA-06 | `/me/registrations`: mã cỡ lớn, lọc, sắp xếp, hủy theo `canCancel`, drawer chi tiết lượt của mình, nút Làm mới. |
| FR-OR-06, FR-OR-07, FR-OR-08 | Tab Đăng ký trong chi tiết sự kiện (Admin và Organiser): chọn phiên, tìm, lọc, sắp xếp, drawer chi tiết có lịch sử, danh sách chờ theo thứ tự. Organiser dùng sidebar như Admin. |

Chạy `npm run dev`. Participant mẫu `participant1@sevent.local`, `participant2@sevent.local` với mật khẩu `participant123`; Organiser `organiser1@sevent.local` sở hữu sự kiện 1, 4, 7. Tích hợp API theo cùng cách Giai đoạn 2: triển khai `RegistrationGateway` trong [contracts.ts](../app/registration/contracts.ts) và đổi factory [gateway.server.ts](../app/registration/gateway.server.ts).

- [ ] **FR-PA-02, FR-PA-03** · Làm danh sách và chi tiết sự kiện công khai, gồm lịch phiên, địa điểm, diễn giả, số chỗ còn lại và trạng thái mở đăng ký.
- [ ] **FR-PA-04** · Cho Participant đăng ký phiên. Hiển thị mã khi `Confirmed`, thứ tự khi `Waitlisted`, và lỗi trùng lịch, đăng ký lặp hoặc hết hạn.
- [ ] **FR-PA-05, FR-PA-06** · Làm trang Đăng ký của tôi, hiển thị mã và trạng thái. Cho hủy lượt hợp lệ theo cờ API và làm mới dữ liệu sau khi hủy.
- [ ] **FR-OR-06, FR-OR-07, FR-OR-08** · Làm danh sách đăng ký theo phiên, chi tiết lượt và lịch sử trạng thái, cùng danh sách chờ chỉ đọc theo thứ tự.

**Nghiệm thu** · Kiểm tra phiên còn chỗ, phiên đầy, hủy lượt và tăng sức chứa. Backend quyết định việc tự nâng lượt chờ, frontend hiển thị dữ liệu đã cập nhật. Kiểm tra việc hủy sự kiện phản ánh đúng trạng thái các lượt liên quan.

## Giai đoạn 4 · Điểm danh và theo dõi người tham dự

**Đã triển khai ở mức mock** theo [thiết kế Giai đoạn 4](./interfaces-design/SEvent-Giai-doan-4-Diem-danh-va-nguoi-tham-du.docx). Staff có màn check-in, chốt vắng và sửa nhầm vắng. Speaker xem kết quả tại phiên được phân công. Dữ liệu ghi nhận và lịch sử dùng chung với giai đoạn 3. Xem [các điểm cần thống nhất với backend](./can_trao_doi_voi_backend.md) trước khi tích hợp và nghiệm thu API.

- [ ] **FR-ST-01, FR-ST-02, FR-ST-05** · Làm danh sách phiên được gán cho Staff, màn chi tiết có tìm kiếm người đăng ký và thẻ kết quả điểm danh. Kiểm tra thao tác trên điện thoại.
- [ ] **FR-ST-03** · Check-in bằng mã đăng ký hoặc email trong phiên đang chọn. Xử lý giới hạn thời gian, lượt đã check-in và ngoại lệ sửa đánh dấu vắng có ghi chú.
- [ ] **FR-ST-04** · Chốt điểm danh sau khi phiên kết thúc, có bước xác nhận và hiển thị số lượt được đánh dấu vắng.
- [ ] **FR-SP-01, FR-SP-02** · Làm danh sách phiên của Speaker và tab người tham dự chỉ đọc, có kết quả điểm danh.

**Nghiệm thu** · Chạy luồng từ tạo sự kiện, công bố và đăng ký đến check-in và chốt vắng. Kiểm tra mã thuộc phiên khác, check-in lặp, chốt lặp và truy cập phiên ngoài phạm vi được gán.

## Giai đoạn 5 · Đánh giá và chứng nhận

**Đã triển khai ở mức mock** theo [thiết kế Giai đoạn 5](./interfaces-design/SEvent-Giai-doan-5-Danh-gia-va-chung-nhan.docx). Participant gửi đánh giá và xem chứng nhận, Speaker xem đánh giá ẩn danh, Admin và Organiser xét điều kiện và cấp cho toàn sự kiện. [Nội dung chờ backend xác nhận](./can_trao_doi_voi_backend.md#phase-5--đánh-giá-và-chứng-nhận) gồm công thức đủ điều kiện, contract phân quyền và dữ liệu bản in.

- [ ] **FR-PA-07** · Cho Participant đánh giá một lần cho lượt `Attended`, với điểm 1–5 sao và nhận xét tùy chọn.
- [ ] **FR-OR-15, FR-SP-03** · Hiển thị điểm trung bình và danh sách đánh giá. Giữ thông tin người gửi ẩn danh trong màn hình Speaker.
- [ ] **FR-OR-10, FR-OR-11** · Hiển thị điều kiện và trạng thái cấp chứng nhận theo dữ liệu backend. Cho Organiser cấp hàng loạt khi sự kiện `Completed`.
- [ ] **FR-PA-08** · Hiển thị danh sách chứng nhận và trang chi tiết có bố cục in hoặc lưu PDF bằng trình duyệt.

**Nghiệm thu** · Kiểm tra quyền gửi và xem đánh giá, tính ẩn danh, cấp chứng nhận lặp và in chứng nhận của đúng người nhận.

## Giai đoạn 6 · Thống kê, báo cáo và nhập/xuất XML

**Đã triển khai ở mức mock** theo [thiết kế Giai đoạn 6](./interfaces-design/SEvent-Giai-doan-6-Thong-ke-bao-cao-va-XML.docx). Dashboard Admin và tab Thống kê dùng chung bộ lọc, KPI, bảng, biểu đồ, chi tiết và xuất CSV/XML. Tab XML xuất đăng ký, tải XSD và nhập hai bước trên cùng kho đăng ký. [Nội dung chờ backend xác nhận](./can_trao_doi_voi_backend.md) gồm định nghĩa tám KPI, XSD thật và chính sách tài khoản được tạo từ XML.

- [ ] **FR-AD-08, FR-OR-16** · Làm dashboard có KPI, bộ lọc, bảng, biểu đồ và xem chi tiết từ số liệu tổng hợp. Dashboard Organiser giới hạn theo sự kiện được giao.
- [ ] **FR-AD-09, FR-OR-17** · Xuất báo cáo CSV/XML theo bộ lọc đang áp dụng trên dashboard.
- [ ] **FR-OR-13, FR-OR-14** · Làm tab XML để xuất danh sách đăng ký, tải XSD và nhập XML. Hiển thị lỗi kiểm tra cú pháp và nghiệp vụ do backend trả về, số lượt nhập và số tài khoản mới khi thành công. Có thể triển khai song song sau giai đoạn 3 khi API và XSD đã sẵn sàng.

**Nghiệm thu** · Số liệu bảng, danh sách chi tiết và file xuất khớp nhau. CSV mở được với tiếng Việt đúng. XML hợp lệ nhập thành công, còn XML lỗi hiển thị lỗi đầy đủ và không tạo lượt dở dang.

## Lưu ý khi đối chiếu schema và API

- [Schema SQL](./sevent_schema.sql) là bản thiết kế. Database thực tế được tạo qua EF Core migrations. Frontend lấy cấu trúc dữ liệu và mã lỗi từ API đã xác nhận.
- `events.organiser_id`, `event_staff` và `session_speakers` xác định các phạm vi khác nhau. Backend kiểm tra quyền trên tài nguyên, frontend xử lý phản hồi và quyền thao tác tương ứng.
- Các quy tắc cạnh tranh chỗ, nâng lượt chờ, khung giờ check-in, xét điều kiện chứng nhận và nhập XML toàn bộ thuộc backend. Frontend hiển thị kết quả từ API và làm mới màn hình liên quan.

## Nhật ký bàn giao

| Ngày | Tiến độ | Kết quả và việc tiếp theo |
| --- | --- | --- |
| 2026-12-07 | 0/42 use case | Lập kế hoạch từ tài liệu hiện có. Bắt đầu giai đoạn 1 với contract đăng ký, đăng nhập, refresh và `/auth/me`. |
| 2026-12-07 | Phase 1 có bản mock | Đã kiểm tra typecheck, build và luồng HTTP cho Admin, Participant, phân quyền, lỗi form và đăng xuất. Bước tiếp theo là tích hợp backend, kiểm tra giao diện trên trình duyệt và triển khai Admin theo thiết kế sẽ cung cấp. |
| 2026-12-08 | Phase 3 có bản mock cho 8 use case | Triển khai theo đặc tả Giai đoạn 3 bằng quy trình Điều phối, Coding, Review. Lint toàn repo, typecheck, 24 unit test, build đều xanh; nghiệm thu HTTP 31/31 ca, gồm toàn bộ bảng ca kiểm thử xuyên vai trò của đặc tả. Còn nối API thật và xác nhận các điểm trong [bảng đối chiếu](./agent-history/phase-3-doi-chieu-dac-ta.md). |
| 2026-12-14 | Phase 1–6 có adapter API thật | Nhánh `feat/25-backend-integration`: nền HTTP client, phiên cookie HttpOnly phía server, nhiều role, và adapter cho management, registration, attendance, outcomes, reports/XML. Lint, typecheck, 187 test, build đều xanh. Nghiệm thu end-to-end 12/12 bước với backend chạy trên máy, gồm bản production build và chế độ mock. Chi tiết ở [lịch sử](./agent-history/lich-su-trien-khai.md#2026-12-14--tích-hợp-backend-thật). Còn review nhánh, nghiệm thu trên bản deploy và đánh dấu checklist. |
| 2026-12-07 | Phase 2 có bản mock cho 11 use case | Đã triển khai thiết kế Admin và chi tiết sự kiện dùng chung với Organiser. Typecheck, build và kiểm tra HTTP các luồng chính đã qua. Còn đối chiếu API, kiểm tra viewport trên trình duyệt và nghiệm thu tích hợp với các luồng đăng ký. |
