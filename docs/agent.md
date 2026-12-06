# Quy ước tổ chức mã nguồn frontend

Các agent áp dụng cấu trúc dưới đây khi thêm hoặc chỉnh sửa trang trong dự án React Router.

```text
app/
├── routes.ts
├── routes/
│   ├── home.tsx
│   ├── login.tsx
│   └── register.tsx
├── components/
│   ├── sharedcomponents/
│   │   └── Button.tsx
│   └── home/
│       ├── HomeMain.tsx
│       └── HomeHero.tsx
├── assets/
└── layouts/
    ├── home_layout.tsx
    └── auth_layout.tsx
```

## Route và metadata

- Khai báo đường dẫn, route index và quan hệ cha–con trong `app/routes.ts`. Tệp này tham chiếu đến các route module `.tsx` trong `app/routes/` và các layout trong `app/layouts/`.
- Khai báo metadata riêng của trang, như tiêu đề và mô tả, trong hàm `meta` của route module. Component mặc định của route chỉ trả về component `Main` tương ứng.

Ví dụ với `app/routes/home.tsx`.

```tsx
import HomeMain from "../components/home/HomeMain";

export function meta() {
  return [
    { title: "Trang chủ" },
    { name: "description", content: "Hệ thống kiểm tra và đánh giá trực tuyến" },
  ];
}

export default function Home() {
  return <HomeMain />;
}
```

## Component và tài nguyên tĩnh

- Đặt component dùng chung trên nhiều trang trong `app/components/sharedcomponents/`, ví dụ `Button.tsx`.
- Tạo một thư mục con trong `app/components/` cho mỗi trang. Thư mục này chứa component `<TênTrang>Main.tsx` và các component dùng riêng cho trang. Ví dụ, `app/components/home/` chứa `HomeMain.tsx` và `HomeHero.tsx`. `HomeMain` kết hợp các component để tạo nội dung chính của trang chủ.
- Đặt tài nguyên tĩnh như ảnh, video và âm thanh trong `app/assets/`.

## Layout và Outlet

- Đặt bố cục của một trang hoặc một nhóm trang trong `app/layouts/`. Layout sắp xếp các phần cấp trang như `header`, `nav`, vùng nội dung và `footer`.
- Dùng `layout()` trong `app/routes.ts` để gắn các route con vào layout. Ví dụ, `auth_layout.tsx` là bố cục dùng chung cho trang đăng nhập và đăng ký.
- Đặt `<Outlet />` tại vị trí hiển thị nội dung route con. Với trang chủ, `home_layout.tsx` đặt `<Outlet />` trong thẻ `<section>`. React Router hiển thị route index `home.tsx` ở đó, và route này trả về `<HomeMain />`.

Ví dụ cấu hình `app/routes.ts`.

```ts
import { index, layout, route, type RouteConfig } from "@react-router/dev/routes";

export default [
  layout("layouts/home_layout.tsx", [index("routes/home.tsx")]),
  layout("layouts/auth_layout.tsx", [
    route("login", "routes/login.tsx"),
    route("register", "routes/register.tsx"),
  ]),
] satisfies RouteConfig;
```

Ví dụ phần khung của `app/layouts/home_layout.tsx`.

```tsx
import { Outlet } from "react-router";

export default function HomeLayout() {
  return (
    <section>
      <Outlet />
    </section>
  );
}
```
