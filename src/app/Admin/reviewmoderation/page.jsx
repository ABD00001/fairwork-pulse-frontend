"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getRole, fetchAuthSession } from "../../fairwork-auth";
import AdminNavbar from "../../Components/AdminNavbar";
import "./reviewmoderation.css";

function Icon({ name, size = 18, ...props }) {
  const paths = {
    search: (
      <>
        <circle cx="11" cy="11" r="8" />
        <line x1="21" y1="21" x2="16.65" y2="16.65" />
      </>
    ),
    building: (
      <>
        <rect x="4" y="2" width="16" height="20" rx="2" ry="2" />
        <path d="M9 22v-4h6v4" />
        <path d="M8 6h.01" />
        <path d="M16 6h.01" />
        <path d="M12 6h.01" />
        <path d="M8 10h.01" />
        <path d="M16 10h.01" />
        <path d="M12 10h.01" />
        <path d="M8 14h.01" />
        <path d="M16 14h.01" />
        <path d="M12 14h.01" />
      </>
    ),
    calendar: (
      <>
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
        <line x1="16" y1="2" x2="16" y2="6" />
        <line x1="8" y1="2" x2="8" y2="6" />
        <line x1="3" y1="10" x2="21" y2="10" />
      </>
    ),
    user: (
      <>
        <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="10" />
        <polyline points="12 6 12 12 16 14" />
      </>
    ),
    check: <path d="M20 6L9 17l-5-5" />,
    close: <path d="M18 6L6 18M6 6l12 12" />,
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
      {paths[name] || paths.building}
    </svg>
  );
}

const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL || "").replace(/\/$/, "");
const tabs = { pending: "PENDING", approved: "APPROVED", rejected: "REJECTED" };
const formatDate = (value) => value ? new Date(value).toLocaleDateString("en-GB") : "—";
const mapReview = (r) => ({
  id: r.reviewId, company: r.companyName || "Unknown company", industry: "—",
  country: "—", rating: Number(r.rating) || 0,
  status: r.moderationStatus || "FLAGGED", submittedDate: formatDate(r.submittedAt),
  submittedAt: r.submittedAt, timeAgo: formatDate(r.submittedAt),
  reviewer: "Anonymous", reviewerType: "Employee",
  text: r.reviewText || "", title: r.reviewTitle || "", reason: r.moderationReason || "",
});

