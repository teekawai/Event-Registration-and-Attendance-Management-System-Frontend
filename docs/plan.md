# SEvent – Kế hoạch và phân công 3 tuần

Cập nhật: 06/12/2026

Đây là bản phân công duy nhất của Nhóm 4 cho đồ án SSI06, từ 03/12 đến 23/12/2026, gồm code, CI/CD và deploy. **File này là bản sao.** Bản gốc là `doc/plan.md` trong [repo Backend](https://github.com/teekawai/Event-Registration-and-Attendance-Management-System-Backend/blob/main/doc/plan.md). Muốn đổi phân công thì sửa bản gốc qua PR, rồi chép sang đây trong cùng ngày.

## Mốc thời gian

Ba mốc lấy theo đề xuất ngày 03/12, **chưa chốt** cho tới khi cả nhóm đồng ý.

| Mốc | Ngày | Điều kiện qua mốc |
| --- | --- | --- |
| M1 | 09/12/2026 (thứ Tư) | Đăng nhập được trên URL đã deploy (FE gọi API thật, DB thật); CI chạy trên mọi PR; xong hàng rào H2–H4, H6–H8 (có JSON mẫu cho mọi endpoint); ERD + migration chạy được |
| M2 | 16/12/2026 (thứ Tư) | Đóng băng tính năng: đủ 42 use case ở mức chạy được; luồng đăng ký → điểm danh → đánh giá → chứng nhận chạy end-to-end trên bản deploy; XML import/export qua XSD |
| M3 | 23/12/2026 (thứ Tư) | Nộp bài: test xong, dashboard + export, Swagger đủ, thư mục AI-Usage, tài liệu, video/demo |

## Phân công theo cặp

Chia theo tầng (Tuấn chốt 06/12): cặp BE là Tuấn + Đạo, cặp FE là Khải + Hiển. Ai giữ nhóm use case nào trong mỗi cặp là đề xuất, **chưa chốt**. Mỗi nhóm use case có 1 người BE làm đầu mối API: FE cần hỏi API của màn hình nào thì hỏi đúng người đó.

### Cặp BE: Tuấn + Đạo

**Việc chung của cặp**

- Quy ước API chung (H2): format lỗi, phân trang, enum, ngày giờ
- JSON mẫu cho endpoint (H6, ai viết **chưa chốt**)
- Review PR BE của nhau

**Tuấn**

- Nền: entity cho mọi bảng + AppDbContext + migration đầu (H3); quy ước BE; gom thư mục AI-Usage
- Sự kiện và phiên (đầu mối API):
  - FR-AD-06 Tạo sự kiện, gán Organiser
  - FR-AD-07 Quản lý tất cả sự kiện
  - FR-OR-01 Xem và sửa sự kiện
  - FR-OR-02 Đổi trạng thái sự kiện
  - FR-OR-03 Quản lý phiên
  - FR-PA-02 Danh sách sự kiện
  - FR-PA-03 Chi tiết sự kiện
- Đăng ký và danh sách chờ (đầu mối API):
  - FR-PA-04 Đăng ký phiên
  - FR-PA-05 Hủy đăng ký
  - FR-PA-06 Đăng ký của tôi
  - FR-OR-06 Danh sách đăng ký
  - FR-OR-07 Chi tiết đăng ký
  - FR-OR-08 Danh sách chờ
- Đánh giá (đầu mối API):
  - FR-PA-07 Gửi đánh giá
  - FR-OR-15 Xem đánh giá (Organiser)
  - FR-SP-03 Xem đánh giá (Speaker)
- Chứng nhận (đầu mối API):
  - FR-OR-10 Xét điều kiện chứng nhận
  - FR-OR-11 Cấp chứng nhận
  - FR-PA-08 Chứng nhận của tôi
- Báo cáo (đầu mối API):
  - FR-AD-08 Thống kê toàn hệ thống
  - FR-AD-09 Xuất báo cáo (Admin)
  - FR-OR-16 Thống kê sự kiện
  - FR-OR-17 Xuất báo cáo (Organiser)

**Đạo**

- Nền: Common BE (H4): lỗi chung, phân trang, người dùng hiện tại, kiểm tra role
- Việc riêng: toàn bộ CI/CD và deploy; soạn và chốt quy trình branch/PR
- Tài khoản và người dùng (đầu mối API):
  - FR-CM-01 Đăng nhập
  - FR-CM-02 Đăng xuất
  - FR-CM-05 Giao diện theo role
  - FR-PA-01 Đăng ký tài khoản
  - FR-AD-01 Danh sách người dùng
  - FR-AD-02 Tạo tài khoản Organiser
- Danh mục (đầu mối API):
  - FR-AD-04 Quản lý loại sự kiện
  - FR-AD-05 Quản lý địa điểm
- Staff và Speaker (đầu mối API):
  - FR-OR-04 Quản lý Staff
  - FR-OR-05 Quản lý Speaker
  - FR-SP-01 Phiên của tôi
  - FR-SP-02 Người tham dự
- Điểm danh (đầu mối API):
  - FR-ST-01 Xem phiên
  - FR-ST-02 Người đăng ký của phiên
  - FR-ST-03 Check-in
  - FR-ST-04 Đánh dấu vắng
  - FR-ST-05 Kết quả điểm danh
- XML (đầu mối API):
  - FR-OR-13 Xuất XML
  - FR-OR-14 Nhập XML

Tuấn 23 use case, Đạo 19 use case vì Đạo còn CI/CD và deploy.

### Cặp FE: Khải + Hiển

**Việc chung của cặp**

- Thống nhất layout, component dùng chung và cách hiện lỗi, loading, danh sách rỗng
- Review PR FE của nhau

**Khải** (màn hình dùng API của Tuấn)

- Nền: khung FE (H7): router đủ route, layout, API client, chế độ mock
- Việc riêng: dashboard với 2 loại biểu đồ
- Sự kiện và phiên:
  - FR-AD-06 Tạo sự kiện, gán Organiser
  - FR-AD-07 Quản lý tất cả sự kiện
  - FR-OR-01 Xem và sửa sự kiện
  - FR-OR-02 Đổi trạng thái sự kiện
  - FR-OR-03 Quản lý phiên
  - FR-PA-02 Danh sách sự kiện
  - FR-PA-03 Chi tiết sự kiện
- Đăng ký và danh sách chờ:
  - FR-PA-04 Đăng ký phiên
  - FR-PA-05 Hủy đăng ký
  - FR-PA-06 Đăng ký của tôi
  - FR-OR-06 Danh sách đăng ký
  - FR-OR-07 Chi tiết đăng ký
  - FR-OR-08 Danh sách chờ
- Đánh giá:
  - FR-PA-07 Gửi đánh giá
  - FR-OR-15 Xem đánh giá (Organiser)
  - FR-SP-03 Xem đánh giá (Speaker)
- Chứng nhận:
  - FR-OR-10 Xét điều kiện chứng nhận
  - FR-OR-11 Cấp chứng nhận
  - FR-PA-08 Chứng nhận của tôi
- Báo cáo:
  - FR-AD-08 Thống kê toàn hệ thống
  - FR-AD-09 Xuất báo cáo (Admin)
  - FR-OR-16 Thống kê sự kiện
  - FR-OR-17 Xuất báo cáo (Organiser)

**Hiển** (màn hình dùng API của Đạo)

- Nền: AuthContext, lưu token, route guard, menu theo role (H8)
- Việc riêng: checklist OWASP; review bảo mật mọi PR về đăng nhập và XML (XXE)
- Tài khoản và người dùng:
  - FR-CM-01 Đăng nhập
  - FR-CM-02 Đăng xuất
  - FR-CM-05 Giao diện theo role
  - FR-PA-01 Đăng ký tài khoản
  - FR-AD-01 Danh sách người dùng
  - FR-AD-02 Tạo tài khoản Organiser
- Danh mục:
  - FR-AD-04 Quản lý loại sự kiện
  - FR-AD-05 Quản lý địa điểm
- Staff và Speaker:
  - FR-OR-04 Quản lý Staff
  - FR-OR-05 Quản lý Speaker
  - FR-SP-01 Phiên của tôi
  - FR-SP-02 Người tham dự
- Điểm danh:
  - FR-ST-01 Xem phiên
  - FR-ST-02 Người đăng ký của phiên
  - FR-ST-03 Check-in (dùng được trên điện thoại)
  - FR-ST-04 Đánh dấu vắng
  - FR-ST-05 Kết quả điểm danh
- XML:
  - FR-OR-13 Xuất XML
  - FR-OR-14 Nhập XML

Nếu Khải bị chậm ở tuần 2, Hiển nhận thêm các màn hình chứng nhận (FR-OR-10 Xét điều kiện chứng nhận, FR-OR-11 Cấp chứng nhận, FR-PA-08 Chứng nhận của tôi).

## Làm độc lập: hàng rào chung và quy tắc

Chỉ có 6 việc nền buộc phải xong trước, gom hết vào 07–09/12 (H1 đã chốt 06/12; seed H5 để sau). Sau đó không ai phải chờ code của người khác: BE làm trên dữ liệu seed, FE làm trên dữ liệu mock theo contract.

| # | Việc nền | Người làm | Xong trước | Ai đang cần | Trong lúc chờ thì làm gì |
| --- | --- | --- | --- | --- | --- |
| H2 | Quy ước API chung: format lỗi (ProblemDetails + danh sách mã lỗi), format phân trang, enum dạng chuỗi, định dạng ngày giờ | Tuấn + Đạo | 07/12 | Cả 4 | Không có, phải chốt trước |
| H3 | Entity cho mọi bảng + AppDbContext + 1 migration đầu theo `sevent_schema.sql` | Tuấn | 08/12 | Đạo | Đạo làm CI/CD và H4 |
| H4 | Common BE: AppException + middleware lỗi, PagedResult, helper lấy user hiện tại và kiểm tra role; `POST /auth/login` trả token với tài khoản seed | Đạo | 08/12 | Tuấn | Tuấn làm H3 |
| H6 | JSON request/response mẫu cho mọi endpoint của cặp mình, ghi ở mục API của từng use case | Tuấn, Đạo | 09/12 (M1) | Khải, Hiển | FE làm khung, layout, form tĩnh |
| H7 | Khung FE: router đủ route (trang trống), layout, API client (base URL từ env, gắn token, đọc lỗi ProblemDetails), công tắc mock | Khải | 08/12 | Hiển | Hiển dựng trang đăng nhập, đăng ký như component riêng |
| H8 | AuthContext (user, role, token, login, logout) + route guard; có "đăng nhập giả" chọn role để dev | Hiển | 08/12 | Khải | Khải tạm gán role cứng |

Quy tắc sau hàng rào:

1. **BE làm trên seed, không chờ API của người khác.** Ví dụ Đạo test check-in trên lượt `Confirmed` có sẵn trong seed, Tuấn viết báo cáo trên seed mà không chờ phần điểm danh. Thiếu dữ liệu thì tự thêm vào seed bằng PR nhỏ.
2. **FE làm trên mock.** Mỗi endpoint có file mock lấy từ JSON mẫu H6, bật/tắt bằng biến `VITE_USE_MOCK`. Khi API thật merge thì chỉ tắt mock cho endpoint đó, không sửa màn hình.
3. **Đổi contract sau H6** thì sửa use case/`api-contract.md` và mock trong cùng PR, báo người cùng cặp. Không đổi lặng lẽ.
4. **Mỗi người một vùng thư mục:** BE theo module (`Controllers/`, `Services/`, `Dtos/<Module>`), FE theo `src/pages/<module>`. File dùng chung (`Program.cs`, `AppDbContext`, router, menu) chỉ sửa nhỏ và merge sớm trong ngày.
5. **Đổi schema sau H3:** ai cần thì tự thêm migration theo CONTRIBUTING mục 5 và báo cả nhóm, không phải nhờ Tuấn.
6. **Gọi chéo module trong BE** (hủy sự kiện thì hủy lượt đăng ký, check-in đọc `registrations`): truy vấn thẳng bảng qua `AppDbContext`, không chờ service của người kia.
7. **Kẹt quá nửa ngày** vì việc của người khác thì báo nhóm ngay và chuyển sang việc khác trong danh sách của mình.

Phụ thuộc còn lại là không tránh được nhưng không chặn code: tự deploy cần CI/CD của Đạo, và demo end-to-end tuần 3 cần mọi phần đã merge.

## Kế hoạch theo tuần

Tuần 1 xong hàng rào và đăng nhập được trên bản deploy, tuần 2 làm hết use case (mỗi người chạy song song), tuần 3 chỉ nối API thật, test, sửa lỗi và nộp. FE tắt mock từng màn hình ngay khi API tương ứng đã merge, không đợi tới tuần 3.

| Người | Tuần 1 (03–09/12) → M1 | Tuần 2 (10–16/12) → M2 | Tuần 3 (17–23/12) → M3 |
| --- | --- | --- | --- |
| Tuấn (cặp BE) | H2, H3, H6; API: FR-AD-06 Tạo sự kiện, gán Organiser; FR-AD-07 Quản lý tất cả sự kiện; FR-OR-01 Xem và sửa sự kiện; FR-OR-02 Đổi trạng thái sự kiện; FR-OR-03 Quản lý phiên; FR-PA-02 Danh sách sự kiện; FR-PA-03 Chi tiết sự kiện | API: FR-PA-04 Đăng ký phiên; FR-PA-05 Hủy đăng ký; FR-PA-06 Đăng ký của tôi; FR-OR-06 Danh sách đăng ký; FR-OR-07 Chi tiết đăng ký; FR-OR-08 Danh sách chờ; FR-PA-07 Gửi đánh giá; FR-PA-08 Chứng nhận của tôi; FR-OR-10 Xét điều kiện chứng nhận; FR-OR-11 Cấp chứng nhận; FR-OR-15 Xem đánh giá; FR-SP-03 Xem đánh giá; FR-AD-08 Thống kê toàn hệ thống; FR-AD-09 Xuất báo cáo; FR-OR-16 Thống kê sự kiện; FR-OR-17 Xuất báo cáo. Seed đủ NFR-08; report-spec.md | Test luật nghiệp vụ và quy tắc biên; sửa lỗi; gom AI-Usage; demo end-to-end |
| Đạo (cặp BE + CI/CD) | H2, H4, H6; Docker, CI trên PR, branch protection, deploy bản đầu; API: FR-CM-01 Đăng nhập (trong H4); FR-PA-01 Đăng ký tài khoản; FR-CM-05 Giao diện theo role (`/auth/me`) | API: FR-AD-01 Danh sách người dùng; FR-AD-02 Tạo tài khoản Organiser; FR-AD-04 Quản lý loại sự kiện; FR-AD-05 Quản lý địa điểm; FR-OR-04 Quản lý Staff; FR-OR-05 Quản lý Speaker; FR-SP-01 Phiên của tôi; FR-SP-02 Người tham dự; FR-ST-01 Xem phiên; FR-ST-02 Người đăng ký của phiên; FR-ST-03 Check-in; FR-ST-04 Đánh dấu vắng; FR-ST-05 Kết quả điểm danh; FR-OR-13 Xuất XML; FR-OR-14 Nhập XML. Tự deploy khi merge `main` | Ổn định deploy, backup DB, kiểm tra trên URL thật; README chạy và deploy; gom Postman |
| Hiển (cặp FE) | H8; màn hình: FR-CM-01 Đăng nhập; FR-CM-02 Đăng xuất; FR-CM-05 Giao diện theo role; FR-PA-01 Đăng ký tài khoản | Màn hình: FR-AD-01 Danh sách người dùng; FR-AD-02 Tạo tài khoản Organiser; FR-AD-04 Quản lý loại sự kiện; FR-AD-05 Quản lý địa điểm; FR-OR-04 Quản lý Staff; FR-OR-05 Quản lý Speaker; FR-SP-01 Phiên của tôi; FR-SP-02 Người tham dự; FR-ST-01 Xem phiên; FR-ST-02 Người đăng ký của phiên; FR-ST-03 Check-in (dùng được trên điện thoại); FR-ST-04 Đánh dấu vắng; FR-ST-05 Kết quả điểm danh; FR-OR-13 Xuất XML; FR-OR-14 Nhập XML | Checklist OWASP, test bảo mật (XSS, IDOR, XXE, token); sửa lỗi |
| Khải (cặp FE) | H7; màn hình trên mock: FR-PA-02 Danh sách sự kiện; FR-PA-03 Chi tiết sự kiện | Màn hình: FR-AD-06 Tạo sự kiện, gán Organiser; FR-AD-07 Quản lý tất cả sự kiện; FR-OR-01 Xem và sửa sự kiện; FR-OR-02 Đổi trạng thái sự kiện; FR-OR-03 Quản lý phiên; FR-OR-06 Danh sách đăng ký; FR-OR-07 Chi tiết đăng ký; FR-OR-08 Danh sách chờ; FR-OR-10 Xét điều kiện chứng nhận; FR-OR-11 Cấp chứng nhận; FR-OR-15 Xem đánh giá; FR-SP-03 Xem đánh giá; FR-PA-04 Đăng ký phiên; FR-PA-05 Hủy đăng ký; FR-PA-06 Đăng ký của tôi; FR-PA-07 Gửi đánh giá; FR-PA-08 Chứng nhận của tôi; FR-AD-08 Thống kê toàn hệ thống; FR-AD-09 Xuất báo cáo; FR-OR-16 Thống kê sự kiện; FR-OR-17 Xuất báo cáo | Đối chiếu số liệu dashboard với API; hoàn thiện giao diện; sửa lỗi |

## CI/CD và deploy

Đạo chịu trách nhiệm chính. Tech stack đã chốt 06/12: ASP.NET Core Web API, SQL Server, React (JavaScript). Nền tảng deploy cho API, FE và SQL Server **chưa chốt**; thầy chỉ yêu cầu cả hai tầng chạy trên URL thật, không phải localhost.

| Bước | Khi nào chạy | Nội dung | Người làm | Xong trước |
| --- | --- | --- | --- | --- |
| Chạy local | Khi code | `docker compose` dựng API + SQL Server + FE giống môi trường thật | Đạo | M1 |
| CI trên PR | Mọi PR vào `main` | BE: build + test; FE: lint + build; PR đỏ thì không merge | Đạo | M1 |
| Branch protection | Luôn bật | Bắt buộc PR + 1 approve + CI xanh, cả hai repo | Đạo | M1 |
| CD khi merge `main` | Sau mỗi merge | Build image, chạy migration, deploy API và FE | Đạo (Tuấn review bước migration) | M1 |
| Secret và cấu hình | Khi dựng môi trường | Chuỗi kết nối DB, khóa ký token, CORS để trong secret, không commit | Đạo (Hiển review) | M1 |
| Kiểm tra sau deploy | Sau mỗi deploy | Gọi `/health` và Swagger trên URL thật; seed dữ liệu demo | Đạo | M2 |
| Ổn định khi nộp | Tuần 3 | Backup DB, kiểm tra demo end-to-end trên URL thật, README cách chạy và deploy | Đạo + cả nhóm | M3 |

## Review chéo và peer feedback

Mỗi PR cần 1 approve trước khi merge. Cách ghép người review dưới đây là đề xuất, **chưa chốt**.

| Loại PR | Người review |
| --- | --- |
| BE của Tuấn | Đạo |
| BE của Đạo | Tuấn |
| FE của Hiển | Khải |
| FE của Khải | Hiển |
| CI/CD, Docker, deploy | Tuấn |
| Đăng nhập, phân quyền, XML (cả BE và FE) | Hiển review thêm về bảo mật |

- Họp review mỗi Chủ nhật (06/12, 13/12, 20/12), biên bản trong `docs/meetings/`.
- Mỗi tuần mỗi người mở 1 issue nhãn `feedback` góp ý cho một thành viên khác, để thầy thấy peer review.

## Chưa chốt

Những điểm dưới đây cần cả nhóm quyết; ai quyết xong thì sửa bản gốc ở repo Backend qua PR.

- [ ] (H2, hạn 07/12) Format lỗi, phân trang, enum, ngày giờ chung cho mọi API
- [ ] Ai giữ nhóm use case nào trong mỗi cặp (đã chốt chia theo tầng)
- [ ] Ngày M1, M2, M3
- [ ] Cách ghép người review
- [ ] Nền tảng deploy cho API, FE và SQL Server
- [ ] (H6) Ai viết JSON mẫu: FE tự viết nháp rồi BE duyệt, hay BE viết
- [ ] Seed dữ liệu: để sau, chưa chốt thời điểm

Đã chốt ngày 06/12 (Tuấn): đăng nhập bằng JWT stateless có refresh token; email duy nhất toàn hệ thống, một email một vai trò; Organiser tạo tài khoản Staff/Speaker bằng email do Organiser tự nhập, dùng lại được cho nhiều sự kiện; liên hệ qua Organiser, không có thông tin liên hệ theo sự kiện; chứng nhận cấp cho người có tham gia sự kiện; chia việc theo tầng; bản phân công gốc nằm trong repo. Tạm thời không chia lại tải.
