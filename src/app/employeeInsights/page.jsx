"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { fetchAuthSession } from "../fairwork-auth";
import Sidebar from "../Components/Sidebar";
import "./insights.css";

const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL || "https://jx2nbjvuck.execute-api.us-east-1.amazonaws.com/poc").replace(/\/+$/, "");
const METRICS = [
  { key: "workload", label: "Workload", icon: "briefcase", color: "blue" },
  { key: "stress", label: "Stress", icon: "zap", color: "red" },
  { key: "shiftPressure", label: "Shift Pressure", icon: "calendar", color: "green" },
  { key: "workLifeBalance", label: "Work-Life Balance", icon: "scale", color: "purple" },
];

function Icon({ name, size = 20 }) {
  const paths = {
    home: <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z" />,
    review: <path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z" />,
    heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" />,
    insights: <><path d="m3 17 6-6 4 4 8-10" /><path d="M15 5h6v6" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="m9 3-.6 2.2-2 .9-2-.6-2 3.5 1.6 1.6v2.8L2.4 15l2 3.5 2-.6 2 .9L9 21h4l.6-2.2 2-.9 2 .6 2-3.5-1.6-1.6v-2.8L19.6 9l-2-3.5-2 .6-2-.9L13 3Z" /></>,
    logout: <path d="M9 3H4v18h5M10 12h11m-4-4 4 4-4 4" />,
    bell: <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />,
    pulse: <path d="M2 12h4l3-8 4 16 3-12 2 4h4" />,
    menu: <path d="M4 6h16M4 12h16M4 18h16" />,
    close: <path d="M18 6L6 18M6 6l12 12" />,
    briefcase: <><rect x="2" y="7" width="20" height="14" rx="2" /><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" /></>,
    zap: <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />,
    calendar: <><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></>,
    scale: <><path d="m16 16 3-8 3 8a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1z" /><path d="m2 16 3-8 3 8a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1z" /><path d="M7 21h10M12 3v18M3 7h18" /></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name] || paths.insights}</svg>;
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(`${String(value).slice(0, 10)}T12:00:00Z`);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

function TrendChart({ trends }) {
  const width = 900, height = 330;
  const left = 48, right = 24, top = 24, bottom = 274;
  const plotWidth = width - left - right;
  const plotHeight = bottom - top;
  const x = (index) => left + (trends.length === 1 ? plotWidth / 2 : (index * plotWidth) / (trends.length - 1));
  const y = (value) => bottom - ((Number(value) - 1) / 4) * plotHeight;
  const colors = { workload: "#4f6df5", stress: "#f05b6e", shiftPressure: "#22a879", workLifeBalance: "#9664ee" };
  const distinctDates = new Set(trends.map((item) => String(item.date).slice(0, 10))).size;
  const labelFor = (item, index) => distinctDates === 1 && trends.length > 1
    ? `Check-in ${index + 1}` : formatDate(item.date);
  const tickIndexes = [...new Set([0, Math.floor((trends.length - 1) / 2), trends.length - 1])];

  return (
    <div className="fwpChartContainer">
      <div className="fwpChartTopline">
        <span>Ratings from 1 to 5</span>
        <span>{trends.length} check-in{trends.length === 1 ? "" : "s"} in this period</span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="fwpTrendSvg" role="img" aria-label="Wellbeing rating trends for workload, stress, shift pressure and work-life balance">
        {[1, 2, 3, 4, 5].map((n) => (
          <g key={n}>
            <line className="fwpChartGridLine" x1={left} y1={y(n)} x2={width - right} y2={y(n)} />
            <text x={left - 22} y={y(n) + 4} className="fwpAxisText">{n}</text>
          </g>
        ))}
        {METRICS.map((metric) => {
          const color = colors[metric.key];
          const points = trends.map((row, i) => ({ x: x(i), y: y(row[metric.key]), value: row[metric.key], index: i }))
            .filter((point) => Number.isFinite(point.y));
          return (
            <g key={metric.key} className="fwpChartSeries">
              {points.length > 1 && (
                <polyline
                  className="fwpChartLine"
                  points={points.map((point) => `${point.x},${point.y}`).join(" ")}
                  stroke={color}
                />
              )}
              {points.map((point) => (
                <circle
                  key={point.index}
                  className="fwpChartPoint"
                  cx={point.x}
                  cy={point.y}
                  r="6"
                  fill={color}
                  stroke="#ffffff"
                  strokeWidth="2.5"
                >
                  <title>{labelFor(trends[point.index], point.index)} — {metric.label}: {point.value}/5</title>
                </circle>
              ))}
            </g>
          );
        })}
        {tickIndexes.map((index) => (
          <text key={index} x={x(index)} y={height - 23} textAnchor="middle" className="fwpAxisText fwpChartDate">
            {labelFor(trends[index], index)}
          </text>
        ))}
      </svg>
      <div className="fwpChartLegend">
        {METRICS.map((metric) => (
          <div key={metric.key} className="fwpLegendItem">
            <span className={`fwpDot ${metric.color}`} />
            {metric.label}
          </div>
        ))}
      </div>
      {trends.length === 1 && <p className="fwpChartNote">Your first check-in is plotted above. Add more check-ins to see how your wellbeing changes over time.</p>}
      {distinctDates === 1 && trends.length > 1 && <p className="fwpChartNote">These check-ins were submitted on the same date, so they are shown in submission order.</p>}
    </div>
  );
}

