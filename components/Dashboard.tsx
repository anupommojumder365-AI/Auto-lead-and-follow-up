"use client";
import { useEffect, useState, useCallback } from "react";
import Operations from './Operations';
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
  ["Prospects", Search],
  ["Pipeline", Users],
  ["Email approvals", Mail],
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
    [selected, setSelected] = useState<any>(null),
    [contact, setContact] = useState(''),
    [recipient, setRecipient] = useState(''),
    [subject, setSubject] = useState(''),
    [message, setMessage] = useState(''),
    [suppressionEmail, setSuppressionEmail] = useState(''),
    [suppressionReason, setSuppressionReason] = useState('');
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
    const timer = window.setInterval(refresh, 15000);
    return () => window.clearInterval(timer);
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
  const searchRuns = data?.searchRuns || [];
  // A different search may finish while another one is still running.
  const activeSearch = searchRuns.find((r: any) => r.status === 'running' && Date.now() - new Date(r.started_at).getTime() < 600000);
  const latestSearch = activeSearch || searchRuns[0];
  const searchRunning = Boolean(activeSearch);
  const contacts = [
    ...leads.map((l: any) => ({ id: `lead:${l.lead_id}`, kind:'lead', key:l.lead_id, name:l.full_name || l.company_name || l.email, email:l.email || '' })),
    ...(data?.prospects || []).map((p: any) => ({ id:`prospect:${p.prospect_key}`, kind:'prospect', key:p.prospect_key, name:p.business_name, email:p.email || '' })),
  ];
  const filtered = leads.filter(
    (l: any) =>
      (tier === "All" || l.lead_tier === tier) &&
      `${l.full_name} ${l.email} ${l.company_name}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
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
            <div>
              <button className="secondary" onClick={() => setModal(true)}><Plus size={18} /> Manual lead</button>{' '}
              <button className="primary" onClick={() => setTab('Prospects')}><Search size={18} /> Find new leads</button>
            </div>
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
              <section className="panel activity-panel">
                <div className="section-heading"><div><h3>Today’s activity</h3><p>Updates every 15 seconds · Bangladesh time{data?.updatedAt ? ` · Last updated ${time(data.updatedAt)}` : ''}</p></div><span className="activity-live">{error ? '● CONNECTION ISSUE' : data ? '● LIVE' : '● CONNECTING'}</span></div>
                <div className="activity-totals"><div><strong>{data?.activity?.leads ?? '—'}</strong><span>Qualified leads recorded</span></div><div><strong>{data?.activity?.prospects ?? '—'}</strong><span>New prospects saved</span></div></div>
                {data?.activity?.bins && <div className="activity-chart" aria-label="Hourly qualified leads and new prospects today">{data.activity.bins.map((b:any) => { const max = Math.max(1, ...data.activity.bins.map((x:any) => Math.max(x.leads, x.prospects))); return <div className="activity-hour" key={b.hour} title={`${String(b.hour).padStart(2,'0')}:00 — ${b.leads} leads, ${b.prospects} prospects`}><div className="activity-bars"><i style={{height:`${b.leads/max*100}%`}} /><i style={{height:`${b.prospects/max*100}%`}} /></div><small>{b.hour % 4 === 0 ? String(b.hour).padStart(2,'0') : ''}</small></div>; })}</div>}
                <div className="activity-legend"><span>● Qualified leads</span><span>● New prospects</span><small>Counts use audit records and first saved prospect timestamps.</small></div>
              </section>
              <div className="overview-grid">
                <section className="hero">
                  <div className="hero-top">
                    <span className="eyebrow">B2B LEAD AUTOMATION</span>
                    <span className="pill light">
                      {data
                        ? data.main.active
                          ? "Enabled"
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
                            : "Enable lead processing and daily reports?",
                        )
                      }
                    >
                      {data?.main.active ? (
                        <Pause size={16} />
                      ) : (
                        <Play size={16} />
                      )}{" "}
                      {data?.main.active
                        ? "Pause automation"
                        : "Enable automation"}
                    </button>
                  </div>
                </section>
                <section className="health">
                  <div className="section-heading">
                    <h3>Operational pulse</h3>
                    <Clock size={18} />
                  </div>
                  <div className="pulse-value">
                    {data ? incidents.length : "—"}
                    <small>recent incidents</small>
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
                      ? "Based on the error audit sheet"
                      : "Awaiting live audit data"}
                  </p>
                </section>
              </div>
              <div className="stats">
                <div>
                  <span>Qualified leads</span>
                  <strong>{data ? leads.length : "—"}</strong>
                  <small>Recent audit records</small>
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
          {tab === "Prospects" && (
            <>
              <section className="panel form-panel">
                <div className="section-heading"><div><h3>Find new businesses</h3><p>Search Google Maps via Apify; OpenStreetMap is used as a fallback if Apify fails. Apify runs may incur charges.</p></div></div>
                <form onSubmit={async (e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  await action('/api/search', {industry:f.get('industry'), location:f.get('location'), limit:Number(f.get('limit'))}, 'Start this Apify search? It may use credits.');
                }}>
                  <div className="form-grid">
                    <label>Industry or business type<input name="industry" placeholder="Dental clinic, real estate, online store…" maxLength={80} required /></label>
                    <label>Location<input name="location" placeholder="Dhaka, Bangladesh" defaultValue="Dhaka, Bangladesh" maxLength={100} required /></label>
                    <label>Maximum results<select name="limit" defaultValue="20"><option value="5">5</option><option value="10">10</option><option value="20">20</option></select></label>
                  </div>
                  <button className="primary" disabled={busy || searchRunning || !data?.main?.active}><Search size={16} /> {busy ? 'Starting…' : searchRunning ? 'Search in progress' : 'Start lead search'}</button>
                </form>
                {latestSearch && <div className={'search-status ' + (searchRunning ? 'is-running' : '')} role="status" aria-live="polite"><span className="search-indicator" /> <div><strong>{searchRunning ? (latestSearch.phase || 'Searching for prospects…') : latestSearch.status === 'completed' ? 'Search completed' : latestSearch.status === 'failed' ? 'Search failed' : 'Search status unconfirmed'}</strong><small>{latestSearch.industry} · {latestSearch.location} · Started {time(latestSearch.started_at)}{latestSearch.finished_at ? ` · Finished ${time(latestSearch.finished_at)}` : ''}</small></div></div>}
                {latestSearch && <p className="footer-note">{latestSearch.found_count == null ? 'Counts are unavailable for this older search.' : `${latestSearch.found_count} found · ${latestSearch.new_count} new · ${latestSearch.duplicate_count} already saved or repeated in this result.`} Counts compare prospect keys at processing time.</p>}
                <p className="footer-note">Status refreshes automatically. An unconfirmed status means the result could not be verified; check n8n. New businesses with a usable website domain may be added to HubSpot with a follow-up review task. No email is sent without approval.</p>
              </section>
              <section className="panel">
                <div className="section-heading"><div><h3>Discovered prospects</h3><p>Latest 100 saved businesses</p></div><button className="secondary" onClick={refresh} disabled={loading}><RefreshCw size={16} /> Refresh</button></div>
                <div className="table-wrap"><table><thead><tr><th>Business</th><th>Industry / location</th><th>Contact</th><th>Source</th><th>Found</th></tr></thead><tbody>
                  {(data?.prospects || []).map((p: any) => <tr key={p.prospect_key}><td><strong>{p.business_name}</strong><small>{p.website || 'No website listed'}</small></td><td>{p.industry}<br /><small>{p.location}</small></td><td>{p.email || p.phone || 'Not available'}</td><td>{p.source_name || 'Source'}<br />{typeof p.source_url === 'string' && /^https:\/\//i.test(p.source_url) ? <a href={p.source_url} target="_blank" rel="noreferrer">View source</a> : '—'}</td><td>{time(p.discovered_at)}</td></tr>)}
                </tbody></table></div>
                {!data?.prospects?.length && <div className="empty"><Search /><h3>No prospects yet</h3><p>Start a search to discover businesses.</p></div>}
                <p className="footer-note">OpenStreetMap data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>.</p>
              </section>
            </>
          )}
          {tab === "Pipeline" && <Operations data={data} action={action} busy={busy} />}
          {tab === "Email approvals" && (
            <section className="panel">
              <div className="section-heading"><div><h3>Review follow-up emails</h3><p>Each email is sent only after you review and approve that exact draft.</p></div><button className="secondary" disabled={loading} onClick={refresh}><RefreshCw size={16} /> Refresh</button></div>
              <form className="compose-form" onSubmit={async e => { e.preventDefault(); const target=contacts.find((c:any)=>c.id===contact); if (!target) return; const ok=await action('/api/compose-email',{kind:target.kind,key:target.key,recipient,subject,body:message},'Create this draft for review? No email will be sent yet.'); if(ok){setSubject('');setMessage('');} }}>
                <h4>Write a personal follow-up</h4><p>Select one person or business, customize the message, then review the created draft below.</p>
                <label>Starter template<select defaultValue="" onChange={e=>{if(e.target.value==='intro'){setSubject('A quick introduction');setMessage('Hello,\n\nI came across your business and wanted to introduce our services. Would you be open to a brief conversation?\n\nBest regards');}else if(e.target.value==='followup'){setSubject('Following up');setMessage('Hello,\n\nI wanted to follow up on my previous message. Please let me know if a short conversation would be useful.\n\nBest regards');}}}><option value="">Start from scratch</option><option value="intro">Introduction</option><option value="followup">Follow-up</option></select></label>
                <label>Lead or prospect<select required value={contact} onChange={e=>{setContact(e.target.value);setRecipient(contacts.find((c:any)=>c.id===e.target.value)?.email || '');}}><option value="">Choose a contact</option>{contacts.map((c:any)=><option key={c.id} value={c.id}>{c.kind === 'lead' ? 'Lead' : 'Prospect'} · {c.name || 'Unnamed'}{c.email ? ` · ${c.email}` : ''}</option>)}</select></label>
                <label>Recipient email<input required type="email" value={recipient} maxLength={254} onChange={e=>setRecipient(e.target.value)} placeholder="Enter or confirm the recipient’s email" /></label>
                <label>Subject<input required value={subject} maxLength={200} onChange={e=>setSubject(e.target.value)} /></label>
                <label>Message<textarea required value={message} maxLength={5000} rows={7} onChange={e=>setMessage(e.target.value)} /></label>
                <button className="primary" disabled={busy || !contact}>Create draft for review</button><small>Creating a draft does not send an email. Approve the exact draft below to send it.</small>
              </form>
              <form className="compose-form" onSubmit={async e=>{e.preventDefault();const ok=await action('/api/suppression',{email:suppressionEmail,reason:suppressionReason,active:true},'Block this recipient from approved follow-up emails?');if(ok){setSuppressionEmail('');setSuppressionReason('');}}}><h4>Do-not-contact list</h4><p>Blocked addresses cannot be sent approved follow-up drafts. Add opt-outs or replies manually.</p><label>Email<input type="email" required maxLength={254} value={suppressionEmail} onChange={e=>setSuppressionEmail(e.target.value)} /></label><label>Reason<input maxLength={250} value={suppressionReason} onChange={e=>setSuppressionReason(e.target.value)} placeholder="For example: requested no further email" /></label><button className="secondary" disabled={busy}>Block recipient</button></form>
              {(data?.suppressions||[]).filter((s:any)=>s.active).map((s:any)=><div className="ops-suppression" key={s.email}><span>{s.email} · {s.reason||'Blocked'}</span><button className="secondary" disabled={busy} onClick={()=>action('/api/suppression',{email:s.email,reason:s.reason||'',active:false},`Remove ${s.email} from the do-not-contact list?`)}>Unblock</button></div>)}
              <p className="footer-note">Before sending, the system checks Gmail for possible opt-out phrases and messages received after a previous tracked follow-up. This is a safeguard, not complete reply or unsubscribe detection; review the conversation and add opt-outs to the list.</p>
              {(data?.approvals || []).map((draft: any) => (
                <article className="incident" key={draft.draft_id}>
                  <Mail size={20} />
                  <div style={{flex: 1, minWidth: 0}}>
                    <h4>{draft.business_name || 'Prospect'} · {draft.state}</h4>
                    {draft.state === 'sent' && <p><strong>Reply:</strong> {draft.reply?.reply_message_id ? `Received ${time(draft.reply.received_at)}` : draft.reply?.checked_at ? `No reply found · checked ${time(draft.reply.checked_at)}` : 'Not checked yet'}</p>}
                    <p><strong>To:</strong> {draft.recipient}</p>
                    <p><strong>Subject:</strong> {draft.subject}</p>
                    <p style={{whiteSpace:'pre-wrap', overflowWrap:'anywhere'}}>{draft.body}</p>
                    {draft.state === 'sending' && <p>Send outcome is not confirmed. Check Gmail Sent before taking further action.</p>}
                    {draft.state === 'pending' && <button className="primary" disabled={busy || !data?.main?.active} onClick={() => action('/api/approve-email', {draft_id:draft.draft_id,recipient:draft.recipient,subject:draft.subject,body:draft.body}, `Approve and send this exact email to ${draft.recipient}?`)}>Approve and send</button>}
                  </div>
                </article>
              ))}
              {!data?.approvals?.length && <div className="empty"><Mail /><h3>No emails awaiting review</h3><p>Prospects with an email address may generate a draft.</p></div>}
            </section>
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
                  <h3>Native execution history is available in n8n</h3>
                  <a href={`${data?.links?.n8nBase}/workflow/${data?.links?.mainWorkflowId}`} target="_blank" rel="noreferrer">Open workflow</a>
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
                    Alert destinations can be configured in Settings. Handler status is available in n8n.
                  </p>
                </div>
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
                  Changes apply to new workflow executions.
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
                        "Save these workflow settings?",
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
                <p className="eyebrow">MANUAL WORKFLOW RUN</p>
                <h2 id="lead-title">Run with a lead.</h2>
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
              Enter a lead to start the workflow. It may send emails or create CRM records.
              This does not search for new leads automatically.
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
                {busy ? "Starting…" : "Start workflow"}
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
          </section>
        </div>
      )}
    </div>
  );
}
