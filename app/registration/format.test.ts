import { describe, expect, it } from "vitest";
import { vnDateRange, vnDayClock, vnDayTime, vnTimeRange } from "./format";

// 01:30Z is 08:30 in Vietnam (UTC+7).
describe("Vietnam-time formatting", () => {
  it("shows one day, a span, or a span across years", () => {
    expect(vnDateRange("2026-12-18T01:00:00Z", "2026-12-18T10:00:00Z")).toBe("18/12/2026");
    expect(vnDateRange("2026-12-18T01:00:00Z", "2026-12-20T10:00:00Z")).toBe("18/12 – 20/12/2026");
    expect(vnDateRange("2026-12-31T01:00:00Z", "2027-01-02T10:00:00Z")).toBe(
      "31/12/2026 – 02/01/2027",
    );
  });

  it("converts to Vietnam time regardless of the date boundary", () => {
    // 17:30Z on the 17th is already 00:30 on the 18th in Vietnam.
    expect(vnDateRange("2026-12-17T17:30:00Z", "2026-12-18T10:00:00Z")).toBe("18/12/2026");
    expect(vnTimeRange("2026-12-18T01:00:00Z", "2026-12-18T02:30:00Z")).toBe("08:00–09:30");
    expect(vnDayTime("2026-12-17T10:00:00Z")).toBe("17/12, 17:00");
    expect(vnDayClock("2026-12-15T02:10:00Z")).toBe("15/12 09:10");
  });
});
