"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getRole, fetchAuthSession } from "../../fairwork-auth";
import AdminNavbar from "../../Components/AdminNavbar";
import "./admindashboard.css";

function Icon({ name, size = 18, ...props }) {
  const paths = {
    companies: (
      <>
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </>
    ),
    flag: <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7" />,
    check: <path d="M20 6L9 17l-5-5" />,
    close: <path d="M18 6L6 18M6 6l12 12" />,
    search: (
      <>
        <circle cx="11" cy="11" r="8" />
        <line x1="21" y1="21" x2="16.65" y2="16.65" />
      </>
    ),
    warning: (
      <>
        <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
        <line x1="12" y1="9" x2="12" y2="13" />
        <line x1="12" y1="17" x2="12.01" y2="17" />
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
      {paths[name] || paths.flag}
    </svg>
  );
}

const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL || "").replace(/\/$/, "");

export default function AdminDashboardPage() {
  const router = useRouter();
  const [reviews, setReviews] = useState([]);
  const [selectedReview, setSelectedReview] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [companyFilter, setCompanyFilter] = useState("All Companies");
  const [sortOrder, setSortOrder] = useState("Newest First");
  const [stats, setStats] = useState({ activeCompanies: 0, flaggedReviews: 0, approvedReviews: 0, rejectedReviews: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function adminRequest(path, options = {}) {
    const session = await fetchAuthSession();
    const token = session.tokens?.idToken?.toString();
    if (!token || !API_BASE) throw new Error("Authentication or API configuration is missing.");
    const res = await fetch(`${API_BASE}${path}`, {
      ...options, cache: "no-store",
      headers: { Authorization: `Bearer ${token}`, ...(options.headers || {}) },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.success === false) throw new Error(data.message || `Request failed (${res.status}).`);
    return data;
  }

  const mapReview = (r) => ({
    id: r.reviewId,
    company: r.companyName || "Unknown company",
    industry: r.industry || "—",
    dateSubmitted: r.submittedAt ? new Date(r.submittedAt).toLocaleString("en-GB") : "—",
    status: r.moderationStatus || "FLAGGED",
    rating: r.rating,
    flaggedReason: r.moderationReason || "Requires moderation",
    text: r.reviewText || "",
    submittedAt: r.submittedAt,
    timeAgo: r.submittedAt ? new Date(r.submittedAt).toLocaleDateString("en-GB") : "—",
  });

  async function loadDashboard() {
    const [overview, pending, approved, rejected] = await Promise.all([
      adminRequest("/admin/dashboard/overview"),
      adminRequest("/admin/reviews/flagged?status=PENDING"),
      adminRequest("/admin/reviews/flagged?status=APPROVED"),
      adminRequest("/admin/reviews/flagged?status=REJECTED"),
    ]);
    setStats(overview.stats);
    const list = [...(pending.reviews || []), ...(approved.reviews || []), ...(rejected.reviews || [])]
      .map(mapReview)
      .sort((a, b) => new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0))
      .slice(0, 5);
    setReviews(list);
    setSelectedReview((previous) => list.find((r) => r.id === previous?.id) || list[0] || null);
  }

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const role = await getRole();
        if (!active) return;
        if (role !== "ADMIN") { router.replace("/Login"); return; }
        await loadDashboard();
      } catch (e) {
        if (active) setError(e.message || "Unable to load admin dashboard.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [router]);

  const companies = [...new Set(reviews.map((r) => r.company))].sort();
  const filteredReviews = reviews
    .filter((r) => (companyFilter === "All Companies" || r.company === companyFilter) &&
      (!searchQuery.trim() || `${r.company} ${r.text}`.toLowerCase().includes(searchQuery.toLowerCase())))
    .sort((a, b) => sortOrder === "Oldest First"
      ? new Date(a.submittedAt) - new Date(b.submittedAt)
      : new Date(b.submittedAt) - new Date(a.submittedAt));


  return (
    <div className="fwpAdmin-shell">
      {/* Centralized Admin Navigation */}
      <AdminNavbar />

      <div className="fwpAdmin-body">
        {/* Main Content Area */}
        <main className="fwpAdmin-main">
          <div className="fwpAdmin-titleRow">
            <h1>Admin Dashboard</h1>
            <p>Monitor company activity and recent reviews</p>
          </div>

          {error && <p role="alert" style={{ color: "#b91c1c" }}>{error}</p>}
{loading && <p>Loading dashboard...</p>}
{/* Stats Grid */}
          <div className="fwpAdmin-statsGrid">
            <div className="fwpAdmin-statCard">
              <div className="fwpStatIcon blue">
                <Icon name="companies" size={20} />
              </div>
              <div>
                <strong>{stats.activeCompanies}</strong>
                <span className="fwpStatTitle">Companies</span>
                <small>Active in directory</small>
              </div>
            </div>

            <div className="fwpAdmin-statCard">
              <div className="fwpStatIcon orange">
                <Icon name="flag" size={20} />
              </div>
              <div>
                <strong>{stats.flaggedReviews}</strong>
                <span className="fwpStatTitle">Flagged Reviews</span>
                <small>Require moderation</small>
              </div>
            </div>

            <div className="fwpAdmin-statCard">
              <div className="fwpStatIcon green">
                <Icon name="check" size={20} />
              </div>
              <div>
                <strong>{stats.approvedReviews}</strong>
                <span className="fwpStatTitle">Approved Reviews</span>
                <small>Visible on platform</small>
              </div>
            </div>

            <div className="fwpAdmin-statCard">
              <div className="fwpStatIcon muted">
                <Icon name="close" size={20} />
              </div>
              <div>
                <strong>{stats.rejectedReviews}</strong>
                <span className="fwpStatTitle">Rejected Reviews</span>
                <small>Not published</small>
              </div>
            </div>
          </div>

          {/* Split Content View */}
          <div className="fwpAdminGrid">
            {/* Left: Flagged Reviews List */}
            <div className="fwpFlaggedSection">
              <div className="fwpSectionHeader">
                <h3>Recent Reviews</h3>
                <small>Latest activity across the platform</small>
              </div>

              {/* Filters */}
              <div className="fwpFilterRow">
                <div className="fwpSearchInput">
                  <Icon name="search" size={14} />
                  <input
                    type="text"
                    placeholder="Search reviews or company..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>

                <div className="fwpSelectGroup">
                  <select className="fwpAdminSelect" value={companyFilter} onChange={(e) => setCompanyFilter(e.target.value)}>
                    <option>All Companies</option>
{companies.map((name) => <option key={name} value={name}>{name}</option>)}
                  </select>
                  <select className="fwpAdminSelect" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)}>
                    <option>Newest First</option>
                    <option>Oldest First</option>
                  </select>
                </div>
              </div>

              {/* Feed List */}
              <div className="fwpReviewList">
                {filteredReviews.length === 0 ? (
                  <div className="fwpEmptyState">No recent reviews available.</div>
                ) : (
                  filteredReviews.map((item) => (
                    <div
                      key={item.id}
                      className={`fwpFlaggedCard ${selectedReview?.id === item.id ? "selected" : ""}`}
                      onClick={() => setSelectedReview(item)}
                    >
                      <div className="fwpCardTop">
                        <div className="fwpCompanyInfoRow">
                          <span className="fwpMiniFlagIcon">
                            <Icon name={item.status === "APPROVED" ? "check" : item.status === "REJECTED" ? "close" : "flag"} size={14} />
                          </span>
                          <strong>{item.company}</strong>
                          <span className="fwpIndustryBadge">{item.industry}</span>
                        </div>
                        <span className="fwpTimeAgo">{item.timeAgo}</span>
                      </div>

                      <p className="fwpCardSnippet">&ldquo;{item.text}&rdquo;</p>

                      <div className="fwpCardFooterMeta">
                        <small>
                          Status: <span className={`fwpReviewStatus ${item.status.toLowerCase()}`}>{item.status}</span>
                        </small>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="fwpPaginationInfo">
                Showing {filteredReviews.length ? 1 : 0}-{filteredReviews.length} of {filteredReviews.length} recent reviews
              </div>
            </div>

            {/* Right: Review Details & Moderation Panel */}
            <div className="fwpModerationDetailCol">
              {selectedReview ? (
                <div className="fwpModerationPanel">
                  <div className="fwpModHeader">
                    <h3>Review Overview</h3>
                    <span className={`fwpReviewStatus ${selectedReview.status.toLowerCase()}`}>{selectedReview.status}</span>
                  </div>

                  <dl className="fwpDetailDl">
                    <div>
                      <dt>Company</dt>
                      <dd><strong>{selectedReview.company}</strong></dd>
                    </div>
                    <div>
                      <dt>Industry</dt>
                      <dd>{selectedReview.industry}</dd>
                    </div>
                    <div>
                      <dt>Date Submitted</dt>
                      <dd>{selectedReview.dateSubmitted}</dd>
                    </div>
                    <div>
                      <dt>Status</dt>
                      <dd><span className={`fwpReviewStatus ${selectedReview.status.toLowerCase()}`}>{selectedReview.status}</span></dd>
                    </div>
                    <div>
                      <dt>Rating</dt>
                      <dd>{selectedReview.rating != null ? `${selectedReview.rating} / 5 ★` : "Not provided"}</dd>
                    </div>
                  </dl>

                  <div className="fwpReviewContentBox">
                    <strong>Review Content</strong>
                    <div className="fwpQuoteBox">
                      <p>&ldquo;{selectedReview.text}&rdquo;</p>
                    </div>
                  </div>

                  <div className="fwpDashboardInfo">
                    Review decisions are managed on the dedicated moderation page.
                  </div>
                  <Link className="fwpDashboardReviewLink" href="/Admin/reviewmoderation">
                    View in Review Moderation →
                  </Link>
                </div>
              ) : (
                <div className="fwpEmptyDetail">
                  <p>Select a recent review to see its details.</p>
                </div>
              )}
            </div>
          </div>

          {/* Footer */}
          <footer className="fwpAdminFooter">
            <span>FairWork Pulse — A fairer workplace for everyone</span>
            <div className="fwpFooterLinks">
              <a href="#privacy">Privacy</a>
              <a href="#terms">Terms</a>
              <a href="#help">Help</a>
            </div>
          </footer>
        </main>
      </div>
    </div>
  );
}