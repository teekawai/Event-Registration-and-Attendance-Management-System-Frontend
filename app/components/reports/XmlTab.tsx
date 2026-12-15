import { useEffect, useRef, useState } from "react";
import { Link, useFetcher } from "react-router";
import xml from "../../i18n/messages/xml";
import { useLang } from "../../i18n/useT";
import { statusLabels, type Status } from "../../management/contracts";
import { canImportXml, maxXmlBytes, type XmlResult } from "../../reports/contracts";
import { reportFormats } from "../../reports/format";
import DownloadButtons from "./DownloadButtons";
import "../../assets/reports.css";

export default function XmlTab({ event }: { event: { id: number; name: string; status: Status } }) {
  const lang = useLang();
  const t = xml[lang];
  const fetcher = useFetcher<XmlResult | { uncertain?: boolean; message: string }>();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File>();
  const valid = !!file && /\.xml$/i.test(file.name) && file.size > 0 && file.size <= maxXmlBytes;
  const busy = fetcher.state !== "idle";
  const result = fetcher.data;
  const error = result && "stage" in result ? result : undefined;
  const uncertain = result && "uncertain" in result && result.uncertain;
  const success = result && "imported" in result ? result : undefined;
  const permitted = canImportXml(event.status);
  const codes = success?.activationCodes ?? [];
  const [copy, setCopy] = useState<"idle" | "done" | "failed">("idle");
  // Activation codes are shown once (BR-08, FR-OR-14 bước 5) and live only in this component's state.
  const codesShown = codes.length > 0;
  useEffect(() => {
    if (!codesShown) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [codesShown]);
  const discardCodes = () => !codesShown || window.confirm(t.discardCodes);
  async function copyCodes() {
    const text = codes.map((item) => [item.email, item.activationCode].join("\t")).join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopy("done");
    } catch {
      setCopy("failed");
    }
  }
  return (
    <section>
      <h2>{t.heading}</h2>
      <p className="mg-hint">
        {event.name} · {statusLabels[lang][event.status]}
      </p>
      <div className="rp-xml">
        <section className="mg-card rp-stack">
          <h2>{t.exportHeading}</h2>
          <p>{t.exportIntro}</p>
          <DownloadButtons
            links={[
              {
                label: t.exportHeading,
                href: "/report-files/registrations?eventId=" + event.id,
              },
            ]}
            errorText={t.exportError}
          />
        </section>
        <section className="mg-card rp-stack">
          <h2>{t.importHeading}</h2>
          <DownloadButtons
            links={[{ label: t.downloadXsd, href: "/report-files/schema" }]}
            errorText={t.xsdError}
          />
          <p>{t.importRules}</p>
          {!permitted && <p className="mg-hint">{t.notPermitted}</p>}
          <fetcher.Form
            method="post"
            encType="multipart/form-data"
            action={"/report-import/" + event.id}
            className="rp-stack"
            onSubmit={(e) => {
              if (!permitted || !valid || busy || uncertain || success) e.preventDefault();
            }}
          >
            <label className="mg-field">
              <span>{t.fileLabel}</span>
              <input
                ref={input}
                name="file"
                type="file"
                accept=".xml,text/xml,application/xml"
                disabled={busy || !!uncertain}
                onChange={(e) => {
                  if (!discardCodes()) {
                    // Put the previous file back so the field still matches the result on screen.
                    const keep = new DataTransfer();
                    if (file) keep.items.add(file);
                    e.target.files = keep.files;
                    return;
                  }
                  setFile(e.target.files?.[0]);
                  setCopy("idle");
                  fetcher.reset();
                }}
              />
            </label>
            {file && (
              <div className="mg-row-actions">
                <span>
                  {file.name} · {t.fileSize(reportFormats(lang).number.format(file.size))}
                </span>
                <button
                  className="mg-btn"
                  disabled={busy || !!uncertain}
                  type="button"
                  onClick={() => {
                    if (!discardCodes()) return;
                    if (input.current) input.current.value = "";
                    setFile(undefined);
                    setCopy("idle");
                    fetcher.reset();
                  }}
                >
                  {t.removeFile}
                </button>
              </div>
            )}
            {file && !valid && (
              <p className="mg-error" role="alert">
                {t.chooseXml}
              </p>
            )}
            <div>
              <button
                className="mg-btn mg-primary"
                type="submit"
                disabled={!permitted || !valid || busy || !!uncertain || !!success}
              >
                {busy ? t.checking : t.importButton}
              </button>
            </div>
          </fetcher.Form>
        </section>
      </div>
      {result && "message" in result && (
        <p className="mg-error" role="alert">
          {result.message}
        </p>
      )}
      {uncertain && (
        <Link reloadDocument className="mg-btn" to="?tab=registrations">
          {t.reloadAndCheck}
        </Link>
      )}
      {success && (
        <section className="mg-card rp-stack" role="status">
          <h2>{t.imported(success.imported)}</h2>
          <p>{t.createdAccounts(success.createdAccounts)}</p>
          {codesShown && (
            <>
              <p>{t.codesNote}</p>
              <div className="mg-table" role="region" tabIndex={0} aria-label={t.codesRegion}>
                <table>
                  <thead>
                    <tr>
                      <th scope="col">{t.colEmail}</th>
                      <th scope="col">{t.colActivationCode}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {codes.map((item) => (
                      <tr key={item.email}>
                        <td>{item.email}</td>
                        <td>
                          <code>{item.activationCode}</code>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mg-row-actions">
                <button className="mg-btn" type="button" onClick={copyCodes}>
                  {t.copyCodes}
                </button>
                {copy === "done" && <span role="status">{t.copied}</span>}
                {copy === "failed" && (
                  <span className="mg-error" role="alert">
                    {t.copyFailed}
                  </span>
                )}
              </div>
            </>
          )}
          <Link
            className="mg-link"
            to="?tab=registrations"
            onClick={(e) => {
              if (!discardCodes()) e.preventDefault();
            }}
          >
            {t.viewRegistrations}
          </Link>
        </section>
      )}
      {error && (
        <section className="mg-card rp-stack" role="alert">
          <h2>{error.stage === "Schema" ? t.schemaErrors : t.businessErrors}</h2>
          <p>{t.rejected}</p>
          <div className="mg-table rp-errors">
            <table>
              <thead>
                <tr>
                  <th>{t.colLine}</th>
                  <th>{t.colColumn}</th>
                  <th>{t.colField}</th>
                  <th>{t.colMessage}</th>
                </tr>
              </thead>
              <tbody>
                {error.errors.map((item, index) => (
                  <tr key={index}>
                    <td>{item.line || t.wholeFile}</td>
                    <td>{item.column || "—"}</td>
                    <td>{item.field}</td>
                    <td>{item.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </section>
  );
}
