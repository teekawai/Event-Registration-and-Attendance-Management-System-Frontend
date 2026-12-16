import { useEffect, useRef } from "react";
import { Form, Link, useActionData, useNavigation } from "react-router";
import auth from "../../i18n/messages/auth";
import common from "../../i18n/messages/common";
import { useT } from "../../i18n/useT";
import type { action } from "../../routes/register";
import AuthField from "../sharedcomponents/AuthField";
import Button from "../sharedcomponents/Button";

export default function RegisterMain() {
  const t = useT(auth);
  const c = useT(common);
  const result = useActionData<typeof action>();
  const pending = useNavigation().state !== "idle";
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (result) form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [result]);

  return (
    <div className="auth-main">
      <header className="auth-heading">
        <h1>{t.registerHeading}</h1>
        <p>{t.registerIntro}</p>
      </header>
      <Form method="post" ref={form} noValidate>
        <AuthField name="fullName" label={t.fullName} autoComplete="name" required error={result?.errors?.fullName} />
        <AuthField name="email" label={t.email} type="email" autoComplete="username"
          placeholder={t.emailPlaceholder} required error={result?.errors?.email} />
        <AuthField name="password" label={t.password} type="password" autoComplete="new-password"
          placeholder={t.newPasswordPlaceholder} required error={result?.errors?.password} />
        <AuthField name="phone" label={t.phoneOptional} type="tel"
          autoComplete="tel" error={result?.errors?.phone} />
        {result?.activation && (
          // FR-PA-01 luồng 3b: the email belongs to an account prepared by an Organiser (BR-08).
          <AuthField name="activationCode" label={t.activationCode} autoComplete="one-time-code"
            placeholder={t.activationPlaceholder} maxLength={8} required
            style={{ textTransform: "uppercase" }} error={result.errors?.activationCode} />
        )}
        {result?.message && <p className="auth-alert" role="alert">{result.message}</p>}
        <div aria-live="polite">
          <Button type="submit" disabled={pending}>{pending ? t.registering : t.register}</Button>
        </div>
      </Form>
      <p className="auth-switch">{t.haveAccount} <Link to="/login">{c.login}</Link></p>
    </div>
  );
}
