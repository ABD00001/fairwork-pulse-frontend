"use client";

import Link from "next/link";

import Sidebar from "../Components/Sidebar";

import { useEffect, useState } from "react";

import { useRouter } from "next/navigation";

import { getCurrentUser } from "../fairwork-auth";

import { getRole, fetchAuthSession } from "../fairwork-auth";

import "./employeeoverview.css";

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

    document: (

      <>

        <path d="M14 2H5v20h14V7Z" />

        <path d="M14 2v5h5M8 12h8M8 16h8" />

      </>

    ),

    leaf: (

      <>

        <path d="M20 3c-3 4-11 0-15 7-4 8 7 14 13 7 3-4 2-10 2-14Z" />

        <path d="M3 22c2-7 6-10 12-12" />

      </>

    ),

    pulse: <path d="M2 12h4l3-8 4 16 3-12 2 4h4" />,

    menu: <path d="M4 6h16M4 12h16M4 18h16" />,

    close: <path d="M18 6L6 18M6 6l12 12" />,

    user: (

      <>

        <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />

        <circle cx="12" cy="7" r="4" />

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

      {paths[name] || paths.document}

    </svg>

  );

}

const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL || "https://jx2nbjvuck.execute-api.us-east-1.amazonaws.com/poc").replace(/\/+$/, "");

function displayDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("en-GB", {day: "numeric", month: "short", year: "numeric"});
}
function getReviewDate(row) { return row?.createdAt ?? row?.created_at ?? row?.submittedAt ?? row?.submitted_at ?? row?.date ?? null; }
function getCheckinDate(row) { return row?.createdAt ?? row?.created_at ?? row?.submittedAt ?? row?.date ?? null; }

