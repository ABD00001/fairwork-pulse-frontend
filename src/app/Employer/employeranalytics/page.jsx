
"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import EmployerNavbar from "../../Components/EmployerNavbar";
import { fetchAuthSession, getRole } from "../../fairwork-auth";
import "./employeranalytics.css";

const API = (
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "https://jx2nbjvuck.execute-api.us-east-1.amazonaws.com/poc"
).replace(/\/+$/, "");

const FIELDS = [
  { key: "workload", title: "Workload", color: "#4459db" },
  { key: "stress", title: "Stress", color: "#ef4444" },
  { key: "shiftPressure", title: "Shift Pressure", color: "#f59e0b" },
  { key: "workLifeBalance", title: "Work-Life Balance", color: "#22c55e" }
];

const PERIODS = [
  { value: "1", label: "7 Days" },
  { value: "4", label: "4 Weeks" },
  { value: "6", label: "6 Weeks" }
];

const fmt = n => n == null ? "—" : Number(n).toFixed(1);

const describe = (key, n) => n == null ? "Insufficient data" :
  key === "workLifeBalance"
    ? (n >= 4 ? "Good" : n >= 2.5 ? "Moderate" : "Low")
    : (n >= 4 ? "High" : n >= 2.5 ? "Moderate" : "Low");

function TrendChart({ trends, series, max, weeks }) {
  const period = weeks === "1" ? "day" : "week";
  const active = trends.filter(t =>
    series.some(s =>
      (s.key === "pulseScore" ? t.pulseScore : t.averages?.[s.key]) != null
    )
  ).length;

  const x = i => 48 + i * 608 / Math.max(1, trends.length - 1);
  const y = value => 18 + (1 - Number(value) / max) * 148;

  return <div className="fwpVisualChart">
    <div className="fwpChartContext">
      <span className="fwpChartContextDot" />
      {active === 0 ? `No reportable ${period} results yet` :
       active === 1 ? `One ${period} of reportable data` :
       `${active} ${period}s with reportable results`}
    </div>

    <div className="fwpVisualChartScroll">
      <svg viewBox="0 0 710 210" role="img"
        aria-label={`Workplace pulse chart with ${active} reportable ${period}s`}>
        {[0, .25, .5, .75, 1].map(f => <g key={f}>
          <line x1="43" x2="665" y1={y(max*f)} y2={y(max*f)}
            stroke="#e5eaf3" strokeDasharray="4 5" />
          <text x="12" y={y(max*f)+4} fill="#8b97ac" fontSize="11">
            {Math.round(max*f)}
          </text>
        </g>)}

        {trends.map((t, i) => <g key={i}>
          <rect x={x(i)-21} y="15" width="42" height="154" rx="8"
            fill={t.pulseScore != null ? "#f0f3ff" : "transparent"} />
          <text x={x(i)} y="195" textAnchor="middle"
            fill="#74829b" fontSize="12">{t.label}</text>
        </g>)}

        {series.map(s => {
          const values = trends.map((t, i) => ({
            i, v: s.key === "pulseScore"
              ? t.pulseScore : t.averages?.[s.key]
          }));
          const segments = [];
          let current = [];

          values.forEach(p => {
            if (p.v == null) {
              if (current.length) segments.push(current);
              current = [];
            } else current.push(p);
          });
          if (current.length) segments.push(current);

          return <g key={s.key}>
            {segments.map((seg, j) => <g key={j}>
              {seg.length > 1 && <polyline
                points={seg.map(p => `${x(p.i)},${y(p.v)}`).join(" ")}
                stroke={s.color} strokeWidth="3.5"
                strokeLinecap="round" strokeLinejoin="round" fill="none"
              />}
              {seg.map(p => <g key={p.i}>
                <circle cx={x(p.i)} cy={y(p.v)} r="8"
                  fill={s.color} opacity=".15" />
                <circle cx={x(p.i)} cy={y(p.v)} r="4.5"
                  fill={s.color} stroke="white" strokeWidth="1.5" />
                <title>
                  {`${s.title} · ${trends[p.i].label}: ${Number(p.v).toFixed(1)}`}
                </title>
              </g>)}
            </g>)}
          </g>;
        })}
      </svg>
    </div>

    {active === 1 && <p className="fwpSparseNote">
      Only one {period} result is available. More data is needed to establish a trend.
    </p>}
    {active === 0 && <p className="fwpSparseNote">
      Results appear when enough distinct employees contribute.
    </p>}
  </div>;
}

