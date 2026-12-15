import { describe, expect, it, vi } from "vitest";

// Validation fails before any session or API call, so the session module is never used.
vi.mock("../auth/session.server", () => ({ signIn: vi.fn(), signUp: vi.fn() }));

const login = await import("./login");
const register = await import("./register");

type Result = { data: { errors?: Record<string, string>; message?: string; activation?: boolean } };

function submit(
  run: typeof login.action | typeof register.action,
  fields: Record<string, string>,
  cookie?: string,
) {
  const request = new Request("http://fe.test/x", {
    method: "POST",
    body: new URLSearchParams(fields),
    headers: cookie ? { Cookie: cookie } : {},
  });
  return run({ request, params: {}, context: undefined } as never) as Promise<Result>;
}

describe("login action messages", () => {
  it("is Vietnamese without a language cookie", async () => {
    const result = await submit(login.action, { email: "", password: "" });
    expect(result.data.errors).toEqual({
      email: "Vui lòng nhập email.",
      password: "Vui lòng nhập mật khẩu.",
    });
  });

  it("is English with sevent_lang=en", async () => {
    const empty = await submit(login.action, { email: "", password: "" }, "sevent_lang=en");
    expect(empty.data.errors).toEqual({
      email: "Please enter your email.",
      password: "Please enter your password.",
    });
    const bad = await submit(login.action, { email: "nope", password: "x" }, "sevent_lang=en");
    expect(bad.data.errors?.email).toBe("The email format is not valid.");
  });

  it("rejects an over-long password in the request language", async () => {
    const result = await submit(
      login.action,
      { email: "a@example.com", password: "x".repeat(65) },
      "sevent_lang=en",
    );
    expect(result.data.message).toBe("Incorrect email or password");
  });
});

describe("register action messages", () => {
  const invalid = {
    fullName: "A",
    email: "x",
    password: "short",
    phone: "12",
    activationCode: "ab",
  };

  it("is English with sevent_lang=en and keeps the activation field", async () => {
    const result = await submit(register.action, invalid, "sevent_lang=en");
    expect(result.data.errors).toEqual({
      fullName: "Enter a full name of 2 to 100 characters.",
      email: "Enter a valid email.",
      password: "The password needs 8–64 characters with at least one letter and one digit.",
      phone: "Enter 9 to 15 digits, optionally starting with +.",
      activationCode: "The activation code has 8 characters.",
    });
    expect(result.data.activation).toBe(true);
  });

  it("is Vietnamese by default", async () => {
    const result = await submit(register.action, invalid);
    expect(result.data.errors?.activationCode).toBe("Mã kích hoạt gồm 8 ký tự.");
    expect(result.data.errors?.fullName).toBe("Nhập họ tên từ 2 đến 100 ký tự.");
  });
});

describe("page titles", () => {
  const matches = (lang: string) => [{ id: "root", loaderData: { lang } }];

  it("follow the root loader language", () => {
    expect(login.meta({ matches: matches("en") } as never)).toEqual([{ title: "Log in | SEvent" }]);
    expect(register.meta({ matches: matches("en") } as never)).toEqual([
      { title: "Sign up | SEvent" },
    ]);
    expect(login.meta({ matches: matches("vi") } as never)).toEqual([
      { title: "Đăng nhập | SEvent" },
    ]);
  });
});
