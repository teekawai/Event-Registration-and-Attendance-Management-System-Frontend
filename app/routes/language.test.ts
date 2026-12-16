import { describe, expect, it } from "vitest";
import { action, loader } from "./language";

function submit(fields: Record<string, string>, headers: Record<string, string> = {}) {
  const request = new Request("http://fe.test/language", {
    method: "POST",
    body: new URLSearchParams(fields),
    headers,
  });
  return action({ request, params: {}, context: undefined } as never) as Promise<Response>;
}

describe("language action", () => {
  it("sets the cookie and goes back to the page", async () => {
    const response = await submit({ lang: "en", returnTo: "/events?page=2" });
    expect(response.status).toBe(302);
    expect(response.headers.get("Location")).toBe("/events?page=2");
    expect(response.headers.get("Set-Cookie")).toContain("sevent_lang=en;");
  });

  it.each(["//evil.com", "https://evil.com", "/\\evil", "evil.com", ""])(
    "sends %j to the home page",
    async (returnTo) => {
      const response = await submit({ lang: "en", returnTo });
      expect(response.headers.get("Location")).toBe("/");
    },
  );

  it("keeps the current language when the value is invalid", async () => {
    const response = await submit({ lang: "klingon", returnTo: "/events" });
    expect(response.headers.get("Set-Cookie")).toContain("sevent_lang=vi;");
    const stays = await submit({ lang: "klingon" }, { Cookie: "sevent_lang=en" });
    expect(stays.headers.get("Set-Cookie")).toContain("sevent_lang=en;");
    expect(stays.headers.get("Location")).toBe("/");
  });

  it("redirects a plain GET to the home page", () => {
    expect(loader().headers.get("Location")).toBe("/");
  });
});
