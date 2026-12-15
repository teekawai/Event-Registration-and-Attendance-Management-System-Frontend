import { isSecureRequest } from "../auth/secure-cookie.server";
import { defaultLang, isLang, type Lang } from "./lang";

export const langCookieName = "sevent_lang";
const maxAgeSeconds = 365 * 24 * 3600;

// Unknown or missing values fall back to Vietnamese.
export function langOf(request: Request): Lang {
  const header = request.headers.get("Cookie") ?? "";
  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index < 0 || part.slice(0, index).trim() !== langCookieName) continue;
    const value = part.slice(index + 1).trim();
    return isLang(value) ? value : defaultLang;
  }
  return defaultLang;
}

// Set-Cookie value that remembers the chosen language for a year.
export function langCookie(request: Request, lang: Lang) {
  const secure = isSecureRequest(request) ? "; Secure" : "";
  return `${langCookieName}=${lang}; Path=/; SameSite=Lax; HttpOnly; Max-Age=${maxAgeSeconds}${secure}`;
}

export const tFor = <T>(request: Request, dict: Record<Lang, T>): T => dict[langOf(request)];

// eslint-disable-next-line no-control-regex
const controlChars = /[\u0000-\u001f\u007f]/;

// Same idea as the sign-in redirect: only paths inside the site. Control characters are refused
// because browsers drop tabs and line breaks from URLs (a tab after the slash would act as "//").
export function safeReturnTo(value: unknown) {
  return typeof value === "string" &&
    value.startsWith("/") &&
    !/^\/[/\\]/.test(value) &&
    !controlChars.test(value)
    ? value
    : "/";
}
