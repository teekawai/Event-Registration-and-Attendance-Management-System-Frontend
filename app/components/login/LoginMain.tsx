import { useEffect, useRef, useState } from "react";
import { Form, Link, useActionData, useNavigation, useSearchParams } from "react-router";
import auth from "../../i18n/messages/auth";
import common from "../../i18n/messages/common";
import { useT } from "../../i18n/useT";
import type { action } from "../../routes/login";
import AuthField from "../sharedcomponents/AuthField";
import Button from "../sharedcomponents/Button";

export default function LoginMain() {
  const t = useT(auth);
  const c = useT(common);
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
        <h1>{t.welcomeBack}</h1>
        <p>{t.loginIntro}</p>
      </header>
      <Form ref={form} method="post" action={"/login" + (search.size ? "?" + search : "")} noValidate>
        {search.get("expired") === "1" && <p className="auth-alert" role="status">{t.loginExpired}</p>}
        <AuthField name="email" label={t.email} type="email" autoComplete="username"
          placeholder={t.emailPlaceholder} required error={result?.errors?.email} />
        <AuthField name="password" label={t.password} type={showPassword ? "text" : "password"}
          autoComplete="current-password" placeholder={t.passwordPlaceholder} required error={result?.errors?.password}
          control={
            <button type="button" className="auth-toggle" onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? t.hidePassword : t.showPassword} aria-controls="password">
              {showPassword ? t.hide : t.show}
            </button>
          }
        />
        {result?.message && <p className="auth-alert" role="alert">{result.message}</p>}
        <div aria-live="polite">
          <Button type="submit" disabled={pending}>{pending ? t.loggingIn : c.login}</Button>
        </div>
      </Form>
      <p className="auth-switch">{t.noAccount} <Link to="/register">{t.registerHeading}</Link></p>
      <p className="auth-switch"><Link to="/events">{t.browseEvents}</Link></p>
    </div>
  );
}
