"use client";

import Link from "next/link";

import Sidebar from "../Components/Sidebar";

import { useEffect, useState } from "react";

import { fetchAuthSession } from "../fairwork-auth";

import "./wellbeing.css";

const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL ||

  "https://jx2nbjvuck.execute-api.us-east-1.amazonaws.com/poc").replace(/\/+$/, "");

function Icon({ name, size = 20, ...props }) {

  const paths = {

    home: <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z" />,

    review: <path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z" />,

    heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" />,

    insights: (

      <>

        <path d="m3 17 6-6 4 4 8-10" />

        <path d="M15 5h6v6" />

      </>

    ),

    settings: (

      <>

        <circle cx="12" cy="12" r="3" />

        <path d="m9 3-.6 2.2-2 .9-2-.6-2 3.5 1.6 1.6v2.8L2.4 15l2 3.5 2-.6 2 .9L9 21h4l.6-2.2 2-.9 2 .6 2-3.5-1.6-1.6v-2.8L19.6 9l-2-3.5-2 .6-2-.9L13 3Z" />

      </>

    ),

    logout: <path d="M9 3H4v18h5M10 12h11m-4-4 4 4-4 4" />,

    bell: <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />,

    pulse: <path d="M2 12h4l3-8 4 16 3-12 2 4h4" />,

    menu: <path d="M4 6h16M4 12h16M4 18h16" />,

    close: <path d="M18 6L6 18M6 6l12 12" />,

    check: <path d="M20 6L9 17l-5-5" />,

    info: (

      <>

        <circle cx="12" cy="12" r="10" />

        <path d="M12 16v-4M12 8h.01" />

      </>

    ),

    shield: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />,

    briefcase: (

      <>

        <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />

        <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />

      </>

    ),

    zap: <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />,

    calendar: (

      <>

        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />

        <line x1="16" y1="2" x2="16" y2="6" />

        <line x1="8" y1="2" x2="8" y2="6" />

        <line x1="3" y1="10" x2="21" y2="10" />

      </>

    ),

    scale: (

      <>

        <path d="m16 16 3-8 3 8a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1z" />

        <path d="m2 16 3-8 3 8a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1z" />

        <path d="M7 21h10" />

        <path d="M12 3v18" />

        <path d="M3 7h18" />

      </>

    ),

    users: (

      <>

        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />

        <circle cx="9" cy="7" r="4" />

        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />

        <path d="M16 3.13a4 4 0 0 1 0 7.75" />

      </>

    ),

    barChart: (

      <>

        <line x1="12" y1="20" x2="12" y2="10" />

        <line x1="18" y1="20" x2="18" y2="4" />

        <line x1="6" y1="20" x2="6" y2="16" />

      </>

    ),

    lock: (

      <>

        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />

        <path d="M7 11V7a5 5 0 0 1 10 0v4" />

      </>

    ),

  };

  return (

    <svg

      width={size}

      height={size}

      viewBox="0 0 24 24"

      fill="none"

      stroke="currentColor"

      strokeWidth="1.7"

      strokeLinecap="round"

      strokeLinejoin="round"

      aria-hidden="true"

      {...props}

    >

      {paths[name] || paths.info}

    </svg>

  );

}

