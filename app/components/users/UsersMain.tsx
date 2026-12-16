import { useState } from "react";
import { useSearchParams } from "react-router";
import { roleHome } from "../../auth/auth";
import common from "../../i18n/messages/common";
import management from "../../i18n/messages/management";
import publicText from "../../i18n/messages/public";
import { useT } from "../../i18n/useT";
import { displayDate } from "../../management/contracts";
import { AccountFields, ActionDialog, FilterBar, PageHeading, Pagination, SortLink, Table } from "../sharedcomponents/ManagementUI";
import type { Route } from "../../routes/+types/management-users";

export default function UsersMain({ loaderData }: Pick<Route.ComponentProps, "loaderData">) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [params] = useSearchParams();
  const t = useT(management);
  const c = useT(common);
  const p = useT(publicText);
  return <>
    <PageHeading title={c.users} description={t.usersIntro}
      action={<button className="mg-btn mg-primary" type="button" onClick={() => setOpen(true)}>{t.createOrganiserButton}</button>} />
    {message && <p className="mg-success" role="status">{message}</p>}
    <FilterBar>
      <input name="q" defaultValue={params.get("q") ?? ""} aria-label={t.userSearchLabel} placeholder={t.userSearchPlaceholder} />
      <select name="role" defaultValue={params.get("role") ?? ""} aria-label={t.role}>
        <option value="">{t.allRoles}</option>{Object.keys(roleHome).map(role => <option key={role}>{role}</option>)}
      </select>
    </FilterBar>
    <Table headers={[<SortLink field="fullName" defaultSort="-createdAt">{t.fullName}</SortLink>,
      <SortLink field="email" defaultSort="-createdAt">{p.email}</SortLink>, t.role, t.organisation, t.phoneShort, t.activation,
      <SortLink field="createdAt" defaultSort="-createdAt">{t.createdAt}</SortLink>]}
      empty={t.noMatchingUsers}>
      {loaderData.items.length ? loaderData.items.map(user => <tr key={user.id}>
        {/* FR-AD-01: an account may hold several roles; isActivated = false is an inactive account (A4). */}
        <td><strong>{user.fullName}</strong></td><td>{user.email}</td><td>{(user.roles ?? [user.role]).join(", ")}</td>
        <td>{user.organization || "—"}</td><td>{user.phone || "—"}</td>
        <td>{user.isActivated === undefined ? "—" : user.isActivated ? t.activated : t.notActivated}</td>
        <td>{displayDate(user.createdAt)}</td>
      </tr>) : null}
    </Table>
    <Pagination page={loaderData} noun={t.usersNoun} />
    {open && <ActionDialog title={t.createOrganiser} submit={t.createOrganiser} intent="createOrganiser"
      close={() => setOpen(false)} onSuccess={value => setMessage(value ?? "")}>
      {fields => <AccountFields organiser fields={fields} />}
    </ActionDialog>}
  </>;
}
