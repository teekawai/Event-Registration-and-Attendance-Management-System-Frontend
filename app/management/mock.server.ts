import { emailPattern } from "../auth/auth";
import { createMockAccount, mockAccounts, seedMockOrganisers } from "../auth/mock-auth.server";
import {
  ManagementError, type Actor, type AccountInput, type Category, type Command,
  type Event, type EventInput, type Change, type ManagementGateway, type Page,
  type Session, type SessionInput, type Status, type User, type Venue,
} from "./contracts";

type CategoryRecord = Omit<Category, "eventCount"> & { deleted?: boolean };
type VenueRecord = Venue & { deleted?: boolean };
type StoredEvent = EventInput & { id: number; status: Status; createdAt: string; history: Change[]; staff: number[] };
type StoredSession = Omit<Session, "venueName" | "speakers"> & { eventId: number; speakerIds: number[] };

let nextId = 100;
let seeded = false;
const categories: CategoryRecord[] = [
  { id: 1, name: "Hội thảo", description: "Trao đổi chuyên đề và kiến thức." },
  { id: 2, name: "Ngày hội", description: "Sự kiện mở theo chủ đề." },
  { id: 3, name: "Workshop", description: "Phiên thực hành theo nhóm." },
];
const venues: VenueRecord[] = [
  { id: 1, name: "Hội trường A", address: "12 Nguyễn Huệ, TP. Hồ Chí Minh", capacity: 300 },
  { id: 2, name: "Phòng sáng tạo", address: "24 Lê Lợi, TP. Hồ Chí Minh", capacity: 60 },
  { id: 3, name: "Trung tâm hội nghị", address: "36 Lý Tự Trọng, TP. Hồ Chí Minh", capacity: 500 },
];
const events: StoredEvent[] = [];
const sessions: StoredSession[] = [];
const managedAccounts = new Map<number, number>();
const date = (days: number) => new Date(Math.floor(Date.now() / 60_000) * 60_000 + days * 86_400_000).toISOString();
const directoryFixtures: User[] = Array.from({ length: 133 }, (_, index) => ({
  id: -(index + 1),
  email: index % 19 === 0 ? `hung${index}@example.com` : `nguoidung${index + 1}@example.com`,
  fullName: index % 19 === 0 ? "Nguyễn Văn Hùng" : ["Trần Hải Yến", "Lê Hoàng Nam", "Phạm Minh Anh"][index % 3],
  role: index % 19 === 0 ? "Staff" : index % 11 === 0 ? "Speaker" : "Participant",
  createdAt: date(-(index + 1)),
}));

function seed() {
  if (seeded) return;
  const owners = seedMockOrganisers();
  const names = ["Diễn đàn công nghệ", "Ngày hội việc làm", "Thiết kế trải nghiệm", "Kết nối doanh nghiệp", "Sáng tạo cùng AI"];
  const states: Status[] = ["Published", "Draft", "Draft", "Published", "Cancelled"];
  for (let index = 0; index < names.length; index++) {
    const id = index + 1;
    const startAt = date(id * 4);
    const endAt = new Date(Date.parse(startAt) + 8 * 3_600_000).toISOString();
    const status = states[index];
    const createdAt = date(-12 + index);
    const history: Change[] = [{ from: null, to: "Draft", at: createdAt, by: "Admin", note: "" }];
    if (status !== "Draft") history.unshift({ from: "Draft", to: status, at: date(-5), by: "Admin", note: status === "Cancelled" ? "Thay đổi lịch tổ chức." : "" });
    events.push({
      id, name: names[index], description: "Chương trình gặp gỡ, chia sẻ và kết nối cộng đồng.",
      categoryId: [1, 2, 3, 1, 3][index], organiserId: owners[index % owners.length].id,
      startAt, endAt, registrationDeadline: date(id * 4 - 1), status, createdAt, history, staff: [],
    });
    if (index === 2) continue;
    const count = index === 1 ? 2 : 1;
    for (let slot = 0; slot < count; slot++) {
      const hasWaitlist = id === 4;
      sessions.push({
        id: nextId++, eventId: id, venueId: 1,
        title: slot === 0 ? "Phiên khai mạc" : "Gặp gỡ nhà tuyển dụng",
        startAt: new Date(Date.parse(startAt) + slot * 3_600_000).toISOString(),
        endAt: new Date(Date.parse(startAt) + (slot + 1) * 3_600_000).toISOString(),
        capacity: hasWaitlist ? 2 : 200, confirmed: hasWaitlist ? 2 : 0, waitlisted: hasWaitlist ? 3 : 0,
        attended: 0, registrations: hasWaitlist ? 5 : 0, speakerIds: [],
      });
    }
  }
  seeded = true;
}