export default function WellbeingCheckin() {

  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [workload, setWorkload] = useState(null);

  const [stress, setStress] = useState(null);

  const [shiftPressure, setShiftPressure] = useState(null);

  const [workLifeBalance, setWorkLifeBalance] = useState(null);

  const [submitted, setSubmitted] = useState(false);

  const [submitting, setSubmitting] = useState(false);

  const [loadingWorkplaces, setLoadingWorkplaces] = useState(true);

  const [workplaces, setWorkplaces] = useState([]);

  const [companyId, setCompanyId] = useState("");

  const [error, setError] = useState("");

  const [checkinId, setCheckinId] = useState(null);

  useEffect(() => {

    let active = true;

    async function loadWorkplaces() {

      try {

        const session = await fetchAuthSession();

        const token = session.tokens?.idToken?.toString();

        if (!token) throw new Error("Please sign in again.");

        const response = await fetch(`${API_BASE}/workplace-associations`, {

          headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },

          cache: "no-store",

        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) throw new Error(data.message || `Could not load workplaces (HTTP ${response.status}).`);

        if (!Array.isArray(data.associations)) throw new Error("Unexpected workplace API response.");

        const verified = data.associations.filter((item) => {

          const expires = item.expiresAt ? new Date(item.expiresAt).getTime() : null;

          return item.status === "VERIFIED" && !item.endedAt &&

            (!expires || expires > Date.now()) && Number.isSafeInteger(Number(item.companyId));

        });

        if (active) {

          setWorkplaces(verified);

          if (verified.length === 1) setCompanyId(String(verified[0].companyId));

        }

      } catch (err) {

        if (active) setError(err.message || "Unable to load verified workplaces.");

      } finally {

        if (active) setLoadingWorkplaces(false);

      }

    }

    loadWorkplaces();

    return () => { active = false; };

  }, []);

  async function handleSubmit(e) {

    e.preventDefault();

    if (submitting) return;

    setError("");

    if (!companyId || !Number.isSafeInteger(Number(companyId))) {

      setError("Please select a verified workplace before submitting.");

      return;

    }

    if (![workload, stress, shiftPressure, workLifeBalance].every(

      (value) => Number.isInteger(value) && value >= 1 && value <= 5

    )) {

      setError("Please select a rating from 1 to 5 for all four questions.");

      return;

    }

    setSubmitting(true);

    try {

      const session = await fetchAuthSession();

      const token = session.tokens?.idToken?.toString();

      if (!token) throw new Error("Your session has expired. Please sign in again.");

      const response = await fetch(`${API_BASE}/employee/wellbeing/checkins`, {

        method: "POST",

        headers: {

          Authorization: `Bearer ${token}`,

          "Content-Type": "application/json",

          Accept: "application/json",

        },

        body: JSON.stringify({

          companyId: Number(companyId),

          workloadRating: workload,

          stressRating: stress,

          shiftPressureRating: shiftPressure,

          workLifeBalanceRating: workLifeBalance,

        }),

      });

      const data = await response.json().catch(() => ({}));

      if (response.status !== 201 || data.success !== true) {

        throw new Error(data.message || `Could not save check-in (HTTP ${response.status}).`);

      }

      setCheckinId(data.checkin?.checkinId ?? null);

      setSubmitted(true);

    } catch (err) {

      setError(err.message || "Unable to submit your check-in.");

    } finally {

      setSubmitting(false);

    }

  }

  return (

    <div className="fwpEmployee-shell">

      {/* Header */}

      <header className="fwpEmployee-header">

        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>

          <button

            type="button"

            className="fwpEmployee-menuToggle"

            aria-label="Toggle Navigation"

            onClick={() => setSidebarOpen(!sidebarOpen)}

          >

            <Icon name={sidebarOpen ? "close" : "menu"} size={22} />

          </button>

          <Link href="/" className="fwpEmployee-brand">

            <span className="fwpEmployee-brandRow">

              <span className="fwpEmployee-brandIcon">

                <Icon name="pulse" size={21} />

              </span>

              <span>

                FairWork<span className="fwpEmployee-brandAccent">Pulse</span>

              </span>

            </span>

            <small className="fwpBrandSubtitle">People • Feedback • Better Workplaces</small>

          </Link>

        </div>

        {/* Desktop Header Actions */}

        <div className="fwpEmployee-headerActions desktop-only">

          <button

            type="button"

            className="fwpEmployee-notificationButton"

            aria-label="Open notifications"

          >

            <Icon name="bell" size={18} />

            <span className="fwpBadge">3</span>

          </button>

          <div className="fwpEmployee-account">

            <div className="fwpAvatarCircle">E</div>

            <span>

              <strong>Employee</strong>

              <small>Employee Account</small>

            </span>

            <span aria-hidden="true" style={{ fontSize: "12px", color: "#64748b" }}>⌄</span>

          </div>

        </div>

      </header>

      <div className="fwpEmployee-body">

        <Sidebar

          sidebarOpen={sidebarOpen}

          setSidebarOpen={setSidebarOpen}

          Icon={Icon}

        />

        <main className="fwpEmployee-main">

          <div className="fwpWellbeingHeader">

            <h1>Wellbeing Check-in</h1>

            <p className="fwpSubtitleQuestion">How has work been feeling recently?</p>

            <p className="fwpSubtitleDescription">

              This quick check-in helps us understand workplace trends and wellbeing over time.

            </p>

          </div>

          {submitted ? (

            <div className="fwpSuccessCard">

              <div className="fwpSuccessIcon">

                <Icon name="check" size={32} />

              </div>

              <h2>Check-In Submitted!</h2>             {checkinId && <p>Reference #{checkinId}</p>}

              <p>Thank you for completing your wellbeing check-in. Your anonymous feedback helps build better workplaces.</p>

              <button

                type="button"

                className="fwpSubmitBtn"

                style={{ marginTop: "20px" }}

                onClick={() => {

                  setSubmitted(false);

                  setError("");

                  setCheckinId(null);

                  setWorkload(null);

                  setStress(null);

                  setShiftPressure(null);

                  setWorkLifeBalance(null);

                }}

              >

                Complete Another Check-In

              </button>

            </div>

          ) : (

            <div className="fwpWellbeingContainer">

              {/* Left Main Form Card */}

              <form className="fwpWellbeingForm" onSubmit={handleSubmit}>
                  {error && <p role="alert" aria-live="assertive" style={{ color: "#b42318", background: "#fff1f0", border: "1px solid #fecdca", padding: "12px 16px", borderRadius: 10, marginBottom: 18, fontWeight: 600 }}>{error}</p>}

                {/* 1. Workload Question */}

                <div className="fwpQuestionBlock">

                  <div className="fwpQuestionHeader">

                    <span className="fwpQuestionIcon blue">

                      <Icon name="briefcase" size={18} />

                    </span>

                    <div>

                      <h3>Workload</h3>

                      <p>How manageable has your workload been in the past week?</p>

                    </div>

                  </div>

                  <div className="fwpScaleGrid">

                    {[1, 2, 3, 4, 5].map((val) => (

                      <button

                        key={val}

                        type="button"

                        className={`fwpScaleBtn ${workload === val ? "selected" : ""}`}

                        onClick={() => setWorkload(val)}

                      >

                        {val}

                      </button>

                    ))}

                  </div>

                  <div className="fwpScaleLabels">

                    <span>Very low</span>

                    <span>Very high</span>

                  </div>

                </div>

                {/* 2. Stress Question */}

                <div className="fwpQuestionBlock">

                  <div className="fwpQuestionHeader">

                    <span className="fwpQuestionIcon orange">

                      <Icon name="zap" size={18} />

                    </span>

                    <div>

                      <h3>Stress</h3>

                      <p>How stressed have you felt at work in the past week?</p>

                    </div>

                  </div>

                  <div className="fwpScaleGrid">

                    {[1, 2, 3, 4, 5].map((val) => (

                      <button

                        key={val}

                        type="button"

                        className={`fwpScaleBtn ${stress === val ? "selected" : ""}`}

                        onClick={() => setStress(val)}

                      >

                        {val}

                      </button>

                    ))}

                  </div>

                  <div className="fwpScaleLabels">

                    <span>Very low</span>

                    <span>Very high</span>

                  </div>

                </div>

                {/* 3. Shift Pressure Question */}

                <div className="fwpQuestionBlock">

                  <div className="fwpQuestionHeader">

                    <span className="fwpQuestionIcon green">

                      <Icon name="calendar" size={18} />

                    </span>

                    <div>

                      <h3>Shift Pressure</h3>

                      <p>How intense has the pressure been during shifts in the past week?</p>

                    </div>

                  </div>

                  <div className="fwpScaleGrid">

                    {[1, 2, 3, 4, 5].map((val) => (

                      <button

                        key={val}

                        type="button"

                        className={`fwpScaleBtn ${shiftPressure === val ? "selected" : ""}`}

                        onClick={() => setShiftPressure(val)}

                      >

                        {val}

                      </button>

                    ))}

                  </div>

                  <div className="fwpScaleLabels">

                    <span>Very low</span>

                    <span>Very high</span>

                  </div>

                </div>

                {/* 4. Work-Life Balance Question */}

                <div className="fwpQuestionBlock">

                  <div className="fwpQuestionHeader">

                    <span className="fwpQuestionIcon purple">

                      <Icon name="scale" size={18} />

                    </span>

                    <div>

                      <h3>Work-Life Balance</h3>

                      <p>How would you rate your work-life balance in the past week?</p>

                    </div>

                  </div>

                  <div className="fwpScaleGrid">

                    {[1, 2, 3, 4, 5].map((val) => (

                      <button

                        key={val}

                        type="button"

                        className={`fwpScaleBtn ${workLifeBalance === val ? "selected" : ""}`}

                        onClick={() => setWorkLifeBalance(val)}

                      >

                        {val}

                      </button>

                    ))}

                  </div>

                  <div className="fwpScaleLabels">

                    <span>Very poor</span>

                    <span>Very good</span>

                  </div>

                </div>

                {/* Privacy Banner */}

                <div className="fwpPrivateNoticeCard">

                  <span className="fwpShieldBadge">

                    <Icon name="shield" size={18} />

                  </span>

                  <div>

                    <strong>Your check-in is private</strong>

                    <p>

                      Your individual responses are not shared with employers. They only see aggregated, anonymised trends for their organisation.

                    </p>

                  </div>

                </div>

                {/* Submit Action */}

                <div className="fwpFormFooter">

                  <button type="submit" className="fwpSubmitBtn" disabled={submitting}>

                    {submitting ? "Submitting..." : "Submit Check-in"}

                  </button>

                </div>

              </form>

              {/* Right Sidebar Informational Cards */}

              <div className="fwpInfoSidebar">

                <div className="fwpInfoBox blue">

                  <div className="fwpInfoBoxTitle">

                    <Icon name="info" size={16} />

                    <strong>About Wellbeing Check-ins</strong>

                  </div>

                  <p>

                    Your regular check-ins help build a better understanding of workplace wellbeing trends. Takes a few seconds and makes a real difference.

                  </p>

                </div>

                <div className="fwpInfoBox green">

                  <div className="fwpInfoBoxTitle">

                    <Icon name="barChart" size={16} />

                    <strong>How the scale works</strong>

                  </div>

                  <div className="fwpScaleGuide">

                    <p><strong>For Workload, Stress and Shift Pressure:</strong></p>

                    <ul>

                      <li>1 = Very low</li>

                      <li>5 = Very high</li>

                    </ul>

                    <p style={{ marginTop: "10px" }}><strong>For Work-Life Balance:</strong></p>

                    <ul>

                      <li>1 = Very poor</li>

                      <li>5 = Very good</li>

                    </ul>

                  </div>

                </div>

                <div className="fwpInfoBox purple">

                  <div className="fwpInfoBoxTitle">

                    <Icon name="users" size={16} />

                    <strong>Used for positive change</strong>

                  </div>

                  <p>

                    Employers see only aggregated, anonymous data to help identify trends and improve the work environment.

                  </p>

                </div>

                <div className="fwpInfoBox gray">

                  <div className="fwpInfoBoxTitle">

                    <Icon name="lock" size={16} />

                    <strong>Safe and confidential</strong>

                  </div>

                  <p>

                    Your individual responses are never shared with your employer or other employees.

                  </p>

                </div>

              </div>

            </div>

          )}

        </main>

      </div>

    </div>

  );

}