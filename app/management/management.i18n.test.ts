import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apiManagement, maxEventPages } from "./api.server";
import { statuses, statusLabels, type Actor } from "./contracts";
import { assignMessage } from "./route.server";

const json = (body: unknown) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
const fetchMock = vi.fn<typeof fetch>();
const organiser: Actor = {
  id: 2,
  email: "o1@example.com",
  fullName: "Lê Hoàng Minh",
  role: "Organiser",
  roles: ["Organiser"],
};

beforeEach(() => {
  process.env.SEVENT_API_URL = "http://api.test/api";
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

describe("assignMessage in English", () => {
  it("keeps the code and email and explains the activation", () => {
    const message = assignMessage(
      "lan@example.com",
      { id: 40, accountCreated: true, activationCode: "K7QM2XPA" },
      "en",
    );
    expect(message).toBe(
      "Created an inactive account and assigned lan@example.com. Activation code: K7QM2XPA. " +
        "Ask this person to open the Sign up page and enter exactly the email lan@example.com and the code above to activate the account. " +
        "The code is shown only once. If this person loses it, remove their assignment and assign them again to get a new code, or ask an Admin to reissue it.",
    );
  });

  it("warns that the previous code stops working for an existing inactive account", () => {
    const message = assignMessage(
      "lan@example.com",
      { id: 40, accountCreated: false, activationCode: "R3HD8WNZ" },
      "en",
    );
    expect(message).toContain("Assigned lan@example.com. Activation code: R3HD8WNZ.");
    expect(message).toContain("The previous code of this account no longer works.");
  });

  it("uses the plain confirmation without a code", () => {
    expect(assignMessage("a@example.com", { id: 1, activationCode: null }, "en")).toBe(
      "Event updated.",
    );
  });
});

describe("management gateway messages in English", () => {
  it("refuses another Organiser's event in English", async () => {
    fetchMock.mockResolvedValueOnce(
      json({
        id: 5,
        name: "Workshop",
        description: null,
        status: "Published",
        categoryId: 2,
        categoryName: "Workshop",
        organiser: {
          id: 3,
          fullName: "Bình",
          organization: null,
          email: "b@example.com",
          phone: null,
        },
        startAt: "2026-12-20T01:00:00+00:00",
        endAt: "2026-12-20T09:00:00+00:00",
        registrationDeadline: "2026-12-19T01:00:00+00:00",
        createdAt: "2026-12-07T03:00:00+00:00",
        updatedAt: "2026-12-08T02:00:00+00:00",
        sessions: [],
      }),
    );
    await expect(apiManagement(organiser, "en").eventDetail(5)).rejects.toMatchObject({
      status: 403,
      message: "You do not have permission to access this event.",
    });
  });

  it("explains the page limit in English and in Vietnamese by default", async () => {
    const page = {
      items: [],
      page: 1,
      pageSize: 100,
      totalCount: 2100,
      totalPages: maxEventPages + 1,
    };
    fetchMock.mockImplementation(async () => json(page));
    await expect(
      apiManagement(organiser, "en").listEvents(new URLSearchParams()),
    ).rejects.toMatchObject({
      code: "TOO_MANY_RESULTS",
      message: expect.stringContaining("There are too many events to show."),
    });
    await expect(apiManagement(organiser).listEvents(new URLSearchParams())).rejects.toMatchObject({
      message: expect.stringContaining("Có quá nhiều sự kiện để hiển thị."),
    });
  });
});

describe("event status labels", () => {
  it("lists the same statuses in both languages", () => {
    expect(statusLabels.vi).toBe(statuses);
    expect(Object.keys(statusLabels.en)).toEqual(Object.keys(statuses));
  });
});