export default function EmployeeOverview() {

  const [panel, setPanel] = useState(null);

  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [accessGranted, setAccessGranted] = useState(false);
  const [latestReview, setLatestReview] = useState(null);
  const [latestCheckin, setLatestCheckin] = useState(null);
  const [recordsLoading, setRecordsLoading] = useState(true);
  const [recordsError, setRecordsError] = useState("");

  const router = useRouter();

  useEffect(() => {

    let active = true;

    async function checkAccess() {

      try {

        await getCurrentUser();

        const role = await getRole();

        if (!active) return;

        if (role === "EMPLOYEE") {

          setAccessGranted(true);

        } else if (role === null) {

          router.replace("/Login/complete");

        } else {

          router.replace("/Login");

        }

      } catch (error) {

        if (active) router.replace("/Login");

      }

    }

    checkAccess();

return () => { active = false; };

  }, [router]);

  useEffect(() => {
    if (!accessGranted) return;
    const controller = new AbortController();
    async function loadRecent() {
      setRecordsLoading(true);
      setRecordsError("");
      try {
        const session = await fetchAuthSession();
        const token = session.tokens?.idToken?.toString();
        if (!token) throw new Error("Please sign in again.");
        const headers = { Authorization: `Bearer ${token}`, Accept: "application/json" };
        const [reviewsResponse, insightsResponse] = await Promise.all([
          fetch(`${API_BASE}/employee/reviews`, { headers, cache: "no-store", signal: controller.signal }),
          fetch(`${API_BASE}/employee/wellbeing/insights?weeks=12`, { headers, cache: "no-store", signal: controller.signal }),
        ]);
        const [reviewsBody, insightsBody] = await Promise.all([reviewsResponse.json(), insightsResponse.json()]);
        if (!reviewsResponse.ok) throw new Error(reviewsBody.message || `Reviews API error (${reviewsResponse.status})`);
        if (!insightsResponse.ok || insightsBody.success !== true) throw new Error(insightsBody.message || `Insights API error (${insightsResponse.status})`);
        const reviews = Array.isArray(reviewsBody) ? reviewsBody : reviewsBody.reviews ?? reviewsBody.items ?? reviewsBody.data?.reviews;
        if (!Array.isArray(reviews) || !Array.isArray(insightsBody.recentCheckins)) throw new Error("Unexpected API response format.");
        const sortedReviews = reviews.filter((item) => item && typeof item === "object").sort((a,b) => (Date.parse(getReviewDate(b)) || 0) - (Date.parse(getReviewDate(a)) || 0));
        const checkins = insightsBody.recentCheckins.filter((item) => item && typeof item === "object").sort((a,b) => (Date.parse(getCheckinDate(b)) || 0) - (Date.parse(getCheckinDate(a)) || 0) || Number(b.checkinId || 0) - Number(a.checkinId || 0));
        if (!controller.signal.aborted) {
          setLatestReview(sortedReviews[0] ?? null);
          setLatestCheckin(checkins[0] ?? null);
        }
      } catch (err) {
        if (!controller.signal.aborted) setRecordsError(err.message || "Could not load your recent activity.");
      } finally {
        if (!controller.signal.aborted) setRecordsLoading(false);
      }
    }
    loadRecent();
    return () => controller.abort();
  }, [accessGranted]);

  const panelTitles = {

    reviews: "Your latest review",

    wellbeing: "Your latest wellbeing check-in",

    insights: "Your wellbeing insights",

    write: "Write a review",

    checkin: "Wellbeing check-in",

    notifications: "Notifications",

    account: "Employee account",

    settings: "Settings",

  };

  function closePanel() {

    setPanel(null);

  }

  if (!accessGranted) {

    return (

      <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>

        <p role="status">Checking employee access...</p>

      </main>

    );

  }

  return (

    <div className="fwpEmployee-shell">

      <header className="fwpEmployee-header">

        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>

          <button

            type="button"

            className="fwpEmployee-menuToggle"

            aria-label="Toggle Navigation Menu"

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

          </Link>

        </div>

        {/* Desktop Header Actions */}

        <div className="fwpEmployee-headerActions desktop-only">

          <button

            type="button"

            className="fwpEmployee-notificationButton"

            aria-label="Open notifications"

            onClick={() => setPanel("notifications")}

          >

            <Icon name="bell" size={18} />

          </button>

          <button

            type="button"

            className="fwpEmployee-account"

            onClick={() => setPanel("account")}

          >

            <span>

              <strong>Employee</strong>

              <small>Account</small>

            </span>

            <span aria-hidden="true" style={{ fontSize: "12px", color: "#64748b" }}>⌄</span>

          </button>

        </div>

      </header>

      <div className="fwpEmployee-body">

        <Sidebar

          sidebarOpen={sidebarOpen}

          setSidebarOpen={setSidebarOpen}

          Icon={Icon}

        />

        <main className="fwpEmployee-main">

          <section className="fwpEmployee-welcome">

            <div>

              <p className="fwpEmployee-eyebrow">Overview</p>

              <h1>Welcome back! <span aria-hidden="true">👋</span></h1>

              <p className="fwpEmployee-subtitle">

                Here&apos;s a quick summary and what you can do on FairWork Pulse.

              </p>

            </div>

            <div className="fwpEmployee-voiceBanner">

              <div>

                <strong>Your voice helps build fairer workplaces.</strong>

              </div>

              <Icon name="leaf" size={40} style={{ flexShrink: 0 }} />

            </div>

          </section>

          <div className="fwpEmployee-demoLabel"></div>

          <section className="fwpEmployee-actionGrid" aria-label="Quick actions">

            <article className="fwpEmployee-actionCard">

              <span className="fwpEmployee-iconBox fwpEmployee-blue">

                <Icon name="review" />

              </span>

              <h2>Share Your Experience</h2>

              <p>

                Write an anonymous review about your workplace and help others.

              </p>

              <Link

                href="/employeeReview"

                className="fwpEmployee-primaryButton"

                style={{ display: "inline-flex", alignItems: "center", textDecoration: "none" }}

              >

                Write a Review <span aria-hidden="true">→</span>

              </Link>

              <Icon

                name="document"

                size={84}

                className="fwpEmployee-decorativeIcon"

              />

            </article>

            <article className="fwpEmployee-actionCard">

              <span className="fwpEmployee-iconBox fwpEmployee-green">

                <Icon name="heart" />

              </span>

              <h2>Wellbeing Check-In</h2>

              <p>Take a quick check-in about how you&apos;re feeling at work.</p>

              <Link

                href="/employeeWellbeing"

                className="fwpEmployee-primaryButton fwpEmployee-greenButton"

                style={{ display: "inline-flex", alignItems: "center", textDecoration: "none" }}

              >

                Start Check-In <span aria-hidden="true">→</span>

              </Link>

              <Icon

                name="heart"

                size={84}

                className="fwpEmployee-decorativeIcon"

              />

            </article>

          </section>

          <section className="fwpEmployee-recentSection">

            <h2 className="fwpEmployee-sectionTitle">Continue where you left off</h2>

            <div className="fwpEmployee-recordGrid">

              <article className="fwpEmployee-recordCard">

                <div className="fwpEmployee-recordHeader">

                  <div className="fwpEmployee-recordLabel">

                    <span className="fwpEmployee-smallIcon fwpEmployee-blue">

                      <Icon name="document" size={14} />

                    </span>

                    YOUR LATEST REVIEW

                  </div>

                  <span className="fwpEmployee-status">{(latestReview?.status ?? latestReview?.moderationStatus ?? "—")}</span>

                </div>

                <h3>{(latestReview?.companyName ?? latestReview?.company_name ?? latestReview?.company?.name ?? (latestReview?.companyId ? `Company #${latestReview.companyId}` : "No reviews yet"))}</h3>

                <p className="fwpEmployee-quote">

                  &ldquo;{recordsLoading ? "Loading latest review..." : recordsError || String(latestReview?.reviewText ?? latestReview?.review_text ?? latestReview?.text ?? "No reviews submitted yet.").slice(0, 105)}&rdquo;

                </p>

                <div className="fwpEmployee-recordFooter">

                  <small>Submitted {displayDate(getReviewDate(latestReview))}</small>

                  <Link

                    href="/personalReviews"

                    className="fwpEmployee-outlineButton"

                    style={{ display: "inline-flex", alignItems: "center", textDecoration: "none" }}

                  >

                    View Review

                  </Link>

                </div>

              </article>

              <article className="fwpEmployee-recordCard fwpEmployee-purpleCard">

                <div className="fwpEmployee-recordHeader">

                  <div className="fwpEmployee-recordLabel fwpEmployee-purpleText">

                    <span className="fwpEmployee-smallIcon fwpEmployee-purple">

                      <Icon name="heart" size={14} />

                    </span>

                    YOUR LATEST WELLBEING CHECK-IN

                  </div>

                </div>

                <h3>{(latestCheckin ? "Workplace Wellbeing" : "No check-ins yet")}</h3>

                <p className="fwpEmployee-quote">

                  &ldquo;{(latestCheckin ? `Workload ${latestCheckin.workload ?? latestCheckin.workloadRating ?? "—"}/5 · Stress ${latestCheckin.stress ?? latestCheckin.stressRating ?? "—"}/5 · Shift pressure ${latestCheckin.shiftPressure ?? latestCheckin.shiftPressureRating ?? "—"}/5 · Balance ${latestCheckin.workLifeBalance ?? latestCheckin.workLifeBalanceRating ?? "—"}/5` : "No wellbeing check-ins in the last 12 weeks.")}&rdquo;

                </p>

                <div className="fwpEmployee-recordFooter">

                  <small>Completed {displayDate(getCheckinDate(latestCheckin))}</small>

                  <Link

                    href="/employeeInsights"

                    className="fwpEmployee-outlineButton fwpEmployee-purpleText"

                    style={{ display: "inline-flex", alignItems: "center", textDecoration: "none" }}

                  >

                    View Insights

                  </Link>

                </div>

              </article>

            </div>

          </section>

        </main>

      </div>

      {panel && (

        <dialog

          open

          ref={(element) => {

            if (element && !element.matches(":modal")) {

              element.close();

              element.showModal();

            }

          }}

          className="fwpEmployee-dialog"

          aria-labelledby="employee-panel-title"

          onCancel={closePanel}

          onClick={(event) => {

            if (event.target === event.currentTarget) closePanel();

          }}

        >

          <div className="fwpEmployee-dialogContent">

            <div className="fwpEmployee-dialogHeader">

              <h2 id="employee-panel-title">{panelTitles[panel]}</h2>

              <button

                autoFocus

                type="button"

                className="fwpEmployee-closeButton"

                aria-label="Close"

                onClick={closePanel}

              >

                ×

              </button>

            </div>

            {panel === "reviews" ? (

              <>

                <span className="fwpEmployee-status">{(latestReview?.status ?? latestReview?.moderationStatus ?? "—")}</span>

                <h3 style={{ marginTop: "12px" }}>{(latestReview?.companyName ?? latestReview?.company_name ?? latestReview?.company?.name ?? (latestReview?.companyId ? `Company #${latestReview.companyId}` : "No reviews yet"))}</h3>

                <p>{(latestReview?.reviewText ?? latestReview?.review_text ?? latestReview?.text ?? "No review submitted yet.")}</p>

                <small>Submitted {displayDate(getReviewDate(latestReview))} · Live record</small>

              </>

            ) : panel === "wellbeing" || panel === "insights" ? (

              <>

                <p>{(latestCheckin ? `Workload ${latestCheckin.workload ?? latestCheckin.workloadRating ?? "—"}/5 · Stress ${latestCheckin.stress ?? latestCheckin.stressRating ?? "—"}/5 · Shift pressure ${latestCheckin.shiftPressure ?? latestCheckin.shiftPressureRating ?? "—"}/5 · Balance ${latestCheckin.workLifeBalance ?? latestCheckin.workLifeBalanceRating ?? "—"}/5` : "No wellbeing check-ins in the last 12 weeks.")}</p>

                <dl className="fwpEmployee-insightList">

                  <div><dt>Workload</dt><dd>{(latestCheckin?.workload ?? latestCheckin?.workloadRating ?? "—")}</dd></div>

                  <div><dt>Shift pressure</dt><dd>{(latestCheckin?.shiftPressure ?? latestCheckin?.shiftPressureRating ?? "—")}</dd></div>

                  <div><dt>Work-life balance</dt><dd>{(latestCheckin?.workLifeBalance ?? latestCheckin?.workLifeBalanceRating ?? "—")}</dd></div>

                </dl>

                <small>Completed {displayDate(getCheckinDate(latestCheckin))} · Live record</small>

              </>

            ) : panel === "notifications" ? (

              <p>You have no notifications in this preview.</p>

            ) : panel === "account" ? (

              <p>Employee account preview. You are signed in as an employee.</p>

            ) : panel === "settings" ? (

              <p>Account settings will be available once login is connected.</p>

            ) : (

              <p>

                {panel === "write" ? "The review form" : "The check-in form"} will

                be added in the next stage. No information is submitted from

                this preview.

              </p>

            )}

          </div>

        </dialog>

      )}

    </div>

  );

}