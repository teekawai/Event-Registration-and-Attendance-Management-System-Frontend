import { data, isRouteErrorResponse, redirect, useLocation } from "react-router";
import {
  attendanceContext,
  attendanceReadError,
  attendanceRegion,
  noStore,
} from "../attendance/route.server";
import { ManagementError } from "../management/contracts";
import AttendanceDetailMain from "../components/attendance/AttendanceDetailMain";
import RouteError from "../components/sharedcomponents/RouteError";
import { FeedbackTab, OutcomeError } from "../components/outcomes/OutcomeTabs";
import { outcomesGateway } from "../outcomes/gateway.server";
import { displayDate } from "../management/contracts";
import { Link } from "react-router";
import type { Route } from "./+types/attendance-detail";

export const headers = noStore;
export const meta = ({ loaderData }: Route.MetaArgs) => [
  { title: (loaderData?.session.title ?? "Điểm danh") + " | SEvent" },
];

export async function loader({ request, url, params }: Route.LoaderArgs) {
  const { role, home, gateway, user } = await attendanceContext(request, url);
  const id = Number(params.sessionId);
  const session = await gateway
    .session(id)
    .catch((error: unknown) => attendanceReadError(error, home));
  if (role === "Speaker" && url.searchParams.get("tab") === "feedback") {
    const feedback = await attendanceRegion(outcomesGateway(user, request).feedback(id, url.searchParams), home);
    return { role, home, session, feedback, summary: null, people: null, now: Date.now() };
  }
  const [summary, people] = await Promise.all([
    attendanceRegion(gateway.summary(id), home),
    attendanceRegion(gateway.people(id, url.searchParams), home),
  ]);
  return { role, home, session, summary, people, now: Date.now(), feedback: null };
}

export async function action({ request, url, params }: Route.ActionArgs) {
  const { role, home, gateway } = await attendanceContext(request, url);
  if (role !== "Staff") throw new Response(null, { status: 403 });
  const id = Number(params.sessionId);
  const form = await request.formData();
  const intent = form.get("intent");

  try {
    if (intent === "finalize") {
      const { markedAbsent } = await gateway.finalize(id);
      return {
        ok: true,
        intent,
        message: markedAbsent
          ? `Đã đánh dấu vắng ${markedAbsent} người.`
          : "Không còn lượt cần đánh dấu vắng.",
      };
    }
    if (intent !== "check-in" && intent !== "correct")
      return data({ message: "Thao tác không hợp lệ." }, { status: 400 });
    const result = await gateway.checkIn(
      id,
      String(form.get("keyword") ?? ""),
      intent === "correct" ? String(form.get("note") ?? "") : undefined,
    );
    return { ok: true, intent, result };
  } catch (error) {
    if (!(error instanceof ManagementError)) throw error;
    if (error.status === 403) return redirect(home + "?access=denied");
    // A timeout or lost connection on a write: the API may have applied it (guide, section 3).
    if (error.code === "NETWORK_ERROR")
      return data(
        {
          ok: false,
          uncertain: true,
          status: error.status,
          code: error.code,
          message: "Chưa xác định được kết quả. Làm mới dữ liệu trước khi gửi lại.",
        },
        { status: error.status },
      );
    return data(
      {
        ok: false,
        status: error.status,
        code: error.code,
        message: error.message,
        fields: error.fields,
      },
      { status: error.status },
    );
  }
}

export async function clientAction({ serverAction }: Route.ClientActionArgs) {
  try {
    return await serverAction();
  } catch (error) {
    if (error instanceof Response || isRouteErrorResponse(error)) throw error;
    return {
      ok: false,
      uncertain: true,
      message: "Chưa xác định được kết quả. Làm mới dữ liệu trước khi gửi lại.",
    };
  }
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const location = useLocation();
  const staff = location.pathname.toLowerCase().startsWith("/staff/");
  return (
    <div className="mg-card">
      <RouteError
        error={error}
        notFoundTitle="Không tìm thấy phiên"
        back={{ to: staff ? "/staff/sessions" : "/speaker/sessions", label: "Về danh sách phiên" }}
      />
    </div>
  );
}

export default function AttendanceDetail({ loaderData }: Route.ComponentProps) {
  const { session, home, role, feedback, summary, people, now } = loaderData;
  if (feedback) return <>
    <p className="mg-breadcrumb"><Link to={home} className="mg-link">← Phiên của tôi</Link></p>
    <header className="mg-heading"><div><h1>{session.title}</h1><p>{session.eventName} · {displayDate(session.startAt)} (VN)</p></div></header>
    <nav className="mg-tabs" aria-label="Chi tiết phiên">
      <Link to="?">Người tham dự</Link><Link to="?tab=feedback" aria-current="page">Đánh giá</Link>
    </nav>
    {feedback.value ? <FeedbackTab result={feedback.value} anonymous /> : <OutcomeError />}
  </>;
  return summary && people && <AttendanceDetailMain key={session.id} {...{ session, home, role, summary, people, now }} />;
}
