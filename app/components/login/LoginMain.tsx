import { useEffect, useRef, useState } from "react";
import { Form, Link, useActionData, useNavigation, useSearchParams } from "react-router";
import type { action } from "../../routes/login";
import AuthField from "../sharedcomponents/AuthField";
import Button from "../sharedcomponents/Button";

export default function LoginMain() {
  const result = useActionData<typeof action>();
  const pending = useNavigation().state !== "idle";
  const [search] = useSearchParams();
  const [showPassword, setShowPassword] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (result) form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [result]);

  return (
    <div className="auth-main">
      <header className="auth-heading">
        <h1>Chào mừng trở lại</h1>
        <p>Đăng nhập để tiếp tục sử dụng SEvent.</p>
      </header>
      <Form ref={form} method="post" action={"/login" + (search.size ? "?" + search : "")} noValidate>
        {search.get("expired") === "1" && <p className="auth-alert" role="status">Phiên đăng nhập đã hết hạn.</p>}
        <AuthField name="email" label="Email" type="email" autoComplete="username"
          placeholder="ban@example.com" required error={result?.errors?.email} />
        <AuthField name="password" label="Mật khẩu" type={showPassword ? "text" : "password"}
          autoComplete="current-password" placeholder="Nhập mật khẩu" required error={result?.errors?.password}
          control={
            <button type="button" className="auth-toggle" onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"} aria-controls="password">
              {showPassword ? "Ẩn" : "Hiện"}
            </button>
          }
        />
        {result?.message && <p className="auth-alert" role="alert">{result.message}</p>}
        <div aria-live="polite">
          <Button type="submit" disabled={pending}>{pending ? "Đang đăng nhập…" : "Đăng nhập"}</Button>
        </div>
      </Form>
      <p className="auth-switch">Chưa có tài khoản? <Link to="/register">Đăng ký tham gia</Link></p>
    </div>
  );
}
