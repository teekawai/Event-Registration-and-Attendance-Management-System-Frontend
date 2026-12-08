import { data, isRouteErrorResponse } from "react-router";
import { currentSession, requireRole } from "../auth/mock-auth.server";
import PublicEventMain from "../components/public-event/PublicEventMain";
import RouteError from "../components/sharedcomponents/RouteError";
import { loadManagement, mutate, noStore } from "../management/route.server";
import { registrationGateway } from "../registration/gateway.server";
import type { Route } from "./+types/event-detail";

export const headers = noStore;
export function meta({ loaderData }: Route.MetaArgs) {
  return [{ title: (loaderData?.detail.event.name ?? "Sự kiện") + " | SEvent" }];
}

export function loader({ request, params }: Route.LoaderArgs) {
  return loadManagement(async () => {
    const { user } = await currentSession(request);
    const detail = await registrationGateway(user, request).publicEvent(Number(params.eventId));
    return { detail, role: user?.role ?? null };
  });
}

// FR-PA-04: only Participants register; the gateway applies BR-22 and picks Confirmed/Waitlisted.
export async function action({ request, url }: Route.ActionArgs) {
  const user = await requireRole(request, url, "Participant");
  const form = await request.formData();
  try {
    return await mutate(async () => {
      const sessionId = Number(form.get("sessionId"));
      const result = await registrationGateway(user, request).register(sessionId);
      return { ok: true, result };
    });
  } catch (error) {
    if (error instanceof Response) throw error;
    return data({ message: "Chưa thể đăng ký. Vui lòng thử lại.", status: 503 }, { status: 503 });
  }
}

// A failed request (network down, server unreachable) never reaches the server action above.
// Report it at the session card instead of replacing the page with the error boundary.
export async function clientAction({ serverAction }: Route.ClientActionArgs) {
  try {
    return await serverAction();
  } catch (error) {
    if (error instanceof Response || isRouteErrorResponse(error)) throw error;
    return { message: "Chưa thể đăng ký. Vui lòng thử lại.", status: 503 };
  }
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  return (
    <RouteError
      error={error}
      notFoundTitle="Không tìm thấy sự kiện"
      back={{ to: "/events", label: "Về danh sách sự kiện" }}
    />
  );
}

export default function EventDetail({ loaderData }: Route.ComponentProps) {
  return <PublicEventMain loaderData={loaderData} />;
}
