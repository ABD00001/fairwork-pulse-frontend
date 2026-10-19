"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getCurrentUser } from "../../fairwork-auth";
import { fetchAuthSession, getRole } from "../../fairwork-auth";
import EmployerNavbar from "../../Components/EmployerNavbar";
import "./employerdashboard.css";

const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL || "https://jx2nbjvuck.execute-api.us-east-1.amazonaws.com/poc").replace(/\/+$/, "");
const reviewsPath = "/Employer/employerReviews";
const analyticsPath = "/Employer/employeranalytics";

function Icon({ name, size = 20 }) {
  const paths = {
    document: <><path d="M14 2H5v20h14V7Z"/><path d="M14 2v5h5M8 12h8M8 16h8"/></>,
    clock: <><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></>,
    check: <path d="M20 6L9 17l-5-5"/>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></>,
    info: <><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name] || paths.info}</svg>;
}

function formatDate(value) {
  if (!value) return "Date unavailable";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "Date unavailable" : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}
function metric(value) { return value == null || !Number.isFinite(Number(value)) ? "—" : `${Number(value).toFixed(1)}/5`; }

export default function EmployerDashboard() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [companies, setCompanies] = useState([]);
  const [companyId, setCompanyId] = useState("");
  const [overview, setOverview] = useState(null);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await getCurrentUser();
        const role = await getRole();
        if (!active) return;
        if (role !== "EMPLOYER") { router.replace(role ? "/Login" : "/Login/complete"); return; }
        const session = await fetchAuthSession();
        const token = session.tokens?.idToken?.toString();
        if (!token) throw new Error("Your session expired. Please sign in again.");
        const res = await fetch(`${API_BASE}/employer/company`, { headers: { Authorization: `Bearer ${token}`, Accept: "application/json" }, cache: "no-store" });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.success) throw new Error(data.message || `Unable to load companies (HTTP ${res.status}).`);
        const list = Array.isArray(data.companies) ? data.companies.filter(Boolean) : [];
        if (active) { setCompanies(list); setCompanyId(old => list.some(c => String(c.companyId) === old) ? old : (list[0] ? String(list[0].companyId) : "")); }
      } catch (err) { if (active) { setError(err.message || "Unable to load company access."); setLoading(false); } }
    })();
    return () => { active = false; };
  }, [router]);

  useEffect(() => {
    if (!companyId) { setLoading(false); setOverview(null); return; }
    let active = true;
    (async () => {
      setLoading(true); setError(""); setOverview(null);
      try {
        const session = await fetchAuthSession();
        const token = session.tokens?.idToken?.toString();
        if (!token) throw new Error("Your session expired. Please sign in again.");
        const res = await fetch(`${API_BASE}/employer/dashboard/overview?companyId=${encodeURIComponent(companyId)}`, { headers: { Authorization: `Bearer ${token}`, Accept: "application/json" }, cache: "no-store" });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.success) throw new Error(data.message || `Dashboard unavailable (HTTP ${res.status}). Check that AWS Academy Lab and RDS are running.`);
        if (active) setOverview(data);
      } catch (err) { if (active) setError(err.message || "Could not load dashboard."); }
      finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [companyId, refresh]);

  const company = overview?.company || companies.find(c => String(c.companyId) === companyId);
  const stats = overview?.stats || {};
  const wellbeing = overview?.wellbeing || {};
  const reviews = Array.isArray(overview?.recentReviews) ? overview.recentReviews.filter(Boolean) : [];
  const averages = wellbeing.sufficientData ? wellbeing.averages || {} : {};
  const cards = [
    { title: "Total Reviews", value: stats.totalReviews ?? "—", note: "Published employee reviews", icon: "document", tone: "blue", href: reviewsPath },
    { title: "Need Response", value: stats.needsResponse ?? "—", note: "Awaiting your reply", icon: "clock", tone: "orange", href: reviewsPath },
    { title: "Responded", value: stats.responded ?? "—", note: "Employer replies published", icon: "check", tone: "green", href: reviewsPath },
    { title: "Employee Check-ins", value: stats.employeeCheckins ?? "—", note: "Last 7 days; subject to privacy threshold", icon: "users", tone: "lightGreen", href: analyticsPath },
  ];
  return (
    <div className="fwpEmployer-shell">
      <EmployerNavbar />
      <div className="fwpEmployer-body"><main className="fwpEmployer-main">
        <div className="fwpEmployer-titleRow"><div><h1>Welcome back!</h1><p>Here&apos;s what employees are saying and how your workplace is doing.</p></div><div className="fwpQuotePill desktop-only">&ldquo;Listen. Respond. Build a better workplace.&rdquo;<small>— FairWork Pulse</small></div></div>
        <div className="fwpCompanyHeaderCard"><div className="fwpCompanyProfileInfo"><div className="fwpCompanyBadge">{(company?.name || "FW").split(/\s+/).map(s => s[0]).slice(0,2).join("").toUpperCase()}</div><div><h2>{company?.name || "Your Company"}</h2><p>{[company?.industry, company?.location].filter(Boolean).join(" · ") || "Verified employer account"}</p></div></div>{companies.length > 1 && <label>Company: <select value={companyId} onChange={e => setCompanyId(e.target.value)} className="fwpSelectFilter">{companies.map(c => <option key={c.companyId} value={String(c.companyId)}>{c.name}</option>)}</select></label>}</div>
        {error && <div role="alert" style={{ padding: 16, marginBottom: 18, border: "1px solid #fecaca", borderRadius: 10, color: "#991b1b" }}>{error} <button type="button" onClick={() => setRefresh(v => v + 1)}>Retry</button></div>}
        {loading && <p role="status">Loading employer dashboard from AWS...</p>}
        {!loading && !error && !overview && <p>No active company dashboard is available for this account.</p>}
        {overview && <>
          <div className="fwpEmployer-statsGrid">{cards.map(c => <div className="fwpEmployer-statCard" key={c.title}><div className="fwpStatTop"><div><small>{c.title}</small><strong>{c.value}</strong></div><span className={`fwpStatIcon ${c.tone}`}><Icon name={c.icon} size={18}/></span></div><p className="fwpStatMeta">{c.note}</p><Link href={c.href} className="fwpStatLink">View details &rarr;</Link></div>)}</div>
          <div className="fwpEmployer-contentGrid">
            <div className="fwpPulseChartCard"><div className="fwpChartHeader"><div><h3>Workplace Pulse</h3><small>Aggregated employee wellbeing · last 7 days</small></div></div>
              <div className="fwpChartBody" style={{ padding: "22px 0" }}>
                {wellbeing.sufficientData ? <><p style={{ fontSize: 26, fontWeight: 700, margin: "0 0 14px" }}>Overall pulse: {wellbeing.overallPulse == null ? "—" : `${wellbeing.overallPulse}/100`}</p><div className="fwpPillMetricGrid">{[["Workload", "workload"],["Stress", "stress"],["Shift Pressure", "shiftPressure"],["Work-Life Balance", "workLifeBalance"]].map(([title,key]) => <div className="fwpPillCard" key={key}><small>{title}</small><strong>{metric(averages[key])}</strong></div>)}</div></> : <p role="status">Not enough distinct employee contributors to show aggregated wellbeing results. This protects employee privacy.</p>}
              </div><div className="fwpPulseFooter"><p><Icon name="info" size={14}/> Wellbeing results are shown only when the backend privacy threshold is met.</p><Link href={analyticsPath} className="fwpBlueLink">View Detailed Analytics &rarr;</Link></div>
            </div>
            <div className="fwpRecentReviewsCard"><div className="fwpRecentHeader"><h3>Recent Employee Reviews</h3><Link href={reviewsPath} className="fwpViewAllLink">View All &rarr;</Link></div><div className="fwpReviewList">{reviews.length ? reviews.map(r => <div className="fwpReviewItem" key={r.reviewId}><div className="fwpReviewItemTop"><div className="fwpUserMeta"><div className="fwpUserAvatar"/><div><strong>Anonymous Employee</strong><small>{formatDate(r.submittedAt)}</small></div></div></div><p><strong>{r.reviewTitle || `Rating: ${r.rating ?? "—"}/5`}</strong></p><p>{r.reviewText || "No written comment."}</p><small>{r.responseStatus === "RESPONDED" ? "Responded" : "Needs response"}</small></div>) : <p style={{ padding: 16 }}>No published reviews yet.</p>}</div></div>
          </div>
        </>}
      </main></div>
    </div>
  );
}
