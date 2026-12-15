import { type RouteConfig, index, layout, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  layout("layouts/auth_layout.tsx", [
    route("login", "routes/login.tsx"),
    route("register", "routes/register.tsx"),
  ]),
  route("logout", "routes/logout.tsx"),
  route("language", "routes/language.tsx"),
  route("403", "routes/forbidden.tsx"),
  route("report-files/:kind", "routes/report-download.tsx"),
  route("report-import/:eventId", "routes/report-import.tsx"),
  route("admin", "layouts/admin_layout.tsx", [
    route("events", "routes/management-events.tsx", { id: "admin-events" }),
    route("events/new", "routes/management-event-new.tsx"),
    route("events/:eventId", "routes/management-event-detail.tsx", { id: "admin-event-detail" }),
    route("users", "routes/management-users.tsx"),
    route("categories", "routes/management-catalogue.tsx", { id: "admin-categories" }),
    route("venues", "routes/management-catalogue.tsx", { id: "admin-venues" }),
    route("dashboard", "routes/management-dashboard.tsx"),
  ]),
  route("organiser", "layouts/organiser_layout.tsx", [
    route("events", "routes/management-events.tsx", { id: "organiser-events" }),
    route("events/:eventId", "routes/management-event-detail.tsx", { id: "organiser-event-detail" }),
  ]),
  layout("layouts/public_layout.tsx", [
    route("events", "routes/events.tsx"),
    route("events/:eventId", "routes/event-detail.tsx"),
    route("me/registrations", "routes/my-registrations.tsx"),
    route("me/certificates", "routes/my-certificates.tsx"),
    route("certificates/:certificateId", "routes/certificate.tsx"),
  ]),
  ...["staff", "speaker"].map((role) =>
    route(role, "layouts/attendance_layout.tsx", { id: role + "-layout" }, [
      route("sessions", "routes/attendance-sessions.tsx", { id: role + "-sessions" }),
      route("sessions/:sessionId", "routes/attendance-detail.tsx", { id: role + "-session-detail" }),
    ]),
  ),
] satisfies RouteConfig;
