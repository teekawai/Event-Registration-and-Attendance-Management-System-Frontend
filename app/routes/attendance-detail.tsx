import { data, isRouteErrorResponse, redirect, useLocation } from "react-router";
import {
  attendanceContext,
  attendanceReadError,
  attendanceRegion,
  noStore,
} from "../attendance/route.server";
import { clientLang } from "../i18n/lang";
import { tFor } from "../i18n/lang.server";
import attendance from "../i18n/messages/attendance";
import { metaT } from "../i18n/meta";
import { useT } from "../i18n/useT";
import { ManagementError } from "../management/contracts";
import AttendanceDetailMain from "../components/attendance/AttendanceDetailMain";
import RouteError from "../components/sharedcomponents/RouteError";
import { FeedbackTab, OutcomeError } from "../components/outcomes/OutcomeTabs";
import { outcomesGateway } from "../outcomes/gateway.server";
import { displayDate } from "../management/contracts";
import { Link } from "react-router";
import type { Route } from "./+types/attendance-detail";

export const headers = noStore;
export const meta = ({ loaderData, matches }: Route.MetaArgs) => [
  { title: (loaderData?.session.title ?? metaT(matches, attendance).detailFallback) + " | SEvent" },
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
  const t = tFor(request, attendance);

  try {
    if (intent === "finalize") {
      const { markedAbsent } = await gateway.finalize(id);
      return {
        ok: true,
        intent,
        message: markedAbsent
          ? t.markedAbsent(markedAbsent)
          : t.nothingToMark,
      };
    }
    if (intent !== "check-in" && intent !== "correct")
      return data({ message: t.invalidAction }, { status: 400 });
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
          message: t.uncertain,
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
      message: attendance[clientLang()].uncertain,
    };
  }
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const t = useT(attendance);
  const location = useLocation();
  const staff = location.pathname.toLowerCase().startsWith("/staff/");
  return (
    <div className="mg-card">
      <RouteError
        error={error}
        notFoundTitle={t.sessionNotFound}
        back={{ to: staff ? "/staff/sessions" : "/speaker/sessions", label: t.backToSessions }}
      />
    </div>
  );
}

export default function AttendanceDetail({ loaderData }: Route.ComponentProps) {
  const t = useT(attendance);
  const { session, home, role, feedback, summary, people, now } = loaderData;
  if (feedback) return <>
    <p className="mg-breadcrumb"><Link to={home} className="mg-link">← {t.speakerHeading}</Link></p>
    <header className="mg-heading"><div><h1>{session.title}</h1><p>{session.eventName} · {displayDate(session.startAt)} (VN)</p></div></header>
    <nav className="mg-tabs" aria-label={t.detailNav}>
      <Link to="?">{t.attendeesTab}</Link><Link to="?tab=feedback" aria-current="page">{t.feedbackTab}</Link>
    </nav>
    {feedback.value ? <FeedbackTab result={feedback.value} anonymous /> : <OutcomeError />}
  </>;
  return summary && people && <AttendanceDetailMain key={session.id} {...{ session, home, role, summary, people, now }} />;
}
