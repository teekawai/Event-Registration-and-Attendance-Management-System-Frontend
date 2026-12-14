// The Secure flag follows the scheme the browser used, so an HTTP-only test deployment
// (SITE_ADDRESS=:80 behind the reverse proxy) can still sign in while HTTPS keeps Secure (issue #25).
export function isSecureRequest(request: Request) {
  if (new URL(request.url).protocol === "https:") return true;
  const forwarded = request.headers.get("X-Forwarded-Proto")?.split(",")[0].trim().toLowerCase();
  return forwarded === "https";
}