export default function WorkplaceAnalytics() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [weeks, setWeeks] = useState("1");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);

  const load = useCallback(async signal => {
    setLoading(true);
    setError("");

    try {
      const role = await getRole();
      if (role !== "EMPLOYER") {
        router.replace("/Login");
        return;
      }

      const session = await fetchAuthSession();
      const token = session.tokens?.idToken?.toString();
      if (!token) {
        router.replace("/Login");
        return;
      }

      const res = await fetch(
        `${API}/employer/analytics/wellbeing?weeks=${weeks}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json"
          },
          cache: "no-store",
          signal
        }
      );

      const body = await res.json().catch(() => ({}));
      if (res.status === 401) {
        router.replace("/Login");
        return;
      }
      if (!res.ok || body.success === false) {
        throw new Error(body.message || `Analytics request failed (${res.status})`);
      }
      if (!signal.aborted) setData(body);
    } catch (e) {
      if (e.name !== "AbortError" && !signal.aborted) {
        setData(null);
        setError(e.message || "Unable to load analytics.");
      }
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [weeks, router]);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load, reload]);

  const trends = data?.weeklyTrends || [];
  const sufficient = data?.sufficientData === true;
  const privacyMin = data?.privacy?.minimumDistinctContributors ?? 3;

  const watchField = FIELDS
    .filter(f => f.key !== "workLifeBalance" && data?.averages?.[f.key] != null)
    .sort((a, b) =>
      Number(data.averages[b.key]) - Number(data.averages[a.key])
    )[0];

  const strongestField = FIELDS
    .filter(f => data?.averages?.[f.key] != null)
    .map(f => ({
      ...f,
      favorable: f.key === "workLifeBalance"
        ? Number(data.averages[f.key])
        : 6 - Number(data.averages[f.key])
    }))
    .sort((a, b) => b.favorable - a.favorable)[0];

  const watchScore = watchField
    ? Number(data.averages[watchField.key]) : null;
  const hasWatchArea = watchScore != null && watchScore >= 3;

  return <div className="fwpAnalytics-shell">
    <EmployerNavbar searchQuery={searchQuery} onSearchChange={setSearchQuery} />

    <div className="fwpAnalytics-body">
      <main className="fwpAnalytics-main">

        <div className="fwpAnalytics-titleRow">
          <div>
            <h1>Workplace Analytics</h1>
            <p>Aggregated employee wellbeing and workplace trends</p>
          </div>

          <div className="fwpAnalytics-filterBar">
            <div className="fwpCompanyPill">
              <span>{data?.company?.name || "Your company"}</span>
            </div>

            <button type="button" onClick={() => setReload(n => n + 1)}
              disabled={loading}
              style={{
                padding: "9px 12px", border: "1px solid #e2e8f0",
                borderRadius: 8, background: "white", cursor: "pointer"
              }}>
              Refresh
            </button>
          </div>
        </div>

        {/* Visible reporting-period buttons */}
        <div role="group" aria-label="Select reporting period"
          style={{
            display: "flex", flexWrap: "wrap", alignItems: "center",
            gap: 8, marginBottom: 24, padding: "12px 0"
          }}>
          <span style={{
            fontSize: 13, fontWeight: 600, color: "#64748b",
            marginRight: 8
          }}>
            Reporting period:
          </span>

          {PERIODS.map(period => (
            <button
              key={period.value}
              type="button"
              onClick={() => setWeeks(period.value)}
              aria-pressed={weeks === period.value}
              style={{
                padding: "10px 20px",
                borderRadius: 9,
                border: weeks === period.value
                  ? "1px solid #4459db" : "1px solid #dce3ee",
                background: weeks === period.value
                  ? "#4459db" : "#ffffff",
                color: weeks === period.value
                  ? "#ffffff" : "#4459db",
                fontWeight: 700,
                fontSize: 13,
                cursor: "pointer",
                boxShadow: weeks === period.value
                  ? "0 3px 9px rgba(68,89,219,.18)" : "none"
              }}
            >
              {period.label}
            </button>
          ))}
        </div>

        {loading && <p role="status">Loading workplace analytics…</p>}

        {error && <div role="alert" style={{
          padding: 16, marginBottom: 20, border: "1px solid #fecaca",
          borderRadius: 10, color: "#b91c1c"
        }}>{error}</div>}

        {!loading && data && <>
          {!sufficient && <div role="status" style={{
            padding: 18, marginBottom: 22, border: "1px solid #e2e8f0",
            borderRadius: 10, background: "#f8fafc"
          }}>
            <strong>Insufficient data for this period.</strong>{" "}
            At least {privacyMin} distinct employees must submit check-ins
            before aggregated scores can be shown.
          </div>}

          <div className="fwpExecutiveGrid">
            <div className="fwpExecutiveCard">
              <span className="fwpExecutiveLabel">Overall wellbeing</span>
              <strong>{fmt(data.overallPulse)}{data.overallPulse != null ? "/100" : ""}</strong>
              <small>Combined workplace pulse</small>
            </div>

            <div className="fwpExecutiveCard">
              <span className="fwpExecutiveLabel">Reporting participation</span>
              <strong>
                {data.participation?.distinctContributors ?? "—"}{" "}
                <span className="fwpExecutiveUnit">contributors</span>
              </strong>
              <small>{data.participation?.checkins ?? "—"} check-ins in this period</small>
            </div>

            <div className="fwpExecutiveCard">
              <span className="fwpExecutiveLabel">Area to monitor</span>
              <strong className="fwpExecutiveText">
                {hasWatchArea ? watchField.title : "No elevated pressure"}
              </strong>
              <small>{hasWatchArea
                ? `${fmt(watchScore)}/5 reported intensity`
                : "Based on available pressure scores"}</small>
            </div>
          </div>

          <section className="fwpVisualOverview">
            <div className="fwpVisualPanel fwpPulsePanel">
              <div className="fwpVisualHeading">
                <h2>Workplace Pulse</h2>
                <p>Aggregated wellbeing · {weeks === "1" ? "last 7 days" : `last ${weeks} weeks`}</p>
              </div>

              <div className="fwpPulseGauge" style={{
                "--pulse-angle": `${Math.max(0, Math.min(100, Number(data.overallPulse) || 0)) * 3.6}deg`
              }}>
                <div className="fwpPulseGaugeInner">
                  <strong>{fmt(data.overallPulse)}</strong>
                  <span>{data.overallPulse == null ? "Insufficient data" : "out of 100"}</span>
                </div>
              </div>

              <p className="fwpPulseCaption">
                A higher score indicates better overall wellbeing.
              </p>
              <div className="fwpPulseStats">
                <div><strong>{data.participation?.checkins ?? "—"}</strong><span>Check-ins</span></div>
                <div><strong>{data.participation?.distinctContributors ?? "—"}</strong><span>Contributors</span></div>
              </div>
            </div>

            <div className="fwpVisualPanel fwpBreakdownPanel">
              <div className="fwpVisualHeading">
                <h2>Wellbeing Breakdown</h2>
                <p>Average employee ratings across four dimensions</p>
              </div>

              <div className="fwpBreakdownRows">
                {FIELDS.map(f => <div className="fwpBreakdownRow" key={f.key}>
                  <div className="fwpBreakdownLabels">
                    <strong>{f.title}</strong>
                    <span>{fmt(data.averages?.[f.key])} / 5</span>
                  </div>
                  <div className="fwpBreakdownTrack">
                    <span style={{
                      width: `${data.averages?.[f.key] == null ? 0 :
                        Math.max(0, Math.min(100, Number(data.averages[f.key]) / 5 * 100))}%`,
                      background: f.color
                    }} />
                  </div>
                  <small>{describe(f.key, data.averages?.[f.key])}</small>
                </div>)}
              </div>

              <div className="fwpInsightPanel">
                <strong>What the results suggest</strong>
                {data.averages?.workload == null
                  ? <p>More employee check-ins are needed before a workplace insight can be shown.</p>
                  : <p>
                      {hasWatchArea
                        ? `${watchField.title} is the highest reported pressure measure (${fmt(watchScore)}/5), making it a useful area to explore.`
                        : "None of the reported pressure measures is elevated on the current five-point scale."}
                      {strongestField
                        ? ` The strongest favorable measure is ${strongestField.title.toLowerCase()} (${fmt(data.averages[strongestField.key])}/5).`
                        : ""}
                    </p>}
                <small>
                  These are descriptive signals from aggregated check-ins,
                  not a diagnosis or industry benchmark.
                </small>
              </div>

              <p className="fwpVisualFootnote">
                Higher workload, stress and shift pressure indicate more pressure;
                higher work-life balance indicates a more positive rating.
              </p>
            </div>
          </section>

          <section className="fwpVisualPanel fwpParticipationPanel">
            <div className="fwpVisualHeading">
              <h2>Employee Participation</h2>
              <p>Responses in the selected reporting period</p>
            </div>

            <div className="fwpParticipationTiles">
              <div>
                <span className="fwpTileIcon">✎</span>
                <strong>{data.participation?.checkins ?? "—"}</strong>
                <span>Check-ins submitted</span>
              </div>
              <div>
                <span className="fwpTileIcon">♙</span>
                <strong>{data.participation?.distinctContributors ?? "—"}</strong>
                <span>Distinct contributors</span>
              </div>
              <div>
                <span className="fwpTileIcon">✓</span>
                <strong>{privacyMin}</strong>
                <span>Minimum contributors</span>
              </div>
            </div>

            <div className="fwpPrivacyProgress">
              <span style={{
                width: `${Math.min(100,
                  (Number(data.participation?.distinctContributors) || 0) /
                  Math.max(1, privacyMin) * 100)}%`
              }} />
            </div>

            <p className="fwpVisualFootnote">
              {sufficient
                ? "Minimum privacy threshold met for overall reporting."
                : "More distinct employee check-ins are needed before overall results can be displayed."}
              {" "}Individual periods may still be hidden when too few employees contribute.
            </p>
          </section>

          <section className="fwpVisualPanel fwpHistoryPanel">
            <div className="fwpVisualHeading">
              <h2>{weeks === "1" ? "Daily Trends" : "Historical Trends"}</h2>
              <p>{weeks === "1"
                ? "Daily results appear when enough employees contribute"
                : "Weekly results appear when enough employees contribute"}</p>
            </div>

            <TrendChart
              trends={trends}
              series={[{ key: "pulseScore", title: "Workplace pulse", color: "#4459db" }]}
              max={100}
              weeks={weeks}
            />

            <div className="fwpHistoryLegend">
              <span><i style={{ background: "#4459db" }} /> Workplace pulse</span>
            </div>
          </section>

          <footer className="fwpAnalytics-footer">
            <span>FairWork Pulse — A fairer workplace for everyone</span>
            <div className="fwpFooterLinks">
              <Link href="/privacy">Privacy</Link>
              <Link href="/terms">Terms</Link>
              <Link href="/help">Help</Link>
            </div>
          </footer>
        </>}

      </main>
    </div>
  </div>;
}
