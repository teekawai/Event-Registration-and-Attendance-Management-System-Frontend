// Data source selection (docs/huong-dan-tich-hop-backend.md, mục 2).
// `npm run dev` loads SEVENT_* from `.env` (vite.config.ts); `npm run start` and Docker read the process environment.
export type DataMode = "api" | "mock";

type Env = Record<string, string | undefined>;

export class ConfigError extends Error {}

export function dataMode(env: Env = process.env): DataMode {
  const mode = env.SEVENT_DATA_MODE?.trim().toLowerCase();
  if (mode === "api" || mode === "mock") return mode;
  if (mode)
    throw new ConfigError(`SEVENT_DATA_MODE chỉ nhận "api" hoặc "mock", đang là "${mode}".`);
  // The backend compose file only sets SEVENT_API_URL, so its presence selects the API.
  if (env.SEVENT_API_URL?.trim()) return "api";
  // Production must not fall back to mock auth by accident (issue #25); mock stays an explicit choice.
  if (env.NODE_ENV === "production")
    throw new ConfigError(
      "Bản production cần SEVENT_API_URL (hoặc đặt rõ SEVENT_DATA_MODE=mock, kèm SEVENT_ENABLE_MOCK_AUTH=true để đăng nhập bằng tài khoản mẫu).",
    );
  return "mock";
}

// Base URL of the API including its `/api` prefix (api-contract.md: `{API_URL}/api`), without a trailing slash.
export function apiUrl(env: Env = process.env) {
  const raw = env.SEVENT_API_URL?.trim();
  if (!raw)
    throw new ConfigError(
      "Thiếu SEVENT_API_URL khi chạy với SEVENT_DATA_MODE=api, ví dụ http://localhost:8080/api.",
    );
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new ConfigError(`SEVENT_API_URL không phải URL hợp lệ: "${raw}".`);
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new ConfigError("SEVENT_API_URL phải dùng http hoặc https.");
  }
  if (url.search || url.hash)
    throw new ConfigError("SEVENT_API_URL không được chứa query hoặc fragment.");
  return url.href.replace(/\/+$/, "");
}
