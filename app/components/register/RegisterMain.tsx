import { useEffect, useRef } from "react";
import { Form, Link, useActionData, useNavigation } from "react-router";
import type { action } from "../../routes/register";
import AuthField from "../sharedcomponents/AuthField";
import Button from "../sharedcomponents/Button";

export default function RegisterMain() {
  const result = useActionData<typeof action>();
  const pending = useNavigation().state !== "idle";
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (result) form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [result]);

  return (
    <div className="auth-main">
      <header className="auth-heading">
        <h1>Đăng ký tham gia</h1>
        <p>Tạo tài khoản để đăng ký các phiên sự kiện.</p>
      </header>
      <Form method="post" ref={form} noValidate>
        <AuthField name="fullName" label="Họ và tên" autoComplete="name" required error={result?.errors?.fullName} />
        <AuthField name="email" label="Email" type="email" autoComplete="username"
          placeholder="ban@example.com" required error={result?.errors?.email} />
        <AuthField name="password" label="Mật khẩu" type="password" autoComplete="new-password"
          placeholder="8–64 ký tự, gồm chữ và số" required error={result?.errors?.password} />
        <AuthField name="phone" label="Số điện thoại (không bắt buộc)" type="tel"
          autoComplete="tel" error={result?.errors?.phone} />
        {result?.activation && (
          // FR-PA-01 luồng 3b: the email belongs to an account prepared by an Organiser (BR-08).
          <AuthField name="activationCode" label="Mã kích hoạt" autoComplete="one-time-code"
            placeholder="8 ký tự do nhà tổ chức cung cấp" maxLength={8} required
            style={{ textTransform: "uppercase" }} error={result.errors?.activationCode} />
        )}
        {result?.message && <p className="auth-alert" role="alert">{result.message}</p>}
        <div aria-live="polite">
          <Button type="submit" disabled={pending}>{pending ? "Đang đăng ký…" : "Đăng ký"}</Button>
        </div>
      </Form>
      <p className="auth-switch">Đã có tài khoản? <Link to="/login">Đăng nhập</Link></p>
    </div>
  );
}
