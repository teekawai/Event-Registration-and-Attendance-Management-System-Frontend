import { data } from "react-router";
import { emailPattern, type AuthFormResult } from "../auth/auth";
import { signUp } from "../auth/session.server";
import RegisterMain from "../components/register/RegisterMain";
import { tFor } from "../i18n/lang.server";
import auth from "../i18n/messages/auth";
import { metaT } from "../i18n/meta";
import type { Route } from "./+types/register";

export function meta({ matches }: Route.MetaArgs) {
  return [{ title: metaT(matches, auth).registerTitle }];
}

// `activation` keeps the activation code field visible once the API asked for it.
type RegisterResult = AuthFormResult<"fullName" | "email" | "password" | "phone" | "activationCode"> & {
  activation?: boolean;
};

export async function action({ request }: Route.ActionArgs) {
  const t = tFor(request, auth);
  const form = await request.formData();
  const fullName = String(form.get("fullName") ?? "").trim();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const phone = String(form.get("phone") ?? "").trim();
  // FR-PA-01 luồng 3b, BR-08: accounts prepared by an Organiser are activated with an 8-character code.
  const activationCode = String(form.get("activationCode") ?? "").trim().toUpperCase();
  const errors = {
    fullName: fullName.length < 2 || fullName.length > 100 ? t.fullNameRule : undefined,
    email: !emailPattern.test(email) || email.length > 255 ? t.emailValid : undefined,
    password: password.length < 8 || password.length > 64 || !/\p{L}/u.test(password) || !/\d/.test(password)
      ? t.passwordRule : undefined,
    phone: phone && !/^\+?\d{9,15}$/.test(phone) ? t.phoneRule : undefined,
    activationCode: activationCode && !/^[A-Z0-9]{8}$/.test(activationCode) ? t.activationRule : undefined,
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
    return data<RegisterResult>({ message: t.registerFailed }, { status: 503 });
  }
}

export default function Register() {
  return <RegisterMain />;
}
