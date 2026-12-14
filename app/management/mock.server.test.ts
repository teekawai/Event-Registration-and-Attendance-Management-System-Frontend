import { describe, expect, it } from "vitest";
import { events, mockManagement } from "./mock.server";

const admin = { email: "admin@sevent.local", fullName: "Admin", role: "Admin" } as const;

describe("mock categories", () => {
  it("counts only public events, not Draft or Cancelled (FR-AD-04, BR-15)", async () => {
    const gateway = mockManagement(admin);
    const countOf = async (id: number) =>
      (await gateway.listCategories()).find((item) => item.id === id)?.eventCount;
    const publicCount = events.filter(
      (event) =>
        event.categoryId === 1 &&
        ["Published", "RegistrationClosed", "Completed"].includes(event.status),
    ).length;
    expect(await countOf(1)).toBe(publicCount);

    const draft = events.find((event) => event.categoryId === 1 && event.status === "Published");
    expect(draft).toBeDefined();
    const before = await countOf(1);
    const original = draft!.status;
    draft!.status = "Draft";
    try {
      expect(await countOf(1)).toBe(before! - 1);
      draft!.status = "Cancelled";
      expect(await countOf(1)).toBe(before! - 1);
    } finally {
      draft!.status = original;
    }
  });
});
