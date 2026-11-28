"use client";
import { useEffect, useState, useCallback } from "react";
import {
  LayoutDashboard,
  Users,
  Workflow,
  ShieldAlert,
  Settings,
  RefreshCw,
  Plus,
  Search,
  ExternalLink,
  Pause,
  Play,
  LogOut,
  X,
  Check,
  Clock,
  Mail,
  SlidersHorizontal,
} from "lucide-react";
const tabs = [
  ["Overview", LayoutDashboard],
  ["Lead register", Users],
  ["Executions", Workflow],
  ["Error desk", ShieldAlert],
  ["Settings", Settings],
] as const;
const time = (v: string) =>
  v
    ? new Date(v).toLocaleString("en-GB", {
        timeZone: "Asia/Dhaka",
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";
async function request(path: string, body?: unknown) {
  const r = await fetch(path, {
    method: body ? "POST" : "GET",
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data.error || "Request failed");
  return data;
}
export default function Dashboard() {
  const [tab, setTab] = useState("Overview"),
    [data, setData] = useState<any>(null),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false),
    [loading, setLoading] = useState(true),
    [query, setQuery] = useState(""),
    [tier, setTier] = useState("All"),
    [modal, setModal] = useState(false),
    [selected, setSelected] = useState<any>(null);
  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setData(await request("/api/snapshot"));
      setError("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    refresh();
  }, [refresh]);
  useEffect(() => {
    if (!modal && !selected) return;
    const previous = document.activeElement as HTMLElement | null;
    const dialog = document.querySelector<HTMLElement>('[role="dialog"]');
    const selectors = "button:not(:disabled), a[href], input, select, textarea";
    dialog?.querySelector<HTMLElement>(selectors)?.focus();
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setModal(false);
        setSelected(null);
      }
      if (event.key !== "Tab" || !dialog) return;
      const fields = [...dialog.querySelectorAll<HTMLElement>(selectors)];
      const first = fields[0];
      const last = fields[fields.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("keydown", handleKey);
      previous?.focus();
    };
  }, [modal, selected]);
  async function action(path: string, body: unknown, confirmation?: string) {
    if (confirmation && !window.confirm(confirmation)) return false;
    setBusy(true);
    setNotice("");
    try {
      const result = await request(path, body);
      setNotice(result.message || "Change confirmed.");
      await refresh();
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  }
  const leads = data?.leads || [],
    runs = data?.runs || [],
    incidents = data?.incidents || [];
  const filtered = leads.filter(
    (l: any) =>
      (tier === "All" || l.lead_tier === tier) &&
      `${l.full_name} ${l.email} ${l.company_name}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const good = runs.filter((r: any) => r.status === "success").length;
  const leadTable = (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Contact</th>
            <th>Company</th>
            <th>Qualification</th>
            <th>Score</th>
            <th>Received</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {filtered.map((l: any, i: number) => (
            <tr key={l.executionId + "-" + i} onClick={() => setSelected(l)}>
              <td>
                <div className="person">
                  <span className="avatar">{(l.first_name || "?")[0]}</span>
                  <span>
                    <strong>{l.full_name || l.email}</strong>
                    <small>{l.email}</small>
                  </span>
                </div>
              </td>
              <td>{l.company_name || "—"}</td>
              <td>
                <span className={"pill " + (l.lead_tier || "").toLowerCase()}>
                  {l.lead_tier || "Unqualified"}
                </span>
              </td>
              <td>
                <div className="score">
                  <b>{l.lead_score ?? "—"}</b>
                  <span>
                    <i style={{ width: (l.lead_score || 0) + "%" }} />
                  </span>
                </div>
              </td>
              <td className="muted">{time(l.received_at)}</td>
              <td>
                <button
                  className="icon"
                  aria-label="View lead"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelected(l);
                  }}
                >
                  <ExternalLink size={16} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!filtered.length && (
        <div className="empty">
          <Users />
          <h3>{data ? "No matching leads" : "Connect your workspace"}</h3>
          <p>
            {data
              ? "Leads appear as your workflow processes inquiries."
              : "Live records will appear after n8n is connected."}
          </p>
        </div>
      )}
    </div>
  );
  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="wordmark">
          b2b
          <span>
            Advance Lead System<small>B2B OPERATIONS</small>
          </span>
        </div>
        <nav>
          {tabs.map(([label, Icon]) => (
            <button
              key={label}
              onClick={() => setTab(label)}
              className={tab === label ? "active" : ""}
            >
              <Icon size={19} />
              {label}
              {label === "Error desk" && incidents.length > 0 && (
                <b className="nav-count">{incidents.length}</b>
              )}
            </button>
          ))}
        </nav>
        <div className="side-bottom">
          <div className="workspace-tag">
            <span className="avatar">OP</span>
            <div>
              Operator<small>Workspace owner</small>
            </div>
          </div>
          <button
            onClick={async () => {
              await request("/api/logout", {});
              window.location.reload();
            }}
          >
            <LogOut size={16} />
            Sign out
          </button>
        </div>
      </aside>
      <main className="content">
        <header className="topbar">
          <span className="breadcrumb">
            Workspace <span>/</span> {tab}
          </span>
          <div>
            <span className="timezone">Asia/Dhaka</span>
            <button
              className="icon"
              aria-label="Refresh live data"
              disabled={loading}
              onClick={refresh}
            >
              <RefreshCw size={17} className={loading ? "spin" : ""} />
            </button>
          </div>
        </header>
        <div className="page">
          <div className="page-heading">
            <div>
              <p className="eyebrow">LEAD OPERATIONS</p>
              <h1>
                {tab === "Overview" ? "B2B lead operations." : tab}
              </h1>
              <p className="muted">
                {tab === "Overview"
                  ? "Qualification, CRM activity and follow-through."
                  : tab === "Error desk"
                    ? "Find the failure. Understand the context. Take the next step."
                    : tab === "Settings"
                      ? "Set the rhythm of your workspace."
                      : "Your workflow, with the details that matter."}
              </p>
            </div>
            <button className="primary" onClick={() => setModal(true)}>
              <Plus size={18} />
              New lead
            </button>
          </div>
          {error && (
            <div className="banner error" role="alert">
              <ShieldAlert size={18} />
              <span>
                {error}
                {data && " · Previously loaded data is shown."}
              </span>
              <button onClick={refresh}>Try again</button>
            </div>
          )}
          {notice && (
            <div className="banner success" role="status">
              <Check size={18} />
              {notice}
              <button className="icon" onClick={() => setNotice("")}>
                <X size={16} />
              </button>
            </div>
          )}
          {data?.warnings?.map((warning: string) => (
            <div key={warning} className="banner error" role="status">
              {warning}
            </div>
          ))}
          {tab === "Overview" && (
            <>
              <div className="overview-grid">
                <section className="hero">
                  <div className="hero-top">
                    <span className="eyebrow">B2B LEAD AUTOMATION</span>
                    <span className="pill light">
                      {data
                        ? data.main.active
                          ? "Published"
                          : "Paused"
                        : "Connection pending"}
                    </span>
                  </div>
                  <h2>
                    Lead qualification.
                    <br />
                    <em>Connected to your CRM.</em>
                  </h2>
                  <div className="hero-bottom">
                    <span>
                      {data?.main.nodeCount || "—"} nodes <span>·</span> Global
                      error coverage
                    </span>
                    <button
                      disabled={!data || busy}
                      onClick={() =>
                        action(
                          "/api/control",
                          {
                            target: "main",
                            action: data.main.active
                              ? "deactivate"
                              : "activate",
                          },
                          data.main.active
                            ? "Pause lead intake and the daily report schedule?"
                            : "Publish the lead workflow and enable its triggers?",
                        )
                      }
                    >
                      {data?.main.active ? (
                        <Pause size={16} />
                      ) : (
                        <Play size={16} />
                      )}{" "}
                      {data?.main.active
                        ? "Pause workflow"
                        : "Publish workflow"}
                    </button>
                  </div>
                </section>
                <section className="health">
                  <div className="section-heading">
                    <h3>Operational pulse</h3>
                    <Clock size={18} />
                  </div>
                  <div className="pulse-value">
                    {data ? good : "—"}
                    <small>successful runs</small>
                  </div>
                  <div className="run-bars" aria-label="Recent run results">
                    {runs
                      .slice(0, 24)
                      .reverse()
                      .map((r: any) => (
                        <i
                          key={r.id}
                          title={`#${r.id} ${r.status}`}
                          className={r.status === "success" ? "ok" : "fault"}
                        />
                      ))}
                  </div>
                  <p className="muted">
                    {data
                      ? `${runs.length} recent runs sampled`
                      : "Awaiting live execution data"}
                  </p>
                </section>
              </div>
              <div className="stats">
                <div>
                  <span>Qualified leads</span>
                  <strong>{data ? leads.length : "—"}</strong>
                  <small>Recent execution sample</small>
                </div>
                <div>
                  <span>Ready for sales</span>
                  <strong>
                    {data
                      ? leads.filter((l: any) => l.lead_tier === "HOT").length
                      : "—"}
                  </strong>
                  <small>HOT qualification</small>
                </div>
                <div>
                  <span>Needs attention</span>
                  <strong className="copper">
                    {data ? incidents.length : "—"}
                  </strong>
                  <small>Recorded incidents</small>
                </div>
                <div>
                  <span>Daily report</span>
                  <strong>
                    {data
                      ? String(data.settings.reportHour).padStart(2, "0") +
                        ":00"
                      : "—"}
                  </strong>
                  <small>Bangladesh time</small>
                </div>
              </div>
              <section className="panel">
                <div className="section-heading">
                  <div>
                    <h3>Recent relationships</h3>
                    <p>Qualified inquiries from recent executions</p>
                  </div>
                  <button
                    className="text-button"
                    onClick={() => setTab("Lead register")}
                  >
                    View register
                  </button>
                </div>
                {leadTable}
              </section>
              <div className="footer-note">
                {data
                  ? "Updated " +
                    time(data.updatedAt) +
                    " · Up to 30 executions per workflow, details for the latest 20."
                  : "Live data connection required. No sample metrics are displayed."}
              </div>
            </>
          )}
          {tab === "Lead register" && (
            <section className="panel">
              <div className="filters">
                <label className="search">
                  <Search size={17} />
                  <input
                    placeholder="Search name, email or company"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </label>
                <div className="segmented">
                  {["All", "HOT", "WARM", "COLD"].map((t) => (
                    <button
                      className={tier === t ? "selected" : ""}
                      key={t}
                      onClick={() => setTier(t)}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
              {leadTable}
              <p className="footer-note">
                Register shows qualified leads from the 20 most recent
                executions.{" "}
                <a
                  href={data?.links?.leadAuditSheet}
                  target="_blank"
                  rel="noreferrer"
                >
                  Open full audit sheet
                </a>
              </p>
            </section>
          )}
          {tab === "Executions" && (
            <section className="panel">
              <div className="section-heading">
                <h3>Execution journal</h3>
                <span className="muted">Latest runs</span>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Execution</th>
                      <th>Workflow</th>
                      <th>Status</th>
                      <th>Started</th>
                      <th>Mode</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {runs.map((r: any) => (
                      <tr key={r.id}>
                        <td className="mono">#{r.id}</td>
                        <td>
                          {r.workflowId === data.main.id
                            ? "Lead automation"
                            : "Global error handler"}
                        </td>
                        <td>
                          <span
                            className={
                              "pill " +
                              (r.status === "success" ? "warm" : "hot")
                            }
                          >
                            {r.status}
                          </span>
                        </td>
                        <td>{time(r.startedAt)}</td>
                        <td>{r.mode}</td>
                        <td>
                          <a
                            className="icon"
                            aria-label="Inspect execution in n8n"
                            target="_blank"
                            rel="noreferrer"
                            href={`${data.links.n8nBase}/workflow/${r.workflowId}/executions/${r.id}`}
                          >
                            <ExternalLink size={17} />
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {!runs.length && (
                <div className="empty">
                  <Workflow />
                  <h3>No execution data available</h3>
                </div>
              )}
            </section>
          )}
          {tab === "Error desk" && (
            <>
              <section className="error-control">
                <div>
                  <ShieldAlert size={26} />
                  <h3>Global error coverage</h3>
                  <p>
                    {data?.errors.active
                      ? "Published and listening for uncaught failures"
                      : "Handler status unavailable or paused"}
                  </p>
                </div>
                <button
                  disabled={!data || busy}
                  className="secondary"
                  onClick={() =>
                    action(
                      "/api/control",
                      {
                        target: "errors",
                        action: data.errors.active ? "deactivate" : "activate",
                      },
                      "Change global error handler availability? Pausing it stops automatic uncaught-failure alerts.",
                    )
                  }
                >
                  {data?.errors.active ? "Pause handler" : "Publish handler"}
                </button>
              </section>
              <section className="panel">
                <div className="section-heading">
                  <h3>Incident journal</h3>
                  <a
                    target="_blank"
                    rel="noreferrer"
                    href={data?.links?.errorAuditSheet}
                  >
                    Full error log
                  </a>
                </div>
                {incidents.map((e: any, i: number) => (
                  <article className="incident" key={i}>
                    <ShieldAlert size={20} />
                    <div>
                      <h4>{e.failed_node}</h4>
                      <p>{e.error_message}</p>
                      <small>
                        {time(e.timestamp)} · Execution {e.execution_id}
                      </small>
                    </div>
                    <a
                      className="secondary"
                      target="_blank"
                      rel="noreferrer"
                      href={`${data.links.n8nBase}/workflow/${e.handlerWorkflowId}/executions/${e.handlerExecutionId}`}
                    >
                      Inspect
                    </a>
                  </article>
                ))}
                {!incidents.length && (
                  <div className="empty">
                    <Check />
                    <h3>
                      {data
                        ? "No incidents in this sample"
                        : "Awaiting incident data"}
                    </h3>
                  </div>
                )}
              </section>
              <p className="footer-note">
                Handled node errors and global failures appear here when their
                execution details are available. Retrying an execution can
                repeat external actions; inspect it in n8n first.
              </p>
            </>
          )}
          {tab === "Settings" && (
            <div className="settings-grid">
              <section className="panel form-panel">
                <h3>Workflow preferences</h3>
                <p className="muted">
                  Saving briefly pauses and republishes an active workflow.
                </p>
                {data && (
                  <form
                    key={data.updatedAt}
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const f = new FormData(e.currentTarget);
                      await action(
                        "/api/settings",
                        {
                          scope: "main",
                          email: f.get("email"),
                          slackChannel: f.get("slackChannel"),
                          bookingUrl: f.get("bookingUrl"),
                          reportHour: Number(f.get("reportHour")),
                        },
                        "Save these settings and republish the workflow?",
                      );
                    }}
                  >
                    <label>
                      Sales & report recipient
                      <input
                        type="email"
                        name="email"
                        required
                        defaultValue={data.settings.email}
                      />
                    </label>
                    <label>
                      Sales Slack channel ID
                      <input
                        name="slackChannel"
                        required
                        defaultValue={data.settings.slackChannel}
                      />
                    </label>
                    <label>
                      Calendly booking link
                      <input
                        type="url"
                        name="bookingUrl"
                        required
                        defaultValue={data.settings.bookingUrl}
                      />
                    </label>
                    <label>
                      Daily report hour · Asia/Dhaka
                      <select
                        name="reportHour"
                        defaultValue={data.settings.reportHour}
                      >
                        {Array.from({ length: 24 }, (_, i) => (
                          <option key={i} value={i}>
                            {String(i).padStart(2, "0")}:00
                          </option>
                        ))}
                      </select>
                    </label>
                    <button className="primary" disabled={busy}>
                      Save & apply
                    </button>
                  </form>
                )}
              </section>
              <section className="panel form-panel">
                <h3>Global alert destinations</h3>
                <p className="muted">
                  Choose which channels receive uncaught-failure alerts.
                </p>
                {data && (
                  <form
                    key={data.updatedAt}
                    onSubmit={(e) => {
                      e.preventDefault();
                      const f = new FormData(e.currentTarget);
                      action(
                        "/api/settings",
                        {
                          scope: "alerts",
                          globalEmail: f.get("globalEmail"),
                          globalSlackChannel: f.get("globalSlackChannel"),
                          alerts: {
                            email: f.has("email"),
                            slack: f.has("slack"),
                            sheet: f.has("sheet"),
                          },
                        },
                        "Apply global alert destination settings?",
                      );
                    }}
                  >
                    <label>
                      Global alert recipient
                      <input
                        type="email"
                        name="globalEmail"
                        required
                        defaultValue={data.settings.globalEmail}
                      />
                    </label>
                    <label>
                      Global Slack channel ID
                      <input
                        name="globalSlackChannel"
                        required
                        defaultValue={data.settings.globalSlackChannel}
                      />
                    </label>
                    {["email", "slack", "sheet"].map((k) => (
                      <label className="toggle-row" key={k}>
                        <span>
                          {k === "sheet"
                            ? "Error audit sheet"
                            : k === "email"
                              ? "Email notification"
                              : "Slack notification"}
                        </span>
                        <input
                          type="checkbox"
                          name={k}
                          defaultChecked={data.settings.alerts[k]}
                        />
                      </label>
                    ))}
                    <button className="secondary" disabled={busy}>
                      Apply alert settings
                    </button>
                  </form>
                )}
                <div className="settings-note">
                  <SlidersHorizontal size={20} />
                  <p>
                    Credentials, node-level configuration and execution replay
                    are available in your n8n editor.
                  </p>
                  <a
                    href={`${data?.links?.n8nBase}/workflow/${data?.links?.mainWorkflowId}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Open workflow editor
                  </a>
                </div>
              </section>
            </div>
          )}
        </div>
      </main>
      {modal && (
        <div className="overlay" onClick={() => setModal(false)}>
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="lead-title"
            className="modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="section-heading">
              <div>
                <p className="eyebrow">LEAD INTAKE</p>
                <h2 id="lead-title">Start a conversation.</h2>
              </div>
              <button
                className="icon"
                aria-label="Close"
                onClick={() => setModal(false)}
              >
                <X />
              </button>
            </div>
            <p className="muted">
              Submitting runs your published workflow and may send emails or
              create CRM records.
            </p>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const f = Object.fromEntries(new FormData(e.currentTarget));
                if (
                  await action(
                    "/api/leads",
                    f,
                    "Submit this lead to the live automation?",
                  )
                )
                  setModal(false);
              }}
            >
              <div className="form-grid">
                {[
                  ["first_name", "First name"],
                  ["last_name", "Last name"],
                  ["email", "Email"],
                  ["company_name", "Company"],
                  ["job_title", "Job title"],
                  ["company_website", "Website"],
                  ["phone", "Phone"],
                  ["budget", "Budget"],
                  ["timeline", "Timeline"],
                  ["service_needed", "Service needed"],
                ].map(([name, label]) => (
                  <label key={name}>
                    {label}
                    <input
                      name={name}
                      type={name === "email" ? "email" : "text"}
                      required={["first_name", "email"].includes(name)}
                    />
                  </label>
                ))}
              </div>
              <label>
                Notes
                <textarea name="notes" rows={3} />
              </label>
              <button className="primary" disabled={busy}>
                {busy ? "Submitting…" : "Submit lead"}
              </button>
            </form>
          </section>
        </div>
      )}
      {selected && (
        <div className="overlay" onClick={() => setSelected(null)}>
          <section
            className="modal detail"
            role="dialog"
            aria-modal="true"
            aria-labelledby="detail-name"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="section-heading">
              <span className={"pill " + selected.lead_tier?.toLowerCase()}>
                {selected.lead_tier}
              </span>
              <button
                className="icon"
                aria-label="Close"
                onClick={() => setSelected(null)}
              >
                <X />
              </button>
            </div>
            <h2 id="detail-name">{selected.full_name}</h2>
            <p>{selected.company_name}</p>
            <div className="detail-score">
              {selected.lead_score}
              <small>/100</small>
            </div>
            <h4>Qualification rationale</h4>
            <p>{selected.qualification_reason || "No rationale recorded."}</p>
            <h4>Recommended next step</h4>
            <p>{selected.recommended_action || "Review lead in CRM."}</p>
            <a href={"mailto:" + selected.email} className="secondary">
              <Mail size={17} />
              {selected.email}
            </a>
            <a
              target="_blank"
              rel="noreferrer"
              className="text-button"
              href={`${data?.links?.n8nBase}/workflow/${data?.links?.mainWorkflowId}/executions/${selected.executionId}`}
            >
              View execution
            </a>
          </section>
        </div>
      )}
    </div>
  );
}
