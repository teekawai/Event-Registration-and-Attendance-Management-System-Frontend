import { data } from "react-router";
import { emailPattern, type AuthFormResult } from "../auth/auth";
import { signUp } from "../auth/session.server";
import RegisterMain from "../components/register/RegisterMain";
import type { Route } from "./+types/register";

export function meta() {
  return [{ title: "Đăng ký tham gia | SEvent" }];
}

// `activation` keeps the activation code field visible once the API asked for it.
type RegisterResult = AuthFormResult<"fullName" | "email" | "password" | "phone" | "activationCode"> & {
  activation?: boolean;
};

export async function action({ request }: Route.ActionArgs) {
  const form = await request.formData();
  const fullName = String(form.get("fullName") ?? "").trim();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const phone = String(form.get("phone") ?? "").trim();
  // FR-PA-01 luồng 3b, BR-08: accounts prepared by an Organiser are activated with an 8-character code.
  const activationCode = String(form.get("activationCode") ?? "").trim().toUpperCase();
  const errors = {
    fullName: fullName.length < 2 || fullName.length > 100 ? "Nhập họ tên từ 2 đến 100 ký tự." : undefined,
    email: !emailPattern.test(email) || email.length > 255 ? "Nhập email hợp lệ." : undefined,
    password: password.length < 8 || password.length > 64 || !/\p{L}/u.test(password) || !/\d/.test(password)
      ? "Mật khẩu cần 8–64 ký tự và có ít nhất một chữ cái, một chữ số." : undefined,
    phone: phone && !/^\+?\d{9,15}$/.test(phone) ? "Nhập từ 9 đến 15 chữ số, có thể bắt đầu bằng +." : undefined,
    activationCode: activationCode && !/^[A-Z0-9]{8}$/.test(activationCode) ? "Mã kích hoạt gồm 8 ký tự." : undefined,
  };
  const activation = Boolean(activationCode);
  if (Object.values(errors).some(Boolean)) return data<RegisterResult>({ errors, activation }, { status: 400 });

  try {
    const result = await signUp(request, { fullName, email, password, phone, activationCode });
    if (result instanceof Response) return result;
    return data<RegisterResult>(
      {
        errors: result.errors as RegisterResult["errors"],
        message: result.message,
        activation: activation || Boolean(result.errors?.activationCode),
      },
      { status: result.status },
    );
  } catch (error) {
    if (error instanceof Response) throw error;
    // Configuration or unexpected errors: log the reason only, never the form or tokens.
    console.error("Sign-up failed:", error instanceof Error ? error.message : error);
    return data<RegisterResult>({ message: "Chưa thể đăng ký. Vui lòng thử lại." }, { status: 503 });
  }
}

export default function Register() {
  return <RegisterMain />;
}
