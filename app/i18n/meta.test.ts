import { describe, expect, it } from "vitest";
import auth from "./messages/auth";
import { metaLang, metaT } from "./meta";

const root = (lang: unknown) => ({ id: "root", loaderData: { lang } });

describe("metaLang", () => {
  it("reads the language from the root loader data", () => {
    expect(metaLang([root("en")])).toBe("en");
    expect(metaLang([{ id: "other", loaderData: {} }, root("vi")])).toBe("vi");
  });

  it("falls back to Vietnamese", () => {
    expect(metaLang([])).toBe("vi");
    expect(metaLang([undefined])).toBe("vi");
    expect(metaLang([{ id: "root" }])).toBe("vi");
    expect(metaLang([root("fr")])).toBe("vi");
    expect(metaLang([{ id: "other", loaderData: { lang: "en" } }])).toBe("vi");
  });

  it("picks the page title text", () => {
    expect(metaT([root("en")], auth).loginTitle).toBe("Log in | SEvent");
    expect(metaT([], auth).loginTitle).toBe("Đăng nhập | SEvent");
  });
});
