import { data } from "react-router";
import { emailPattern, type AuthFormResult } from "../auth/auth";
import { signIn } from "../auth/session.server";
import LoginMain from "../components/login/LoginMain";
import type { Route } from "./+types/login";

export function meta() {
  return [{ title: "Đăng nhập | SEvent" }];
}

type LoginResult = AuthFormResult<"email" | "password">;

export async function action({ request }: Route.ActionArgs) {
  const form = await request.formData();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const errors = {
    email: !email ? "Vui lòng nhập email." : !emailPattern.test(email) || email.length > 255
      ? "Email chưa đúng định dạng." : undefined,
    password: !password ? "Vui lòng nhập mật khẩu." : undefined,
  };
  if (errors.email || errors.password) return data<LoginResult>({ errors }, { status: 400 });

  if (password.length > 64) return data<LoginResult>({ message: "Email hoặc mật khẩu không đúng" }, { status: 401 });
  try {
    const result = await signIn(request, email, password);
    if (result instanceof Response) return result;
    return data<LoginResult>(
      { errors: result.errors as LoginResult["errors"], message: result.message },
      { status: result.status },
    );
  } catch (error) {
    if (error instanceof Response) throw error;
    // Configuration or unexpected errors: log the reason only, never the form or tokens.
    console.error("Sign-in failed:", error instanceof Error ? error.message : error);
    return data<LoginResult>({ message: "Chưa thể đăng nhập. Vui lòng thử lại." }, { status: 503 });
  }
}

export default function Login() {
  return <LoginMain />;
}
