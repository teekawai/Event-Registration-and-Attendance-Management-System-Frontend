import { describe, expect, it } from "vitest";
import { isLang, numberLocale } from "./lang";
import { langCookie, langOf, safeReturnTo, tFor } from "./lang.server";
import common from "./messages/common";

const req = (headers: Record<string, string> = {}, url = "http://fe.test/events") =>
  new Request(url, { headers });

describe("langOf", () => {
  it("defaults to Vietnamese without a cookie", () => {
    expect(langOf(req())).toBe("vi");
  });

  it("reads sevent_lang", () => {
    expect(langOf(req({ Cookie: "sevent_lang=en" }))).toBe("en");
    expect(langOf(req({ Cookie: "sevent_lang=vi" }))).toBe("vi");
  });

  it("ignores unknown values", () => {
    expect(langOf(req({ Cookie: "sevent_lang=fr" }))).toBe("vi");
    expect(langOf(req({ Cookie: "sevent_lang=" }))).toBe("vi");
    expect(langOf(req({ Cookie: "sevent_lang=EN" }))).toBe("vi");
    expect(langOf(req({ Cookie: "garbage" }))).toBe("vi");
  });

  it("finds the cookie among other cookies", () => {
    expect(langOf(req({ Cookie: "a=1; sevent_session=xyz; sevent_lang=en; b=2" }))).toBe("en");
    expect(langOf(req({ Cookie: "other_sevent_lang=en; x_sevent_lang=en" }))).toBe("vi");
  });
});

describe("langCookie", () => {
  it("is a year-long HttpOnly cookie for the whole site", () => {
    expect(langCookie(req(), "en")).toBe(
      "sevent_lang=en; Path=/; SameSite=Lax; HttpOnly; Max-Age=31536000",
    );
  });

  it("adds Secure only for https requests", () => {
    expect(langCookie(req(), "vi")).not.toContain("Secure");
    expect(langCookie(req({}, "https://fe.test/events"), "vi")).toContain("; Secure");
    expect(langCookie(req({ "X-Forwarded-Proto": "https" }), "vi")).toContain("; Secure");
    expect(langCookie(req({ "X-Forwarded-Proto": "http" }), "vi")).not.toContain("Secure");
  });
});

describe("tFor", () => {
  it("picks the dictionary of the request language", () => {
    expect(tFor(req(), common).logout).toBe("Đăng xuất");
    expect(tFor(req({ Cookie: "sevent_lang=en" }), common).logout).toBe("Log out");
  });
});

describe("lang helpers", () => {
  it("recognises languages and picks the number locale", () => {
    expect(isLang("vi")).toBe(true);
    expect(isLang("en")).toBe(true);
    expect(isLang("de")).toBe(false);
    expect(isLang(undefined)).toBe(false);
    expect(numberLocale("vi")).toBe("vi-VN");
    expect(numberLocale("en")).toBe("en-GB");
  });
});

describe("safeReturnTo", () => {
  it("keeps paths inside the site", () => {
    expect(safeReturnTo("/events?page=2")).toBe("/events?page=2");
    expect(safeReturnTo("/")).toBe("/");
  });

  it("falls back to the home page for anything else", () => {
    const unsafe = [
      "//evil.com",
      "https://evil.com",
      "/\\evil",
      "/\t/evil.com",
      "/a\nb",
      "x",
      "",
      null,
      3,
    ];
    for (const value of unsafe) expect(safeReturnTo(value)).toBe("/");
  });
});

describe("common dictionary", () => {
  it("has the same keys in both languages", () => {
    expect(Object.keys(common.en)).toEqual(Object.keys(common.vi));
  });
});