const normalize = (value: string) => value.trim().toLowerCase();
const includes = (value: string, query: string) => normalize(value).includes(query);
const active = (event: StoredEvent) => event.status !== "Completed" && event.status !== "Cancelled";
const editable = (event: StoredEvent) => event.status === "Draft" || event.status === "Published";

function fail(status: number, message: string, field?: string): never {
  throw new ManagementError(status, message, field ? { [field]: message } : {});
}

function page<T>(items: T[], query: URLSearchParams): Page<T> {
  const pageSize = Math.min(100, Math.max(1, Number.parseInt(query.get("pageSize") ?? "", 10) || 20));
  const current = Math.min(Math.max(1, Math.ceil(items.length / pageSize)), Math.max(1, Number.parseInt(query.get("page") ?? "", 10) || 1));
  return { items: items.slice((current - 1) * pageSize, current * pageSize), total: items.length, page: current, pageSize };
}

function sorted<T, K extends keyof T>(items: T[], query: URLSearchParams, keys: K[], fallback: string) {
  const sort = query.get("sort") || fallback;
  const key = keys.find((entry) => entry === sort.replace(/^-/, ""));
  if (!key) fail(400, "Cách sắp xếp không hợp lệ.");
  const direction = sort.startsWith("-") ? -1 : 1;
  return [...items].sort((a, b) => {
    const left = a[key];
    const right = b[key];
    return direction * (typeof left === "number" && typeof right === "number"
      ? left - right : String(left).localeCompare(String(right), "vi"));
  });
}

function transitions(event: StoredEvent): Status[] {
  switch (event.status) {
    case "Draft": return ["Published", "Cancelled"];
    case "Published": return ["RegistrationClosed", "Cancelled"];
    case "RegistrationClosed": return ["Completed", "Cancelled"];
    default: return [];
  }
}

function validateAccount(input: AccountInput, requireOrganization: boolean) {
  if (input.fullName.length < 2 || input.fullName.length > 100) fail(400, "Nhập họ tên từ 2 đến 100 ký tự.", "fullName");
  if (input.password.length < 8 || input.password.length > 64 || !/\p{L}/u.test(input.password) || !/\d/.test(input.password)) {
    fail(400, "Mật khẩu cần 8–64 ký tự, có chữ cái và chữ số.", "password");
  }
  if ((requireOrganization && !input.organization) || input.organization.length > 200) fail(400, "Nhập tên đơn vị tối đa 200 ký tự.", "organization");
  if (input.phone && !/^\+?\d{9,15}$/.test(input.phone)) fail(400, "Nhập 9–15 chữ số, có thể bắt đầu bằng +.", "phone");
}

function validEmail(email: string) {
  if (!emailPattern.test(email) || email.length > 255) fail(400, "Nhập email hợp lệ.", "email");
}

function validateEvent(input: EventInput, previous?: StoredEvent) {
  if (!input.name || input.name.length > 200) fail(400, "Nhập tên sự kiện tối đa 200 ký tự.", "name");
  if (!categories.some(item => item.id === input.categoryId && (!item.deleted || item.id === previous?.categoryId))) {
    fail(404, "Loại sự kiện không còn khả dụng.", "categoryId");
  }
  if (!mockAccounts().some(item => item.id === input.organiserId && item.role === "Organiser")) {
    fail(404, "Organiser không còn khả dụng.", "organiserId");
  }
  if (!input.startAt || (input.startAt !== previous?.startAt && Date.parse(input.startAt) <= Date.now())) {
    fail(400, "Thời gian bắt đầu phải ở tương lai.", "startAt");
  }
  if (!input.endAt || input.endAt <= input.startAt) fail(400, "Thời gian kết thúc phải sau bắt đầu.", "endAt");
  if (!input.registrationDeadline || input.registrationDeadline > input.startAt) fail(400, "Hạn đăng ký phải trước hoặc bằng thời gian bắt đầu.", "registrationDeadline");
  if (previous && sessions.some(s => s.eventId === previous.id && (s.startAt < input.startAt || s.endAt > input.endAt))) {
    fail(400, "Khung giờ sự kiện phải bao trọn các phiên đã tạo.", "startAt");
  }
}

