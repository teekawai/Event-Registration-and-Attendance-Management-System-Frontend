import { redirect } from "react-router";
import { isLang } from "../i18n/lang";
import { langCookie, langOf, safeReturnTo } from "../i18n/lang.server";
import type { Route } from "./+types/language";

export async function action({ request }: Route.ActionArgs) {
  const form = await request.formData();
  const requested = form.get("lang");
  const lang = isLang(requested) ? requested : langOf(request);
  return redirect(safeReturnTo(form.get("returnTo")), {
    headers: { "Set-Cookie": langCookie(request, lang), "Cache-Control": "no-store" },
  });
}

// Opening the URL directly (GET) just goes home.
export function loader() {
  return redirect("/");
}