export default function InsightsPage() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [weeks, setWeeks] = useState(6);
  const [reload, setReload] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [insights, setInsights] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setError("");
      try {
        const session = await fetchAuthSession();
        const token = session.tokens?.idToken?.toString();
        if (!token) throw new Error("Please sign in to view your insights.");
        const response = await fetch(`${API_BASE}/employee/wellbeing/insights?weeks=${weeks}`, {
          headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
          cache: "no-store", signal: controller.signal,
        });
        const body = await response.json().catch(() => ({}));
        if (!response.ok || body.success !== true) throw new Error(body.message || `Insights API returned HTTP ${response.status}.`);
        if (!Array.isArray(body.trends) || !Array.isArray(body.recentCheckins) || !body.averages) throw new Error("Unexpected insights API response format.");
        if (!controller.signal.aborted) setInsights(body);
      } catch (err) {
        if (!controller.signal.aborted) { setError(err.message || "Unable to load insights."); setInsights(null); }
      } finally { if (!controller.signal.aborted) setLoading(false); }
    }
    load();
    return () => controller.abort();
  }, [weeks, reload]);

  const trends = insights?.trends || [];
  const history = insights?.recentCheckins || [];
  return <div className="fwpEmployee-shell">
    <header className="fwpEmployee-header">
      <div className="fwpInsights-brandGroup">
        <button type="button" className="fwpEmployee-menuToggle" aria-label="Toggle Navigation" onClick={() => setSidebarOpen(!sidebarOpen)}><Icon name={sidebarOpen ? "close" : "menu"} size={22} /></button>
        <Link href="/" className="fwpEmployee-brand"><span className="fwpEmployee-brandRow"><span className="fwpEmployee-brandIcon"><Icon name="pulse" size={21} /></span><span>FairWork<span className="fwpEmployee-brandAccent">Pulse</span></span></span><small className="fwpBrandSubtitle">People • Feedback • Better Workplaces</small></Link>
      </div>
      <div className="fwpEmployee-headerActions desktop-only"><div className="fwpEmployee-account"><div className="fwpAvatarCircle">E</div><span><strong>Employee</strong><small>Employee Account</small></span></div></div>
    </header>
    <div className="fwpEmployee-body">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} Icon={Icon} />
      <main className="fwpEmployee-main">
        <div className="fwpInsightsHeaderBar">
          <div><h1>My Insights</h1><p className="fwpInsightsSubtitle">Your wellbeing trends over time</p><p className="fwpInsightsDesc">Track your check-ins and see how you&apos;ve been feeling at work.</p></div>
          <div className="fwpTimeSelectWrapper"><Icon name="calendar" size={16} /><select value={weeks} onChange={(e) => setWeeks(Number(e.target.value))} className="fwpTimeSelect" aria-label="Reporting period"><option value={4}>Last 4 weeks</option><option value={6}>Last 6 weeks</option><option value={12}>Last 12 weeks</option></select><span className="fwpDropdownCaret">⌄</span><button type="button" className="fwpInsightsRefresh" onClick={() => setReload((n) => n+1)} disabled={loading}>Refresh</button></div>
        </div>
        {error && <div className="fwpInsightsError" role="alert">{error}</div>}
        {loading ? <p className="fwpInsightsState">Loading your wellbeing insights…</p> : insights && <>
          <div className="fwpScoreGrid">{METRICS.map((metric) => <div className="fwpScoreCard" key={metric.key}><div className={`fwpScoreIcon ${metric.color}`}><Icon name={metric.icon} size={18} /></div><div className="fwpScoreContent"><small className="fwpScoreLabel">{metric.label}</small><div className="fwpScoreValue"><strong>{insights.averages[metric.key] == null ? "—" : Number(insights.averages[metric.key]).toFixed(1)}</strong><span> / 5</span></div><small className="fwpScoreMeta">Average over last {weeks} weeks</small></div></div>)}</div>
          <div className="fwpChartCard"><h2>Wellbeing Trends</h2>{trends.length ? <TrendChart trends={trends} /> : <p className="fwpInsightsState">No check-ins during this period yet.</p>}</div>
          <div className="fwpTableCard"><div className="fwpTableHeaderTitle"><h2>Recent Check-ins</h2><span className="fwpInsightsCount">{insights.totalCheckins} in selected period</span></div><div className="fwpTableWrapper"><table className="fwpInsightsTable"><thead><tr><th>DATE</th><th>WORKLOAD</th><th>STRESS</th><th>SHIFT PRESSURE</th><th>WORK-LIFE BALANCE</th></tr></thead><tbody>{history.map((row) => <tr key={row.checkinId}><td className="fwpDateTd">{formatDate(row.date)}</td><td>{row.workload}</td><td>{row.stress}</td><td>{row.shiftPressure}</td><td>{row.workLifeBalance}</td></tr>)}</tbody></table>{history.length === 0 && <p className="fwpInsightsState">No recent check-ins to show.</p>}</div></div>
        </>}
        <div className="fwpInsightsFooter"><p>Your insights are personal. Employers should only receive privacy-protected aggregated data.</p><Link href="/wellbeing" className="fwpInsightsNewCheckin">Complete a Wellbeing Check-in</Link></div>
      </main>
    </div>
  </div>;
}
