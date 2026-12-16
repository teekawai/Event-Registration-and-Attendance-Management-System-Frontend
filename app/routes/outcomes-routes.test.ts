import { beforeEach, describe, expect, it, vi } from "vitest";

const issue = vi.fn<() => Promise<{ issued: number }>>();
vi.mock("../auth/session.server", () => ({
  requireRole: vi.fn(async () => ({
    id: 1,
    email: "admin@example.com",
    fullName: "Admin",
    role: "Admin",
    roles: ["Admin"],
  })),
  currentSession: vi.fn(),
  rolesOf: vi.fn(),
}));
vi.mock("../outcomes/gateway.server", () => ({ outcomesGateway: () => ({ issue }) }));

const detail = await import("./management-event-detail");
const certificate = await import("./certificate");
const myCertificates = await import("./my-certificates");

const post = (cookie?: string) => {
  const url = new URL("http://fe.test/admin/events/5");
  const request = new Request(url, {
    method: "POST",
    body: new URLSearchParams({ intent: "issueCertificates" }),
    headers: cookie ? { Cookie: cookie } : {},
  });
  return { request, url, params: { eventId: "5" }, context: undefined } as never;
};

beforeEach(() => issue.mockReset());

describe("issueCertificates message", () => {
  it.each([
    [undefined, 3, "Đã cấp 3 chứng nhận."],
    ["sevent_lang=en", 3, "Issued 3 certificates."],
    ["sevent_lang=en", 1, "Issued 1 certificate."],
    [undefined, 0, "Không có chứng nhận mới cần cấp."],
    ["sevent_lang=en", 0, "There are no new certificates to issue."],
  ])("cookie %s, %i issued", async (cookie, issued, message) => {
    issue.mockResolvedValueOnce({ issued });
    expect(await detail.action(post(cookie))).toEqual({ ok: true, issued, message });
  });
});

describe("certificate page titles", () => {
  const args = (lang: string, loaderData?: unknown) =>
    ({ matches: [{ id: "root", loaderData: { lang } }], loaderData }) as never;

  it("follows the language and keeps the certificate number", () => {
    expect(certificate.meta(args("en"))).toEqual([{ title: "Certificate | SEvent" }]);
    expect(certificate.meta(args("vi"))).toEqual([{ title: "Chứng nhận | SEvent" }]);
    expect(certificate.meta(args("en", { certificate: { number: "CERT-2026-0001" } }))).toEqual([
      { title: "CERT-2026-0001 | SEvent" },
    ]);
    expect(myCertificates.meta(args("en"))).toEqual([{ title: "My certificates | SEvent" }]);
    expect(myCertificates.meta(args("vi"))).toEqual([{ title: "Chứng nhận của tôi | SEvent" }]);
  });
});
