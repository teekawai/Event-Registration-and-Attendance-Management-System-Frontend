import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { newRequestState, runWithRequestState, type Tokens } from "../api/tokens.server";

import { apiOutcomes } from "./api.server";

const later = (minutes: number) => new Date(Date.now() + minutes * 60_000).toISOString();
const tokens: Tokens = {
  accessToken: "access",
  accessTokenExpiresAt: later(15),
  refreshToken: "refresh",
  refreshTokenExpiresAt: later(60),
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": status < 400 ? "application/json" : "application/problem+json" },
  });
const problem = (status: number, code: string, title: string, errors: unknown = null) =>
  json({ status, code, title, errors }, status);

const fetchMock = vi.fn<typeof fetch>();
const signedIn = <T>(work: () => Promise<T>) =>
  runWithRequestState(newRequestState(tokens, false, "/me/certificates"), work);
const call = (index = 0) => {
  const [url, init] = fetchMock.mock.calls[index];
  return { url: String(url), init: init ?? {}, body: JSON.parse(String(init?.body ?? "null")) };
};

beforeEach(() => {
  process.env.SEVENT_API_URL = "http://api.test/api";
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

describe("apiOutcomes", () => {
  it("maps eligibility and only reads the API flag (BR-34)", async () => {
    fetchMock.mockResolvedValueOnce(
      json({
        eventId: 5,
        eventStatus: "Completed",
        eligibleCount: 120,
        issuedCount: 3,
        items: [
          {
            participantId: 12,
            fullName: "Nguyễn Văn An",
            email: "an@example.com",
            attendedSessions: 2,
            eligible: true,
            certificateId: null,
            issuedAt: null,
          },
        ],
        page: 1,
        pageSize: 10,
        totalCount: 1,
        totalPages: 1,
      }),
    );
    const result = await signedIn(() =>
      apiOutcomes().eligibility(5, new URLSearchParams("tab=certificates&eligible=true&q=an")),
    );
    expect(call().url).toBe(
      "http://api.test/api/events/5/certificates/eligibility?eligible=true&q=an",
    );
    expect(result).toMatchObject({ completed: true, eligibleCount: 120, issuedCount: 3 });
    expect(result.rows.items[0]).toMatchObject({
      attended: 2,
      totalSessions: null,
      eligible: true,
    });
  });

  it("keeps Speaker feedback anonymous and whole-session averages", async () => {
    fetchMock.mockResolvedValueOnce(
      json({
        sessionId: 11,
        averageRating: 4.33,
        feedbackCount: 3,
        items: [
          {
            id: 9,
            rating: 4,
            comment: null,
            participantName: null,
            createdAt: "2026-12-20T05:00:00Z",
          },
        ],
        page: 1,
        pageSize: 10,
        totalCount: 1,
        totalPages: 1,
      }),
    );
    const result = await signedIn(() =>
      apiOutcomes().feedback(11, new URLSearchParams("tab=feedback&rating=4")),
    );
    expect(call().url).toBe("http://api.test/api/sessions/11/feedbacks?rating=4");
    expect(result.averageRating).toBe(4.33);
    expect(result.totalFeedback).toBe(3);
    expect(result.page.items[0]).toEqual({
      id: 9,
      rating: 4,
      comment: "",
      participantName: null,
      createdAt: "2026-12-20T05:00:00Z",
    });
  });

  it("forwards only valid feedback filters, sorts and paging (FR-OR-15)", async () => {
    fetchMock.mockImplementation(async () => json({ items: [], page: 1, pageSize: 10 }));
    const feedback = (search: string) =>
      signedIn(() => apiOutcomes().feedback(11, new URLSearchParams(search)));
    await feedback("rating=9&sort=comment&page=0&pageSize=abc");
    await feedback("rating=2.5&sort=-participantName&page=-1&pageSize=0");
    await feedback("rating=5&sort=-createdAt&page=2&pageSize=500");
    await feedback("rating=1&sort=rating");
    expect(call(0).url).toBe("http://api.test/api/sessions/11/feedbacks");
    expect(call(1).url).toBe("http://api.test/api/sessions/11/feedbacks");
    expect(call(2).url).toBe(
      "http://api.test/api/sessions/11/feedbacks?rating=5&sort=-createdAt&page=2&pageSize=100",
    );
    expect(call(3).url).toBe("http://api.test/api/sessions/11/feedbacks?rating=1&sort=rating");
  });

  it("forwards only valid eligibility filters, sorts and paging (FR-OR-10)", async () => {
    fetchMock.mockImplementation(async () => json({ items: [], page: 1, pageSize: 10 }));
    const eligibility = (search: string) =>
      signedIn(() => apiOutcomes().eligibility(5, new URLSearchParams(search)));
    const base = "http://api.test/api/events/5/certificates/eligibility";
    await eligibility("eligible=yes&q=%20%20&sort=email&pageSize=1000x");
    await eligibility("eligible=false&q=%20an%20&sort=-fullName&page=3&pageSize=250");
    await eligibility("q=" + "a".repeat(300));
    expect(call(0).url).toBe(base);
    expect(call(1).url).toBe(`${base}?eligible=false&q=an&sort=-fullName&page=3&pageSize=100`);
    expect(call(2).url).toBe(`${base}?q=${"a".repeat(200)}`);
  });

  it("sends feedback and keeps the conflict code", async () => {
    fetchMock.mockResolvedValueOnce(problem(409, "CONFLICT", "Bạn đã đánh giá phiên này."));
    await expect(
      signedIn(() => apiOutcomes().sendFeedback(31, 5, "  Hay  ")),
    ).rejects.toMatchObject({ status: 409, code: "CONFLICT" });
    expect(call().url).toBe("http://api.test/api/registrations/31/feedback");
    expect(call().body).toEqual({ rating: 5, comment: "Hay" });
  });

  it("sends an empty or blank comment as null and a valid rating as is", async () => {
    fetchMock.mockImplementation(async () => json({}, 201));
    await signedIn(() => apiOutcomes().sendFeedback(31, 4, ""));
    await signedIn(() => apiOutcomes().sendFeedback(31, 4, " \t "));
    expect(call(0).body).toEqual({ rating: 4, comment: null });
    expect(call(1).body).toEqual({ rating: 4, comment: null });
    expect(call(0).init.method).toBe("POST");
  });

  it("issues certificates with #47", async () => {
    fetchMock.mockResolvedValueOnce(json({ issued: 12 }));
    await expect(signedIn(() => apiOutcomes().issue(5))).resolves.toEqual({ issued: 12 });
    expect(call().url).toBe("http://api.test/api/events/5/certificates/issue");
    expect(call().init.method).toBe("POST");
  });

  it("keeps INVALID_STATE when issuing before the event is Completed", async () => {
    fetchMock.mockResolvedValueOnce(problem(422, "INVALID_STATE", "Sự kiện chưa kết thúc."));
    await expect(signedIn(() => apiOutcomes().issue(5))).rejects.toMatchObject({
      status: 422,
      code: "INVALID_STATE",
    });
  });

  it("lists my certificates with #48", async () => {
    fetchMock.mockResolvedValueOnce(
      json([
        {
          id: 123,
          number: "SEV-2026-000123",
          eventId: 5,
          eventName: "Workshop AI",
          organization: "CLB Công nghệ",
          issuedAt: "2026-12-21T02:00:00+00:00",
        },
      ]),
    );
    await expect(signedIn(() => apiOutcomes().myCertificates())).resolves.toEqual([
      {
        id: 123,
        number: "SEV-2026-000123",
        eventName: "Workshop AI",
        issuedAt: "2026-12-21T02:00:00+00:00",
      },
    ]);
    expect(call().url).toBe("http://api.test/api/me/certificates");
  });

  it("maps certificate print data", async () => {
    fetchMock.mockResolvedValueOnce(
      json({
        id: 123,
        number: "SEV-2026-000123",
        participantName: "Nguyễn Văn An",
        eventId: 5,
        eventName: "Workshop AI",
        organization: "CLB Công nghệ",
        eventStartAt: "2026-12-20T01:00:00+00:00",
        eventEndAt: "2026-12-20T09:00:00+00:00",
        issuedAt: "2026-12-21T02:00:00+00:00",
      }),
    );
    await expect(signedIn(() => apiOutcomes().certificate(123))).resolves.toEqual({
      id: 123,
      number: "SEV-2026-000123",
      eventName: "Workshop AI",
      issuedAt: "2026-12-21T02:00:00+00:00",
      fullName: "Nguyễn Văn An",
      organisation: "CLB Công nghệ",
      startAt: "2026-12-20T01:00:00+00:00",
      endAt: "2026-12-20T09:00:00+00:00",
    });
  });
});
