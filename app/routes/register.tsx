import { data } from "react-router";
import { emailPattern, type AuthFormResult } from "../auth/auth";
import { registerParticipant, startSession } from "../auth/mock-auth.server";
import RegisterMain from "../components/register/RegisterMain";
import type { Route } from "./+types/register";

export function meta() {
  return [{ title: "Đăng ký tham gia | SEvent" }];
}

type RegisterResult = AuthFormResult<"fullName" | "email" | "password" | "phone">;

export async function action({ request }: Route.ActionArgs) {
  const form = await request.formData();
  const fullName = String(form.get("fullName") ?? "").trim();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const phone = String(form.get("phone") ?? "").trim();
  const errors = {
    fullName: fullName.length < 2 || fullName.length > 100 ? "Nhập họ tên từ 2 đến 100 ký tự." : undefined,
    email: !emailPattern.test(email) || email.length > 255 ? "Nhập email hợp lệ." : undefined,
    password: password.length < 8 || password.length > 64 || !/\p{L}/u.test(password) || !/\d/.test(password)
      ? "Mật khẩu cần 8–64 ký tự và có ít nhất một chữ cái, một chữ số." : undefined,
    phone: phone && !/^\+?\d{9,15}$/.test(phone) ? "Nhập từ 9 đến 15 chữ số, có thể bắt đầu bằng +." : undefined,
  };
  if (Object.values(errors).some(Boolean)) return data<RegisterResult>({ errors }, { status: 400 });

  try {
    const user = registerParticipant(email, password, fullName, phone);
    if (!user) return data<RegisterResult>({ errors: { email: "Email đã được sử dụng." } }, { status: 409 });
    return await startSession(request, user);
  } catch {
    return data<RegisterResult>({ message: "Chưa thể đăng ký. Vui lòng thử lại." }, { status: 503 });
  }
}

export default function Register() {
  return <RegisterMain />;
}