function validateSession(input: SessionInput, event: StoredEvent, previous?: StoredSession) {
  if (!input.title || input.title.length > 200) fail(400, "Nhập tiêu đề phiên tối đa 200 ký tự.", "title");
  const venue = venues.find(item => item.id === input.venueId && !item.deleted);
  if (!venue) fail(404, "Địa điểm không còn khả dụng.", "venueId");
  if (!input.startAt || input.startAt < event.startAt || input.startAt >= event.endAt) fail(400, "Giờ bắt đầu phải nằm trong sự kiện.", "startAt");
  if (!input.endAt || input.endAt <= input.startAt || input.endAt > event.endAt) fail(400, "Giờ kết thúc phải sau giờ bắt đầu và nằm trong sự kiện.", "endAt");
  if (!Number.isInteger(input.capacity) || input.capacity < 1 || input.capacity > venue.capacity) {
    fail(400, `Sức chứa phải từ 1 đến ${venue.capacity}.`, "capacity");
  }
  if (previous && input.capacity < previous.confirmed + previous.attended) fail(422, "Sức chứa thấp hơn số người đã giữ chỗ.", "capacity");
  if (sessions.some(s => s.id !== previous?.id && s.venueId === input.venueId &&
    events.some(e => e.id === s.eventId && e.status !== "Cancelled") &&
    input.startAt < s.endAt && input.endAt > s.startAt)) {
    fail(409, "Địa điểm đã có phiên khác trong khung giờ này.", "venueId");
  }
}

