# SEvent – Frontend

Giao diện web của SEvent, hệ thống quản lý đăng ký và điểm danh sự kiện (đề SSI06, Nhóm 4). Phạm vi, vai trò và quy tắc nghiệp vụ ở [`docs/00-overview.md`](docs/00-overview.md) và [`docs/01-business-rules.md`](docs/01-business-rules.md).

Mục lục: [1. Bản demo](#1-bản-demo) · [2. Tài khoản demo](#2-tài-khoản-demo) · [3. Đăng nhập](#3-đăng-nhập-đăng-xuất-và-ngôn-ngữ) · [4. Hướng dẫn theo vai trò](#4-hướng-dẫn-theo-vai-trò) · [5. Kịch bản demo](#5-kịch-bản-demo-end-to-end) · [6. Chạy trên máy](#6-chạy-trên-máy)

## 1. Bản demo

| Thành phần | Địa chỉ |
|---|---|
| Web (FE) | https://seismic-foothill-propeller.ngrok-free.dev |
| API (BE) | https://sevent-api-a0ahdbemecepfahm.eastasia-01.azurewebsites.net/api |

- Lần đầu mở web, ngrok hiện trang cảnh báo "You are about to visit…". Bấm **Visit Site** để vào.
- Web chạy trên máy lab qua ngrok nên chỉ truy cập được khi máy lab đang bật.
- Giờ hiển thị và bộ lọc ngày theo giờ Việt Nam (A5).

## 2. Tài khoản demo

Các tài khoản dưới đây có trong dữ liệu seed của Backend và đã đăng nhập thử trên bản demo ngày 17/12/2026. Tất cả dùng chung mật khẩu **`Sevent2026demo`**.

| Vai trò | Email | Mật khẩu | Trang sau khi đăng nhập |
|---|---|---|---|
| Admin | `bao.luongquoc@example.com` | `Sevent2026demo` | `/admin/events` |
| Organiser | `linh.doankhanh@example.com` | `Sevent2026demo` | `/organiser/events` |
| Staff (kèm Participant) | `kiet.lamtuan@example.com` | `Sevent2026demo` | `/events` |
| Speaker (kèm Participant) | `han.phanngoc@example.org` | `Sevent2026demo` | `/events` |
| Participant | `khoa.tranminh@example.com` | `Sevent2026demo` | `/events` |

Đây là dữ liệu demo dùng chung. Đừng xóa hoặc hủy những sự kiện mà người khác đang dùng để demo.

Có hai loại tài khoản ([`00-overview.md` mục 3](docs/00-overview.md#3-vai-trò-người-dùng), A1):

- **Admin, Organiser:** chỉ có đúng một vai trò, vào thẳng khu quản trị.
- **Tài khoản cá nhân:** luôn có Participant, có thể có thêm Staff và/hoặc Speaker. Đăng nhập xong vào trang **Sự kiện**. Menu có thêm **Phiên điểm danh** (Staff) hoặc **Phiên của tôi** (Speaker) để chuyển khu vực.

Người dùng mới tự tạo tài khoản Participant ở **Đăng ký tham gia** (`/register`). Nếu Organiser đã gán bạn làm Staff/Speaker bằng email, tài khoản đó ở trạng thái chưa kích hoạt. Muốn dùng, hãy đăng ký đúng email đó, nhập **mã kích hoạt** Organiser gửi cho bạn và tự đặt mật khẩu (A4, BR-08).

## 3. Đăng nhập, đăng xuất và ngôn ngữ

1. Mở `/login`, nhập email và mật khẩu, bấm **Đăng nhập**.
2. Nếu bạn mở một trang cần đăng nhập, sau khi đăng nhập web quay lại đúng trang đó.
3. Mở trang không thuộc vai trò của mình thì web chuyển sang `/403`.
4. Phiên đăng nhập tự gia hạn khi bạn đang dùng (BR-03). Hết hạn thì web chuyển về trang đăng nhập và báo phiên đã hết hạn.
5. Đăng xuất:
   - Khu công khai: nút **Đăng xuất** trên thanh đầu trang.
   - Khu quản trị, điểm danh: biểu tượng **Cài đặt** ở góc dưới thanh bên, rồi chọn **Đăng xuất**.
6. Đổi ngôn ngữ bằng nút **VI | EN** (trong **Cài đặt** ở khu quản trị). Web nhớ lựa chọn cho lần sau. Dữ liệu người dùng nhập (tên sự kiện, phiên, địa điểm…) và lỗi chi tiết từng ô từ Backend vẫn giữ nguyên tiếng Việt.

Đăng nhập sai nhiều lần liên tiếp sẽ bị Backend tạm chặn. Web báo lỗi 429, đợi một lúc rồi thử lại.

## 4. Hướng dẫn theo vai trò

Quyền chi tiết ở [ma trận phân quyền](docs/00-overview.md#7-ma-trận-phân-quyền-đề-xuất). Mỗi vai trò chỉ xem và thao tác trên dữ liệu được phân công (BR-04).

### Khách và Participant

| Menu | Việc làm được |
|---|---|
| **Sự kiện** (`/events`) | Tìm theo tên, lọc theo loại và khoảng ngày, sắp xếp. Khách chưa đăng nhập cũng xem được. |
| Chi tiết sự kiện | Xem các phiên và số chỗ còn lại. Bấm **Đăng ký** ở từng phiên. Kết quả là **Đã xác nhận** kèm **mã đăng ký 8 ký tự**, hoặc vào **danh sách chờ** khi hết chỗ (BR-22). |
| **Đăng ký của tôi** (`/me/registrations`) | Xem trạng thái từng lượt. **Hủy lượt** trước giờ bắt đầu phiên (BR-25); khi đó người chờ đầu tiên tự được xác nhận (BR-23). **Đánh giá** phiên đã có mặt, mỗi lượt gửi một lần. |
| **Chứng nhận của tôi** (`/me/certificates`) | Xem chứng nhận đã được cấp, bấm **In / Lưu PDF**. |

Chỉ đăng ký được khi sự kiện đang **Đã công bố**, còn trước hạn đăng ký và trước giờ bắt đầu phiên (BR-22). Hãy đưa mã đăng ký cho Staff khi check-in.

### Staff

Menu **Phiên điểm danh** (`/staff/sessions`) liệt kê các phiên thuộc sự kiện bạn được gán, kèm số Có mặt / Vắng / Chưa điểm danh. Mở một phiên để:

- **Check-in:** nhập mã đăng ký hoặc email của người tham dự, bấm **Check-in**.
  - Chỉ check-in được **từ 30 phút trước giờ bắt đầu đến khi phiên kết thúc** (BR-28, FR-ST-03). Ngoài khung giờ này nút bị khóa; dưới ô nhập có ghi khung giờ.
  - Check-in lại một người đã có mặt thì web báo giờ check-in cũ, không ghi trùng.
  - Chỉ check-in được lượt **Đã xác nhận**. Staff không tự check-in cho lượt đăng ký của chính mình (BR-28).
- **Danh sách người đăng ký:** tìm theo tên/email, lọc theo trạng thái, sắp xếp theo họ tên, giờ đăng ký, giờ check-in.
- **Chốt điểm danh:** mở sau khi phiên kết thúc. Mọi lượt còn **Chưa điểm danh** chuyển sang **Vắng** (BR-29).
- **Sửa trạng thái vắng:** chuyển Vắng thành Có mặt, bắt buộc ghi lý do (BR-30). Không làm được khi sự kiện đã **Đã hoàn tất**.

Màn check-in dùng được trên điện thoại (NFR-09).

### Speaker

Menu **Phiên của tôi** (`/speaker/sessions`) liệt kê các phiên bạn trình bày. Mở một phiên để xem người tham dự và kết quả điểm danh; tab **Đánh giá** hiện đánh giá của phiên (FR-SP-01 đến 03).

### Organiser

Menu **Sự kiện của tôi** (`/organiser/events`) chỉ gồm các sự kiện bạn phụ trách. Organiser không tạo sự kiện, Admin tạo rồi gán cho bạn. Trong chi tiết một sự kiện:

| Phần | Việc làm được |
|---|---|
| Nút trạng thái | **Công bố** (cần ít nhất một phiên), **Đóng đăng ký**, **Hoàn tất** (sau giờ kết thúc sự kiện; các lượt còn Chưa điểm danh tự chuyển Vắng, BR-29), **Hủy sự kiện** (bắt buộc ghi lý do). Luồng trạng thái ở [`01-business-rules.md` mục 2](docs/01-business-rules.md). |
| **Thông tin** | Sửa tên, mô tả, lịch khi sự kiện còn Bản nháp hoặc Đã công bố (BR-11). |
| **Phiên** | **+ Thêm phiên** (tiêu đề, địa điểm, giờ, sức chứa), sửa, xóa, **+ Gán Speaker**. Phiên phải nằm trong khoảng thời gian của sự kiện (BR-18). |
| **Staff** | **+ Thêm Staff** theo email. Nếu email chưa có tài khoản, web hiện **mã kích hoạt** một lần để bạn gửi cho người đó (A4). |
| **Đăng ký** | Danh sách đăng ký, chi tiết và lịch sử từng lượt, danh sách chờ. |
| **Đánh giá** | Xem đánh giá theo phiên và số sao. |
| **Chứng nhận** | Sau khi sự kiện hoàn tất: xem ai đủ điều kiện, **Cấp cho tất cả người đủ điều kiện**. |
| **Thống kê** | Dashboard của sự kiện, xuất báo cáo CSV/XML. |
| **XML** | Xuất danh sách đăng ký ra XML; nhập file XML (file lỗi bị từ chối toàn bộ, DB không đổi). |
| **Lịch sử trạng thái** | Mỗi lần đổi trạng thái sự kiện. |

### Admin

| Menu | Việc làm được |
|---|---|
| **Sự kiện** (`/admin/events`) | Xem tất cả sự kiện. **+ Tạo sự kiện**: nhập tên, loại, Organiser phụ trách, giờ bắt đầu/kết thúc, hạn đăng ký. Sự kiện mới ở trạng thái Bản nháp. Chi tiết sự kiện có đủ các phần như Organiser, thêm nút **Xóa bản nháp**. |
| **Người dùng** | Danh sách tài khoản, tạo tài khoản Organiser. |
| **Loại sự kiện**, **Địa điểm** | Thêm, sửa, xóa. |
| **Thống kê** | Dashboard toàn hệ thống, xuất báo cáo. |

Admin không check-in; đó là việc của Staff tại chỗ.

## 5. Kịch bản demo end-to-end

Theo [`00-overview.md` mục 8](docs/00-overview.md#8-luồng-nghiệp-vụ-chính-end-to-end):

1. **Admin** tạo sự kiện, gán Organiser.
2. **Organiser** thêm phiên, gán Staff/Speaker, bấm **Công bố**.
3. **Participant** đăng ký phiên, nhận mã đăng ký. Organiser mở **Thống kê** thấy lượt đăng ký tăng 1.
4. **Staff** check-in bằng mã hoặc email trong khung giờ, sau giờ kết thúc thì **Chốt điểm danh**.
5. **Participant** gửi đánh giá phiên đã có mặt.
6. **Organiser** bấm **Hoàn tất** sau giờ kết thúc sự kiện, xét điều kiện và cấp chứng nhận.
7. **Participant** xem và in chứng nhận.

Thử thêm: Organiser nhập một file XML lỗi (bị từ chối, số liệu không đổi) rồi một file hợp lệ (dashboard tăng tương ứng).

## 6. Chạy trên máy

Cần Node.js; Dockerfile dùng Node 24.

```bash
npm install
cp .env.example .env   # chỉnh SEVENT_DATA_MODE và SEVENT_API_URL
npm run dev            # http://localhost:5173
```

Biến môi trường (chi tiết trong [`.env.example`](.env.example) và [`docs/huong-dan-tich-hop-backend.md`](docs/huong-dan-tich-hop-backend.md) mục 2):

| Biến | Ý nghĩa |
|---|---|
| `SEVENT_DATA_MODE` | `api` gọi Backend thật; `mock` dùng dữ liệu mẫu trong bộ nhớ. Bỏ trống thì dùng `api` khi có `SEVENT_API_URL`. |
| `SEVENT_API_URL` | Địa chỉ API, gồm tiền tố `/api`, ví dụ `http://localhost:8080/api`. |
| `SEVENT_ENABLE_MOCK_AUTH` | `true` để đăng nhập bằng tài khoản mẫu khi chạy bản build ở chế độ mock. |

**Tài khoản mẫu ở chế độ mock** (khai báo trong [`app/auth/mock-auth.server.ts`](app/auth/mock-auth.server.ts), chỉ dùng khi chạy trên máy):

| Vai trò | Email | Mật khẩu |
|---|---|---|
| Admin | `admin@sevent.local` | `admin` |
| Organiser | `organiser1@sevent.local` … `organiser3@sevent.local` | `organiser123` |
| Participant | `participant1@sevent.local`, `participant2@sevent.local` | `participant123` |

Ở chế độ mock, tài khoản Staff/Speaker được tạo khi Organiser gán trong tab **Staff** hoặc **Phiên**, kèm mật khẩu nhập tại đó.

Bản production:

```bash
npm run build
npm run start          # cổng 3000

# hoặc Docker
docker build -t sevent-fe .
docker run -p 3000:3000 -e SEVENT_API_URL=https://<api>/api sevent-fe
```

Bản production bắt buộc có `SEVENT_API_URL`, trừ khi đặt rõ `SEVENT_DATA_MODE=mock`.

Kiểm tra trước khi mở PR: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`. Quy ước branch, commit, PR ở [`docs/CONTRIBUTING.md`](docs/CONTRIBUTING.md).
