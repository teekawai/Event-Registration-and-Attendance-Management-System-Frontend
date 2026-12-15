import { describe, expect, it } from "vitest";
import auth from "./auth";
import management from "./management";
import publicText from "./public";

// Key paths of nested objects too, so a missing sort option or label is caught.
function paths(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null) return [prefix];
  return Object.entries(value).flatMap(([key, child]) => paths(child, `${prefix}.${key}`));
}

describe.each([
  ["auth", auth],
  ["public", publicText],
  ["management", management],
])("%s dictionary", (_name, dict) => {
  it("has the same keys in both languages", () => {
    expect(Object.keys(dict.en)).toEqual(Object.keys(dict.vi));
    expect(paths(dict.en)).toEqual(paths(dict.vi));
  });
});

describe("public dictionary", () => {
  it("keeps the Vietnamese wording of the seat counter and translates it", () => {
    expect(publicText.vi.seatsLeft(3)).toBe("Còn 3 chỗ");
    expect(publicText.en.seatsLeft(1)).toBe("1 seat left");
    expect(publicText.en.seatsLeft(3)).toBe("3 seats left");
  });
});

describe("management dictionary", () => {
  it("translates parameterised messages and keeps the glossary terms", () => {
    expect(management.vi.waitlistedFree(2, 5)).toBe("2 chờ · 5 còn trống");
    expect(management.en.waitlistedFree(2, 5)).toBe("2 waitlisted · 5 free");
    expect(management.en.venueOption("Hội trường A", 300)).toBe("Hội trường A (300 seats)");
    expect(management.en.tabs.staff).toBe("Staff");
    expect(management.en.organiser).toBe("Organiser");
  });
});