export function mockManagement(actor: Actor): ManagementGateway {
  seed();
  const admin = actor.role === "Admin";
  const actorId = mockAccounts().find(user => user.email === actor.email)?.id;
  const own = (event: StoredEvent) => admin || (actor.role === "Organiser" && event.organiserId === actorId);
  const directory = () => [...mockAccounts(), ...directoryFixtures];
  const adminOnly = () => { if (!admin) fail(403, "Bạn không có quyền thực hiện thao tác này."); };
  function eventById(id: number) {
    const event = events.find(item => item.id === id);
    if (!event) fail(404, "Sự kiện không tồn tại hoặc đã bị xóa.");
    if (!own(event)) fail(403, "Bạn không có quyền truy cập sự kiện này.");
    return event;
  }
  function eventDto(item: StoredEvent): Event {
    const { history: _history, staff: _staff, ...event } = item;
    const owner = mockAccounts().find(user => user.id === item.organiserId);
    return { ...event, categoryName: categories.find(cat => cat.id === item.categoryId)?.name ?? "—",
      organiserName: owner?.organization || owner?.fullName || "—" };
  }
  function sessionById(id: number, eventId: number) {
    const session = sessions.find(item => item.id === id && item.eventId === eventId);
    if (!session) fail(404, "Phiên không tồn tại.");
    return session;
  }

  async function execute(command: Command) {
    switch (command.kind) {
      case "createOrganiser": {
        adminOnly();
        const input = command.input;
        validEmail(input.email);
        validateAccount(input, true);
        if (directory().some(user => user.email === input.email)) fail(409, "Email đã được sử dụng.", "email");
        const user = createMockAccount({ email: input.email, fullName: input.fullName, role: "Organiser" }, input.password, input.phone, input.organization);
        if (!user) fail(409, "Email đã được sử dụng.", "email");
        return { id: user.id };
      }
      case "saveCategory":
      case "saveVenue": {
        adminOnly();
        const list = command.kind === "saveCategory" ? categories : venues;
        const input = command.input;
        const max = command.kind === "saveCategory" ? 100 : 150;
        if (!input.name || input.name.length > max) fail(400, `Nhập tên tối đa ${max} ký tự.`, "name");
        if (list.some(item => !item.deleted && item.id !== command.id && normalize(item.name) === normalize(input.name))) {
          fail(409, "Tên đã được sử dụng.", "name");
        }
        if (command.kind === "saveCategory" && command.input.description.length > 500) fail(400, "Mô tả tối đa 500 ký tự.", "description");
        if (command.kind === "saveVenue") {
          const { address, capacity } = command.input;
          if (!address || address.length > 300) fail(400, "Nhập địa chỉ tối đa 300 ký tự.", "address");
          if (!Number.isInteger(capacity) || capacity < 1) fail(400, "Sức chứa phải là số nguyên từ 1 trở lên.", "capacity");
          if (sessions.some(s => s.venueId === command.id && Date.parse(s.startAt) > Date.now() && s.capacity > capacity &&
            events.some(event => event.id === s.eventId && active(event)))) {
            fail(409, "Sức chứa thấp hơn sức chứa của phiên sắp tới.", "capacity");
          }
        }
        if (command.id !== undefined) {
          const existing = list.find(item => item.id === command.id && !item.deleted);
          if (!existing) fail(404, "Bản ghi không còn tồn tại.");
          Object.assign(existing, input);
          return { id: existing.id };
        }
        const id = nextId++;
        if (command.kind === "saveCategory") categories.push({ id, ...command.input });
        else venues.push({ id, ...command.input });
        return { id };
      }
      case "deleteCategory":
      case "deleteVenue": {
        adminOnly();
        const category = command.kind === "deleteCategory";
        const item = (category ? categories : venues).find(entry => entry.id === command.id && !entry.deleted);
        if (!item) fail(404, "Bản ghi không còn tồn tại.");
        const inUse = events.some(e => active(e) && (category ? e.categoryId === item.id :
          sessions.some(s => s.eventId === e.id && s.venueId === item.id)));
        if (inUse) fail(409, category ? "Loại đang được sử dụng." : "Địa điểm đang được sử dụng.");
        item.deleted = true;
        return {};
      }
      case "saveEvent": {
        const previous = command.id === undefined ? undefined : eventById(command.id);
        if (!previous) adminOnly();
        if (previous && !editable(previous)) fail(422, "Trạng thái hiện tại không cho phép sửa sự kiện.");
        const input = { ...command.input };
        if (!admin && previous) input.organiserId = previous.organiserId;
        validateEvent(input, previous);
        if (previous) {
          Object.assign(previous, input);
          return { id: previous.id };
        }
        const id = nextId++;
        const createdAt = new Date().toISOString();
        events.push({ ...input, id, createdAt, status: "Draft", staff: [],
          history: [{ from: null, to: "Draft", at: createdAt, by: actor.fullName, note: "" }] });
        return { id };
      }
      case "deleteEvent": {
        adminOnly();
        const event = eventById(command.id);
        if (event.status !== "Draft") fail(422, "Chỉ được xóa bản nháp.");
        if (sessions.some(s => s.eventId === event.id && s.registrations)) fail(409, "Sự kiện có phiên đã có lượt đăng ký.");
        for (let i = sessions.length - 1; i >= 0; i--) if (sessions[i].eventId === event.id) sessions.splice(i, 1);
        events.splice(events.indexOf(event), 1);
        return {};
      }
      case "transition": {
        const event = eventById(command.id);
        if (!transitions(event).includes(command.status)) fail(422, "Không thể chuyển sang trạng thái này.");
        if (command.status === "Published" && !sessions.some(s => s.eventId === event.id)) fail(422, "Chưa thể công bố vì sự kiện chưa có phiên.");
        if (command.status === "Published" && Date.parse(event.registrationDeadline) <= Date.now()) fail(422, "Hạn đăng ký đã qua.");
        if (command.status === "Completed" && Date.parse(event.endAt) > Date.now()) fail(422, "Sự kiện chưa kết thúc.");
        if (command.status === "Cancelled" && (!command.note || command.note.length > 500)) fail(400, "Nhập lý do hủy tối đa 500 ký tự.", "note");
        event.history.unshift({ from: event.status, to: command.status, at: new Date().toISOString(), by: actor.fullName, note: command.note });
        event.status = command.status;
        if (command.status === "Cancelled") {
          for (const session of sessions.filter(s => s.eventId === event.id)) {
            session.confirmed = 0;
            session.waitlisted = 0;
          }
        }
        return {};
      }
      case "saveSession": {
        const event = eventById(command.eventId);
        if (!editable(event)) fail(422, "Trạng thái hiện tại không cho phép chỉnh sửa phiên.");
        const previous = command.id === undefined ? undefined : sessionById(command.id, event.id);
        validateSession(command.input, event, previous);
        if (previous) {
          const promoted = command.input.capacity > previous.capacity
            ? Math.min(previous.waitlisted, Math.max(0, command.input.capacity - previous.confirmed - previous.attended))
            : 0;
          previous.confirmed += promoted;
          previous.waitlisted -= promoted;
          Object.assign(previous, command.input);
          return { id: previous.id };
        }
        const id = nextId++;
        sessions.push({ ...command.input, id, eventId: event.id, confirmed: 0, waitlisted: 0, attended: 0, registrations: 0, speakerIds: [] });
        return { id };
      }
      case "deleteSession": {
        const event = eventById(command.eventId);
        if (!editable(event)) fail(422, "Trạng thái hiện tại không cho phép xóa phiên.");
        const session = sessionById(command.id, event.id);
        if (session.registrations) fail(409, "Phiên đã có lượt đăng ký.");
        sessions.splice(sessions.indexOf(session), 1);
        return {};
      }
      case "assign":
      case "unassign": {
        const event = eventById(command.eventId);
        const session = command.sessionId === undefined ? null : sessionById(command.sessionId, event.id);
        const ids = session ? session.speakerIds : event.staff;
        const role = session ? "Speaker" : "Staff";
        if (command.kind === "unassign") {
          const index = ids.indexOf(command.id);
          if (index < 0) fail(404, "Chưa có phân công này.");
          ids.splice(index, 1);
          return {};
        }
        const input = command.input;
        validEmail(input.email);
        let user: User | null | undefined = directory().find(item => item.email === input.email);
        if (user && user.role !== role) fail(409, "Email đã thuộc vai trò khác.", "email");
        if (user && !admin && managedAccounts.get(user.id) !== event.organiserId) {
          fail(409, "Tài khoản này thuộc phạm vi quản lý khác.", "email");
        }
        if (user && ids.includes(user.id)) fail(409, "Tài khoản đã được phân công.", "email");
        if (!user) {
          validateAccount(input, false);
          user = createMockAccount({ email: input.email, fullName: input.fullName, role }, input.password, input.phone, input.organization);
          if (!user) fail(409, "Email đã được sử dụng.", "email");
          managedAccounts.set(user.id, event.organiserId);
        }
        ids.push(user.id);
        return { id: user.id };
      }
    }
  }

  return {
    async listEvents(query) {
      const q = normalize(query.get("q") ?? "");
      const matches = events.filter(item => own(item) && includes(item.name, q) &&
        ["categoryId", "organiserId", "status"].every(key =>
          !query.get(key) || String(item[key as "categoryId" | "organiserId" | "status"]) === query.get(key)));
      // Compare Vietnam calendar dates, independently of the server time zone.
      const from = query.get("from"), to = query.get("to");
      const filtered = matches.filter(item => {
        const day = new Date(Date.parse(item.startAt) + 7 * 3_600_000).toISOString().slice(0, 10);
        return (!from || day >= from) && (!to || day <= to);
      });
      return page(sorted(filtered.map(eventDto), query, ["name", "startAt", "createdAt"], "startAt"), query);
    },
    async listUsers(query) {
      adminOnly();
      const q = normalize(query.get("q") ?? "");
      return page(sorted(directory().filter(user => (includes(user.fullName, q) || includes(user.email, q)) &&
        (!query.get("role") || query.get("role") === user.role)), query, ["fullName", "email", "createdAt"], "-createdAt"), query);
    },
    async listCategories() {
      return categories.filter(item => !item.deleted).map(({ deleted: _deleted, ...item }) => ({
        ...item, eventCount: events.filter(e => e.categoryId === item.id).length,
      })).sort((a, b) => a.name.localeCompare(b.name, "vi"));
    },
    async listVenues(query) {
      const q = normalize(query.get("q") ?? "");
      const items = venues.filter(item => !item.deleted && (includes(item.name, q) || includes(item.address, q)) &&
        item.capacity >= (Number(query.get("capacityMin")) || 0));
      return page(sorted(items, query, ["name", "capacity", "address"], "name"), query);
    },
    async organiserOptions() {
      return mockAccounts().filter(item => item.role === "Organiser" && (admin || item.id === actorId));
    },
    async eventDetail(id) {
      const event = eventById(id);
      const users = directory();
      return {
        event: eventDto(event),
        sessions: sessions.filter(item => item.eventId === id).sort((a, b) => a.startAt.localeCompare(b.startAt))
          .map(({ speakerIds, eventId: _eventId, ...item }) => ({
            ...item, venueName: venues.find(venue => venue.id === item.venueId)?.name ?? "—",
            speakers: users.filter(user => speakerIds.includes(user.id)),
          })),
        staff: users.filter(user => event.staff.includes(user.id)), history: [...event.history],
        transitions: transitions(event),
      };
    },
    async assignedSessions() {
      if (!actorId || !["Staff", "Speaker"].includes(actor.role)) return [];
      return sessions.flatMap(session => {
        const event = events.find(item => item.id === session.eventId);
        const assigned = actor.role === "Speaker" ? session.speakerIds.includes(actorId) : event?.staff.includes(actorId);
        if (!event || !assigned) return [];
        const { id, title, startAt, endAt } = session;
        return [{ id, title, startAt, endAt, eventName: event.name }];
      }).sort((a, b) => a.startAt.localeCompare(b.startAt));
    },
    execute,
  };
}
