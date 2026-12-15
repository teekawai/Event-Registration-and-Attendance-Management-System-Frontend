import { renderToString } from "react-dom/server";
import { createStaticHandler, createStaticRouter, StaticRouterProvider } from "react-router";
import { describe, expect, it } from "vitest";
import type { Lang } from "../../i18n/lang";
import type { Report, ReportFilter } from "../../reports/contracts";
import ReportDashboard, { type ReportScreen } from "./ReportDashboard";
import XmlTab from "./XmlTab";

const filter: ReportFilter = { from: "2026-12-01", to: "2026-12-31", groupBy: "session" };
const row = {
  id: 7,
  label: "Phiên mở đầu",
  total: 1200,
  Confirmed: 100,
  Waitlisted: 5,
  Cancelled: 3,
  Attended: 900,
  Absent: 195,
  capacity: 1500,
  attendanceRate: 0.8219,
  cancellationRate: 0.0025,
  fillRate: 0.8,
  averageRating: 4.5,
  certificatesIssued: 1100,
};
const report: Report = {
  kpis: {
    totalRegistrations: 1200,
    attendanceRate: 0.82,
    cancellationRate: 0.0025,
    fillRate: 0.8,
    waitlisted: 5,
    averageRating: 4.5,
    absent: 195,
    certificatesIssued: 1100,
  },
  groups: [row],
  // 2026-12-08 is a Tuesday; the gap day is filled with 0.
  trend: [
    { day: "2026-12-07", total: 1000 },
    { day: "2026-12-09", total: 203 },
  ],
};
const screen: ReportScreen = {
  filter,
  report,
  detail: {
    status: "Attended",
    group: { id: 7, label: "Phiên mở đầu" },
    page: {
      items: [
        {
          id: 1,
          code: "K7QM2XPA",
          fullName: "Nguyễn Văn An",
          registeredAt: "2026-12-01T03:00:00.000Z",
          status: "Attended",
        },
      ],
      page: 2,
      pageSize: 20,
      total: 45,
    },
  },
};

// Renders on the server with the language of the root loader, like a real request.
async function render(lang: Lang, element: React.ReactNode) {
  const routes = [{ id: "root", path: "/", loader: () => ({ lang }), Component: () => element }];
  const handler = createStaticHandler(routes);
  const context = await handler.query(new Request("http://fe.test/"));
  if (context instanceof Response) throw new Error("unexpected response");
  const router = createStaticRouter(handler.dataRoutes, context);
  return renderToString(<StaticRouterProvider router={router} context={context} />);
}
const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const dashboard = (lang: Lang, props: Partial<Parameters<typeof ReportDashboard>[0]> = {}) =>
  render(lang, <ReportDashboard screen={screen} options={[]} {...props} />);

describe("ReportDashboard", () => {
  it("renders the Vietnamese texts and numbers by default", async () => {
    const html = text(await dashboard("vi"));
    for (const expected of [
      "Thống kê toàn hệ thống",
      "Tổng hợp theo ngày bắt đầu phiên, giờ Việt Nam.",
      "Xuất CSV",
      "Từ ngày",
      "Tất cả loại sự kiện",
      "Tổng số đăng ký",
      "Đăng ký thực tế",
      "Chưa điểm danh",
      "Tỷ lệ có mặt",
      "82,19%",
      "1.200",
      "Lượt theo trạng thái",
      "Đăng ký mới theo ngày",
      "Thứ Ba, 08/12/2026",
    ])
      expect(html).toContain(expected);
    expect(html).not.toContain("Statistics");
  });

  it("renders the English texts, keeping dd/MM/yyyy dates and user data", async () => {
    const html = text(await dashboard("en"));
    for (const expected of [
      "System-wide statistics",
      "Totals by session start date, Vietnam time.",
      "Export CSV",
      "From",
      "All event categories",
      "Total registrations",
      "Actual registrations",
      "Not checked in",
      "Attendance rate",
      "82.19%",
      "1,200",
      "Registrations by status",
      "New registrations per day",
      "Busiest day",
      "Tuesday, 08/12/2026",
      "Phiên mở đầu · Attended",
      "45 registrations",
      "Previous page",
      "Page 2",
      "Nguyễn Văn An",
    ])
      expect(html).toContain(expected);
    // Chart and table accessible names
    const raw = await dashboard("en");
    expect(raw).toContain("Stacked bar chart of registrations by status");
    expect(raw).toContain("Phiên mở đầu, Attended, 900 registrations");
    expect(raw).toContain("Chart of new registrations per day, 3 days, 1203 in total.");
    expect(html).not.toContain("Thống kê");
  });

  it("translates the empty states and the event heading", async () => {
    const empty: ReportScreen = { filter, report: { ...report, groups: [], trend: [] } };
    const html = text(await dashboard("en", { screen: empty, event: { id: 5, name: "Hội thảo" } }));
    expect(html).toContain("Event statistics");
    expect(html).toContain("Hội thảo · Totals by session start date");
    expect(html.match(/No data\./g)).toHaveLength(3);
  });

  it("titles the drill-down dialog when its rows failed to load", async () => {
    const failed: ReportScreen = { ...screen, detail: undefined, detailError: "Could not load." };
    const html = text(await dashboard("en", { screen: failed }));
    expect(html).toContain("Report details Could not load. Try again Close");
    expect(text(await dashboard("vi", { screen: failed }))).toContain("Chi tiết báo cáo");
  });

  it("shows a load error with the shared retry label", async () => {
    const html = text(await dashboard("en", { screen: { error: "Could not load the report." } }));
    expect(html).toContain("Could not load the report. Try again");
  });
});

describe("XmlTab", () => {
  const event = { id: 5, name: "Hội thảo", status: "Published" } as const;

  it("renders the English texts and the English event status", async () => {
    const html = text(await render("en", <XmlTab event={event} />));
    for (const expected of [
      "Hội thảo · Published",
      "Export registrations",
      "Import registrations",
      "Download XSD",
      "Only Confirmed or Waitlisted registrations can be imported.",
      "XML file",
      "Import",
    ])
      expect(html).toContain(expected);
  });

  it("keeps the Vietnamese texts by default and explains a closed import", async () => {
    const html = text(await render("vi", <XmlTab event={{ ...event, status: "Draft" }} />));
    expect(html).toContain("Hội thảo · Bản nháp");
    expect(html).toContain("Xuất danh sách đăng ký");
    expect(html).toContain("Chỉ nhập khi sự kiện đã công bố hoặc đã đóng đăng ký.");
  });
});