export default function ReviewModerationPage() {
  const router = useRouter();
  const [reviewsList, setReviewsList] = useState([]);
  const [selectedReview, setSelectedReview] = useState(null);
  const [activeTab, setActiveTab] = useState("pending");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState("Newest First");
  const [counts, setCounts] = useState({ pending: 0, approved: 0, rejected: 0 });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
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

  async function loadReviews(tab = activeTab) {
    const results = await Promise.all(Object.entries(tabs).map(async ([key, status]) => {
      const data = await adminRequest(`/admin/reviews/flagged?status=${status}`);
      return [key, data];
    }));
    const dataByTab = Object.fromEntries(results);
    setCounts(Object.fromEntries(results.map(([key, data]) => [key, Number(data.total ?? data.count ?? 0)])));
    const list = (dataByTab[tab]?.reviews || []).map(mapReview);
    setReviewsList(list);
    setSelectedReview((previous) => list.find((r) => r.id === previous?.id) || list[0] || null);
  }

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true); setError("");
      try {
        const role = await getRole();
        if (!active) return;
        if (role !== "ADMIN") { router.replace("/Login"); return; }
        await loadReviews(activeTab);
      } catch (e) { if (active) setError(e.message || "Unable to load reviews."); }
      finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [activeTab, router]);

  const filteredReviews = reviewsList.filter((r) =>
    `${r.company} ${r.title} ${r.text}`.toLowerCase().includes(searchQuery.toLowerCase())
  ).sort((a, b) => sortOrder === "Oldest First"
    ? new Date(a.submittedAt) - new Date(b.submittedAt)
    : new Date(b.submittedAt) - new Date(a.submittedAt));

  async function moderate(action) {
    if (!selectedReview || busy || activeTab !== "pending") return;
    setBusy(true); setError("");
    try {
      await adminRequest(`/admin/reviews/${selectedReview.id}/${action}`, { method: "POST" });
      await loadReviews(activeTab);
    } catch (e) { setError(e.message || `Unable to ${action} review.`); }
    finally { setBusy(false); }
  }
  const handleApprove = () => moderate("approve");
  const handleReject = () => moderate("reject");

  return (
    <div className="fwpReviewMod-shell">
      {/* Centralized Admin Navigation */}
      <AdminNavbar />

      <div className="fwpReviewMod-body">
        {/* Main Content Area */}
        <main className="fwpReviewMod-main">
          {/* Title & Top Search / Sort Controls */}
          <div className="fwpModPageHeader">
            <div>
              <h1>Review Moderation</h1>
              <p>Review submitted workplace feedback before publication.</p>
            </div>

            <div className="fwpModTopControls">
              <div className="fwpModSearchInput">
                <Icon name="search" size={14} />
                <input
                  type="text"
                  placeholder="Search reviews..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <select value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} className="fwpModSortSelect">
                <option>Newest First</option>
                <option>Oldest First</option>
              </select>
            </div>
          </div>

          {/* Moderation Status Tabs */}
          <div className="fwpModTabsBar">
            <button
              type="button"
              className={`fwpModTabBtn ${activeTab === "pending" ? "active" : ""}`}
              onClick={() => setActiveTab("pending")}
            >
              Pending ({counts.pending})
            </button>
            <button
              type="button"
              className={`fwpModTabBtn ${activeTab === "approved" ? "active" : ""}`}
              onClick={() => setActiveTab("approved")}
            >
              Approved ({counts.approved})
            </button>
            <button
              type="button"
              className={`fwpModTabBtn ${activeTab === "rejected" ? "active" : ""}`}
              onClick={() => setActiveTab("rejected")}
            >
              Rejected ({counts.rejected})
            </button>
          </div>

          {error && <p role="alert" style={{ color: "#b91c1c" }}>{error}</p>}
          {loading && <p>Loading reviews...</p>}
          {/* Split Content View */}
          <div className="fwpModSplitGrid">
            {/* Left: Moderation Feed List */}
            <div className="fwpModFeedCol">
              {filteredReviews.length === 0 ? (
                <div className="fwpNoReviewsBox">
                  <p>No reviews match the selected status or search.</p>
                </div>
              ) : (
                filteredReviews.map((item) => (
                  <div
                    key={item.id}
                    className={`fwpModReviewCard ${selectedReview?.id === item.id ? "selected" : ""}`}
                    onClick={() => setSelectedReview(item)}
                  >
                    <div className="fwpModCardHeader">
                      <div className="fwpModCompanyBadge">
                        <Icon name="building" size={16} />
                      </div>
                      <div className="fwpModCardMeta">
                        <strong>{item.company}</strong>
                        <p className="fwpModCardSnippet">{item.text}</p>
                        <small>{item.timeAgo}</small>
                      </div>

                      <div className="fwpCardRightRating">
                        <div className="fwpStarsRow">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <span key={s} className={s <= item.rating ? "active" : ""}>★</span>
                          ))}
                        </div>
                        <span className="fwpArrowIcon">&rsaquo;</span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Right: Detailed Moderation Panel */}
            <div className="fwpModDetailCol">
              {selectedReview ? (
                <div className="fwpModDetailPanel">
                  {/* Company Header Row */}
                  <div className="fwpModPanelTop">
                    <div className="fwpCompanyDetailsGroup">
                      <div className="fwpBigBuildingSquare">
                        <Icon name="building" size={22} />
                      </div>
                      <div>
                        <h2>{selectedReview.company}</h2>
                        <small>{selectedReview.industry} · {selectedReview.country}</small>
                      </div>
                    </div>

                    <div className="fwpPendingBadgePill">
                      <Icon name="clock" size={13} />
                      <div>
                        <strong>{activeTab === "pending" ? "Pending" : activeTab === "approved" ? "Approved" : "Rejected"}</strong>
                        <small>Submitted {selectedReview.timeAgo}</small>
                      </div>
                    </div>
                  </div>

                  {/* Triple Box Grid */}
                  <div className="fwpTripleMetaGrid">
                    <div className="fwpMetaBox">
                      <span className="fwpMetaLabel">OVERALL RATING</span>
                      <div className="fwpStarsRow large">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <span key={s} className={s <= selectedReview.rating ? "active" : ""}>★</span>
                        ))}
                      </div>
                    </div>

                    <div className="fwpMetaBox">
                      <span className="fwpMetaLabel">SUBMITTED</span>
                      <div className="fwpMetaValRow">
                        <Icon name="calendar" size={14} />
                        <strong>{selectedReview.submittedDate}</strong>
                      </div>
                    </div>

                    <div className="fwpMetaBox">
                      <span className="fwpMetaLabel">REVIEWER</span>
                      <div className="fwpMetaValRow">
                        <Icon name="user" size={14} />
                        <strong>{selectedReview.reviewer}</strong>
                        <small>/ {selectedReview.reviewerType}</small>
                      </div>
                    </div>
                  </div>

                  {/* Review Content Box */}
                  <div className="fwpFullContentSection">
                    <span className="fwpSectionLabel">REVIEW CONTENT</span>
                    <div className="fwpFullQuoteBox">
                      <p>&ldquo;{selectedReview.text}&rdquo;</p>
                    </div>
                  </div>

                  {/* Decision Action Footer */}
                  <div className="fwpModerationDecisionFooter">
                    <div>
                      <strong>Moderation Decision</strong>
                      <small>{activeTab === "pending" ? "Approve to publish or reject this flagged review." : "This review has already been moderated."}</small>
                    </div>

                    {activeTab === "pending" && <div className="fwpDecisionBtnRow">
                      <button type="button" className="fwpModRejectBtn" onClick={handleReject} disabled={busy || loading}>
                        <Icon name="close" size={15} /> Reject
                      </button>
                      <button type="button" className="fwpModApproveBtn" onClick={handleApprove} disabled={busy || loading}>
                        <Icon name="check" size={15} /> Approve
                      </button>
                    </div>}
                  </div>
                </div>
              ) : (
                <div className="fwpEmptyDetailPanel">
                  <p>Select a review from the left to view its details.</p>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}