import { type RouteConfig, index, layout, route } from "@react-router/dev/routes";
import { roleHome } from "./auth/auth";

export default [
  index("routes/home.tsx"),
  layout("layouts/auth_layout.tsx", [
    route("login", "routes/login.tsx"),
    route("register", "routes/register.tsx"),
  ]),
  route("logout", "routes/logout.tsx"),
  route("403", "routes/forbidden.tsx"),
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
  ]),
  ...Object.entries(roleHome).filter(([role]) => !["Admin", "Organiser", "Participant"].includes(role)).map(([role, path]) =>
    route(path.slice(1), "routes/role-home.tsx", { id: role.toLowerCase() + "-home" }),
  ),
] satisfies RouteConfig;
