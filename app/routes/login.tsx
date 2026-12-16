import { data } from "react-router";
import { emailPattern, type AuthFormResult } from "../auth/auth";
import { signIn } from "../auth/session.server";
import LoginMain from "../components/login/LoginMain";
import { tFor } from "../i18n/lang.server";
import auth from "../i18n/messages/auth";
import { metaT } from "../i18n/meta";
import type { Route } from "./+types/login";

export function meta({ matches }: Route.MetaArgs) {
  return [{ title: metaT(matches, auth).loginTitle }];
}

type LoginResult = AuthFormResult<"email" | "password">;

export async function action({ request }: Route.ActionArgs) {
  const t = tFor(request, auth);
  const form = await request.formData();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const errors = {
    email: !email ? t.emailRequired : !emailPattern.test(email) || email.length > 255
      ? t.emailFormat : undefined,
    password: !password ? t.passwordRequired : undefined,
  };
  if (errors.email || errors.password) return data<LoginResult>({ errors }, { status: 400 });

  if (password.length > 64) return data<LoginResult>({ message: t.badCredentials }, { status: 401 });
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
    return data<LoginResult>({ message: t.loginFailed }, { status: 503 });
  }
}

export default function Login() {
  return <LoginMain />;
}
