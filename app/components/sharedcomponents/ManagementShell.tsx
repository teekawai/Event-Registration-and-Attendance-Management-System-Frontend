import { useRef, type ReactNode } from "react";
import { Form, Link, NavLink, useNavigation } from "react-router";
import common from "../../i18n/messages/common";
import { useT } from "../../i18n/useT";
import LanguageSwitch from "./LanguageSwitch";

export type ShellEntry = readonly [to: string, label: string, icon: string];

// Sidebar ≥ 1200px, 72px rail with tooltips 768–1199px, drawer < 768px (Admin design spec).
export default function ManagementShell({
  home,
  entries,
  navLabel,
  drawerLabel,
  account,
  children,
}: {
  home: string;
  entries: readonly ShellEntry[];
  navLabel: string;
  drawerLabel: string;
  account: { name: string; initials: string; role?: string };
  children: ReactNode;
}) {
  const t = useT(common);
  const drawer = useRef<HTMLDialogElement>(null);
  const busy = useNavigation().state === "loading";
  function menu(drawerMode = false) {
    const close = drawerMode ? () => drawer.current?.close() : undefined;
    return (
      <>
        <Link to={home} className="mg-brand" onClick={close}>
          <span aria-hidden="true">S</span>
          <b>SEvent</b>
        </Link>
        <nav className="mg-nav" aria-label={navLabel}>
          {entries.map(([to, label, icon]) => (
            <NavLink key={to} to={to} aria-label={label} title={label} onClick={close}>
              <i className={"mg-icon mg-icon-" + icon} aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="mg-account">
          <span className="mg-avatar" aria-hidden="true">
            {account.initials}
          </span>
          <div>
            <strong>{account.name}</strong>
            {account.role && <small>{account.role}</small>}
            <LanguageSwitch />
            <Form method="post" action="/logout">
              <button type="submit">{t.logout}</button>
            </Form>
          </div>
        </div>
      </>
    );
  }
  return (
    <div className="mg-shell">
      <a className="mg-skip" href="#mg-main">
        {t.skipToContent}
      </a>
      <aside className="mg-sidebar">
        <button
          type="button"
          className="mg-open"
          aria-label={t.openMenu}
          onClick={() => drawer.current?.showModal()}
        >
          ☰
        </button>
        {menu()}
      </aside>
      <header className="mg-mobile">
        <button type="button" aria-label={t.openMenu} onClick={() => drawer.current?.showModal()}>
          ☰
        </button>
        <b>SEvent</b>
        <LanguageSwitch />
      </header>
      <dialog
        ref={drawer}
        className="mg-drawer"
        aria-label={drawerLabel}
        onClick={(event) => {
          if (event.target === event.currentTarget) drawer.current?.close();
        }}
      >
        <div className="mg-drawer-inner">
          <button
            type="button"
            className="mg-close"
            aria-label={t.closeMenu}
            onClick={() => drawer.current?.close()}
          >
            ×
          </button>
          {menu(true)}
        </div>
      </dialog>
      <main id="mg-main" tabIndex={-1} className="mg-main" aria-busy={busy}>
        {children}
      </main>
    </div>
  );
}
