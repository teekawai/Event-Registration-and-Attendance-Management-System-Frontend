import { describe, expect, it } from "vitest";
import attendance from "./attendance";
import auth from "./auth";
import management from "./management";
import outcomes from "./outcomes";
import publicText from "./public";
import reports from "./reports";
import xml from "./xml";

// Key paths of nested objects too, so a missing sort option or label is caught.
function paths(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null) return [prefix];
  return Object.entries(value).flatMap(([key, child]) => paths(child, `${prefix}.${key}`));
}

describe.each([
  ["auth", auth],
  ["public", publicText],
  ["management", management],
  ["attendance", attendance],
  ["outcomes", outcomes],
  ["reports", reports],
  ["xml", xml],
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

describe("outcomes dictionary", () => {
  it("translates the parameterised messages", () => {
    expect(outcomes.vi.certificatesIssued(3)).toBe("Đã cấp 3 chứng nhận.");
    expect(outcomes.en.certificatesIssued(1)).toBe("Issued 1 certificate.");
    expect(outcomes.en.feedbackCount(2)).toBe("2 ratings");
    expect(outcomes.en.characterCount("12", "1,000")).toBe("12 / 1,000 characters");
    expect(Object.keys(outcomes.en.feedbackSorts)).toEqual(Object.keys(outcomes.vi.feedbackSorts));
  });
});

describe("reports dictionary", () => {
  it("translates the parameterised messages and the weekday names", () => {
    expect(reports.vi.times(3, "3")).toBe("3 lượt");
    expect(reports.en.times(1, "1")).toBe("1 registration");
    expect(reports.en.times(1200, "1,200")).toBe("1,200 registrations");
    expect(reports.en.drillLabel("Hội thảo", "Attended", 2)).toBe(
      "Hội thảo, Attended, 2 registrations",
    );
    expect(reports.en.exportLabel("CSV")).toBe("Export CSV");
    expect(reports.en.weekdays).toHaveLength(7);
    expect(reports.vi.weekdays[0]).toBe("Chủ nhật");
    expect(reports.en.weekdays[0]).toBe("Sunday");
  });
});

describe("xml dictionary", () => {
  it("translates the import result", () => {
    expect(xml.vi.imported(3)).toBe("Đã nhập 3 lượt đăng ký");
    expect(xml.en.imported(1)).toBe("Imported 1 registration");
    expect(xml.en.createdAccounts(2)).toBe("Created 2 Participant accounts.");
    expect(xml.en.fileSize("2,048")).toBe("2,048 bytes");
  });
});
