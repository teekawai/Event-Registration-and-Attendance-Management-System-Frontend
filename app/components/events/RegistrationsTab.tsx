import { Form, Link, useNavigate, useRevalidator, useSearchParams } from "react-router";
import type { Session } from "../../management/contracts";
import { registrationStatuses } from "../../registration/contracts";
import { vnDayClock } from "../../registration/format";
import type { Route } from "../../routes/+types/management-event-detail";
import { Pagination, SortLink, Table } from "../sharedcomponents/ManagementUI";
import RegistrationBadge from "../sharedcomponents/RegistrationBadge";
import RefreshButton from "../sharedcomponents/RefreshButton";
import RegistrationDrawer from "../sharedcomponents/RegistrationDrawer";

type TabData = Route.ComponentProps["loaderData"]["registrations"];

// Organiser/Admin "Đăng ký" tab (FR-OR-06/07/08). Session, view, filters, page and the open
// registration all live in the URL; the waitlist order always comes from the gateway.
export default function RegistrationsTab({
  sessions,
  data,
}: {
  sessions: Session[];
  data: TabData;
}) {
  const [search] = useSearchParams();
  const navigate = useNavigate();
  const { revalidate } = useRevalidator();
  const href = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(search);
    for (const [key, value] of Object.entries(changes)) {
      if (value === null) next.delete(key);
      else next.set(key, value);
    }
    return "?" + next;
  };
  if (!data) return <section className="mg-card">Sự kiện chưa có phiên.</section>;

  const open = (id: number) => navigate(href({ reg: String(id) }), { preventScrollReset: true });
  const code = (id: number, value: string) => (
    <Link
      className="mg-link mg-code"
      to={href({ reg: String(id) })}
      preventScrollReset
      data-reg={id}
    >
      {value}
    </Link>
  );
  const filtered = search.has("q") || search.has("status");
  // Hidden fields keep the tab, session and list context when the filter form submits.
  const keep = ["tab", "session", "list", "sort"].flatMap((key) =>
    search.has(key) ? [<input key={key} type="hidden" name={key} value={search.get(key)!} />] : [],
  );

  return (
    <>
      <div className="mg-reg-session">
        <label htmlFor="mg-reg-session">Phiên</label>
        <select
          id="mg-reg-session"
          value={data.sessionId}
          onChange={(event) =>
            navigate(href({ session: event.target.value, page: null, reg: null }), {
              preventScrollReset: true,
            })
          }
        >
          {sessions.map((session) => (
            <option key={session.id} value={session.id}>
              {session.title}
            </option>
          ))}
        </select>
      </div>
      <div className="mg-reg-toolbar">
        <nav className="mg-pills" aria-label="Chế độ xem lượt đăng ký">
          <Link
            to={href({ view: null, page: null, reg: null })}
            preventScrollReset
            aria-current={data.view === "all" ? "page" : undefined}
          >
            Tất cả lượt
          </Link>
          <Link
            to={href({ view: "waitlist", page: null, reg: null })}
            preventScrollReset
            aria-current={data.view === "waitlist" ? "page" : undefined}
          >
            Danh sách chờ
          </Link>
        </nav>
        <RefreshButton />
      </div>

      {data.view === "all" && (
        <Form
          className="mg-filters"
          method="get"
          preventScrollReset
          key={search.toString()}
          aria-label="Bộ lọc lượt đăng ký"
          onChange={(event) => {
            if (event.target instanceof HTMLSelectElement) event.currentTarget.requestSubmit();
          }}
        >
          {keep}
          <input
            name="q"
            className="mg-reg-search"
            defaultValue={search.get("q") ?? ""}
            aria-label="Họ tên, email hoặc mã"
            placeholder="Tìm theo họ tên, email hoặc mã"
          />
          <select name="status" defaultValue={search.get("status") ?? ""} aria-label="Trạng thái">
            <option value="">Trạng thái</option>
            {Object.entries(registrationStatuses).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          {filtered && (
            <Link className="mg-link" to={href({ q: null, status: null, page: null })}>
              Xóa bộ lọc
            </Link>
          )}
        </Form>
      )}
      {data.error ? (
        <section className="mg-card mg-tab-error" role="alert">
          <p>Không thể tải danh sách. {data.error}</p>
          <button type="button" className="mg-btn" onClick={() => void revalidate()}>
            Thử lại
          </button>
        </section>
      ) : data.page ? (
        <>
          <Table
            headers={[
              "Mã",
              <SortLink field="fullName" defaultSort="registeredAt">
                Họ tên
              </SortLink>,
              "Email",
              "Trạng thái",
              <SortLink field="registeredAt" defaultSort="registeredAt">
                Đăng ký lúc
              </SortLink>,
              <SortLink field="checkInAt" defaultSort="registeredAt">
                Check-in
              </SortLink>,
            ]}
            empty={filtered ? "Không có lượt đăng ký phù hợp." : "Phiên chưa có lượt đăng ký."}
          >
            {data.page.items.length
              ? data.page.items.map((item) => (
                  <tr
                    key={item.id}
                    className="mg-clickable"
                    onClick={(event) => {
                      if (!(event.target instanceof HTMLAnchorElement)) open(item.id);
                    }}
                  >
                    <td>{code(item.id, item.code)}</td>
                    <td>{item.fullName}</td>
                    <td>{item.email}</td>
                    <td>
                      <RegistrationBadge
                        status={item.status}
                        position={item.waitlistPosition}
                        short
                      />
                    </td>
                    <td>{vnDayClock(item.registeredAt)}</td>
                    <td>{item.checkInAt ? vnDayClock(item.checkInAt) : "—"}</td>
                  </tr>
                ))
              : null}
          </Table>
          <Pagination page={data.page} noun="lượt đăng ký" />
        </>
      ) : (
        <Table
          headers={["Vị trí", "Người đăng ký", "Mã đăng ký", "Đăng ký lúc"]}
          empty="Danh sách chờ trống"
        >
          {data.waitlist?.length
            ? data.waitlist.map((item) => (
                <tr key={item.id}>
                  <td>
                    <strong className="mg-position">{item.waitlistPosition}</strong>
                  </td>
                  <td>{item.fullName}</td>
                  <td>{code(item.id, item.code)}</td>
                  <td>{vnDayClock(item.registeredAt)}</td>
                </tr>
              ))
            : null}
        </Table>
      )}
      {data.drawer && <RegistrationDrawer data={data.drawer} closeHref={href({ reg: null })} />}
    </>
  );
}
