
"use client";

import Link from "next/link";
import Sidebar from "../Components/Sidebar";
import { useCallback, useEffect, useState } from "react";
import { fetchAuthSession } from "../fairwork-auth";
import "./myreviews.css";

const API_BASE = (
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "https://jx2nbjvuck.execute-api.us-east-1.amazonaws.com/poc"
).replace(/\/+$/, "");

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
    pulse: <path d="M2 12h4l3-8 4 16 3-12 2 4h4" />,
    menu: <path d="M4 6h16M4 12h16M4 18h16" />,
    close: <path d="M18 6L6 18M6 6l12 12" />,
    check: <path d="M20 6L9 17l-5-5" />,
    clock: (
      <>
        <circle cx="12" cy="12" r="10" />
        <polyline points="12 6 12 12 16 14" />
      </>
    ),
    xCircle: (
      <>
        <circle cx="12" cy="12" r="10" />
        <line x1="15" y1="9" x2="9" y2="15" />
        <line x1="9" y1="9" x2="15" y2="15" />
      </>
    ),
    edit: (
      <>
        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-7" />
        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
      </>
    ),
    dots: (
      <>
        <circle cx="12" cy="12" r="1" />
        <circle cx="12" cy="5" r="1" />
        <circle cx="12" cy="19" r="1" />
      </>
    ),
    building: (
      <>
        <rect x="4" y="2" width="16" height="20" rx="2" ry="2" />
        <path d="M9 22v-4h6v4" />
        <path d="M8 6h.01M16 6h.01M8 10h.01M16 10h.01M8 14h.01M16 14h.01" />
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

function normalizeReview(review) {
  const rawStatus = String(
    review.status ?? review.moderationStatus ?? "UNKNOWN"
  ).toUpperCase();

  let status;

  if (["APPROVED", "PUBLISHED"].includes(rawStatus)) {
    status = "Approved";
  } else if (
   ["PENDING", "PENDING_ANALYSIS", "PENDING_REVIEW", "FLAGGED", "UNDER_REVIEW"].includes(rawStatus)
  ) {
    status = "Pending";
  } else if (
  ["REJECTED", "NOT_PUBLISHED", "UNPUBLISHED", "HUMAN_REJECTED"].includes(rawStatus)
  ) {
    status = "Not Published";
  } else if (rawStatus === "CLEAN") {
    status = "Clean (awaiting publication status)";
  } else {
    status = rawStatus;
  }

  const fullText = String(
    review.reviewText ??
    review.review_text ??
    review.fullText ??
    review.text ??
    ""
  );

  const dateValue =
    review.createdAt ??
    review.created_at ??
    review.submittedAt ??
    review.submitted_at;

  const date = dateValue ? new Date(dateValue) : null;

  const validDate = date && !Number.isNaN(date.getTime());

  return {
    id: review.id ?? review.reviewId ?? review.review_id,
    company:
      review.companyName ??
      review.company_name ??
      review.company?.name ??
      (review.companyId
        ? `Company #${review.companyId}`
        : "Company unavailable"),
    category: review.category ?? review.sector ?? "",
    fullText,
    snippet:
      fullText.length > 90
        ? `${fullText.slice(0, 90)}…`
        : fullText,
    rating: Number(review.rating ?? 0),
    status,
    response:
      review.employerResponse || review.employer_response
        ? "Yes"
        : "No",
    submitted: validDate
      ? date.toLocaleDateString("en-GB", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      : "—",
    timestamp: validDate ? date.getTime() : 0,
  };
}

function statusClass(status) {
  if (status === "Approved") return "approved";
  if (status === "Pending") return "pending";
  if (status === "Not Published") return "rejected";
  return "pending";
}

function RatingStars({ rating }) {
  return (
    <div className="fwpTableStars">
      {[1, 2, 3, 4, 5].map((star) => (
        <span
          key={star}
          className={star <= rating ? "active" : ""}
        >
          ★
        </span>
      ))}
    </div>
  );
}

export default function MyReviews() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedReview, setSelectedReview] = useState(null);

  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reviewError, setReviewError] = useState("");

  const loadReviews = useCallback(async (signal) => {
    setLoading(true);
    setReviewError("");

    try {
      const session = await fetchAuthSession();
      const token = session.tokens?.idToken?.toString();

      if (!token) {
        throw new Error("Please sign in to view your reviews.");
      }

      const response = await fetch(
        `${API_BASE}/employee/reviews`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
          cache: "no-store",
          signal,
        }
      );

      const body = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          body.message ||
          body.error ||
          `Reviews API returned HTTP ${response.status}. The employee reviews endpoint may not be deployed yet.`
        );
      }

      const rows = Array.isArray(body)
        ? body
        : body.reviews ?? body.items ?? body.data?.reviews;

      if (!Array.isArray(rows)) {
        throw new Error(
          "Unexpected employee reviews API response format."
        );
      }

      const normalized = rows
        .map(normalizeReview)
        .sort((a, b) => b.timestamp - a.timestamp);

      if (!signal?.aborted) {
        setReviews(normalized);
      }
    } catch (error) {
      if (error.name !== "AbortError" && !signal?.aborted) {
        setReviews([]);
        setReviewError(
          error.message || "Unable to load your reviews."
        );
      }
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    loadReviews(controller.signal);

    return () => controller.abort();
  }, [loadReviews]);

  const approvedCount = reviews.filter(
    (review) => review.status === "Approved"
  ).length;

  const pendingCount = reviews.filter(
    (review) => review.status === "Pending"
  ).length;

  const notPublishedCount = reviews.filter(
    (review) => review.status === "Not Published"
  ).length;

  return (
    <div className="fwpEmployee-shell">
      {/* Header */}
      <header className="fwpEmployee-header">
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
          }}
        >
          <button
            type="button"
            className="fwpEmployee-menuToggle"
            aria-label="Toggle Navigation"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            <Icon
              name={sidebarOpen ? "close" : "menu"}
              size={22}
            />
          </button>

          <Link href="/" className="fwpEmployee-brand">
            <span className="fwpEmployee-brandRow">
              <span className="fwpEmployee-brandIcon">
                <Icon name="pulse" size={21} />
              </span>

              <span>
                FairWork
                <span className="fwpEmployee-brandAccent">
                  Pulse
                </span>
              </span>
            </span>

            <small className="fwpBrandSubtitle">
              People • Feedback • Better Workplaces
            </small>
          </Link>
        </div>

        <div className="fwpEmployee-headerActions desktop-only">
          <button
            type="button"
            className="fwpEmployee-notificationButton"
            aria-label="Open notifications"
          >
            <Icon name="bell" size={18} />
          </button>

          <div className="fwpEmployee-account">
            <div className="fwpAvatarCircle">E</div>

            <span>
              <strong>Employee</strong>
              <small>Employee Account</small>
            </span>

            <span
              aria-hidden="true"
              style={{
                fontSize: "12px",
                color: "#64748b",
              }}
            >
              ⌄
            </span>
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
          {/* Page heading */}
          <div className="fwpPageTitleBar">
            <div>
              <h1>My Reviews</h1>
              <p>
                Track your submitted reviews and their status
              </p>
            </div>

            <Link
              href="/employeeReview"
              className="fwpWriteBtn"
            >
              <Icon name="edit" size={16} />
              Write a Review
            </Link>
          </div>

          {/* API status */}
          <div
            role="status"
            style={{
              marginBottom: "16px",
              display: "flex",
              alignItems: "center",
              gap: "12px",
              flexWrap: "wrap",
            }}
          >
            <span>
              {loading
                ? "Loading your reviews..."
                : reviewError
                ? reviewError
                : "Reviews retrieved from FairWork Pulse."}
            </span>

            <button
              type="button"
              onClick={() => loadReviews()}
              disabled={loading}
              style={{
                padding: "7px 14px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                background: "#ffffff",
                cursor: loading ? "wait" : "pointer",
              }}
            >
              {loading ? "Loading..." : "Refresh"}
            </button>
          </div>

          {/* Statistics */}
          <div className="fwpStatsGrid">
            <div className="fwpStatCard">
              <div className="fwpStatIcon blue">
                <Icon name="document" size={20} />
              </div>

              <div>
                <small>Total Reviews</small>
                <strong>{reviews.length}</strong>
              </div>
            </div>

            <div className="fwpStatCard">
              <div className="fwpStatIcon green">
                <Icon name="check" size={20} />
              </div>

              <div>
                <small>Approved</small>
                <strong>{approvedCount}</strong>
              </div>
            </div>

            <div className="fwpStatCard">
              <div className="fwpStatIcon orange">
                <Icon name="clock" size={20} />
              </div>

              <div>
                <small>Pending</small>
                <strong>{pendingCount}</strong>
              </div>
            </div>

            <div className="fwpStatCard">
              <div className="fwpStatIcon red">
                <Icon name="xCircle" size={20} />
              </div>

              <div>
                <small>Not Published</small>
                <strong>{notPublishedCount}</strong>
              </div>
            </div>
          </div>

          {/* Reviews table */}
          <div className="fwpTableCard">
            <div className="fwpTableWrapper">
              <table className="fwpTable">
                <thead>
                  <tr>
                    <th>COMPANY</th>
                    <th>YOUR REVIEW</th>
                    <th>RATING</th>
                    <th>STATUS</th>
                    <th>EMPLOYER RESPONSE</th>
                    <th>SUBMITTED</th>
                    <th style={{ textAlign: "right" }}>
                      ACTIONS
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {loading && (
                    <tr>
                      <td
                        colSpan={7}
                        style={{
                          padding: "32px",
                          textAlign: "center",
                        }}
                      >
                        Loading your reviews...
                      </td>
                    </tr>
                  )}

                  {!loading && reviewError && (
                    <tr>
                      <td
                        colSpan={7}
                        style={{
                          padding: "32px",
                          textAlign: "center",
                        }}
                      >
                        Unable to display reviews.
                        Please check the API error above.
                      </td>
                    </tr>
                  )}

                  {!loading &&
                    !reviewError &&
                    reviews.length === 0 && (
                      <tr>
                        <td
                          colSpan={7}
                          style={{
                            padding: "32px",
                            textAlign: "center",
                          }}
                        >
                          You haven't submitted any reviews yet.
                        </td>
                      </tr>
                    )}

                  {!loading &&
                    !reviewError &&
                    reviews.map((item, index) => (
                      <tr key={item.id ?? index}>
                        {/* Company */}
                        <td>
                          <div className="fwpCompanyCell">
                            <div className="fwpCompanyBadge">
                              <Icon
                                name="building"
                                size={16}
                              />
                            </div>

                            <div>
                              <strong>{item.company}</strong>
                              <small>{item.category}</small>
                            </div>
                          </div>
                        </td>

                        {/* Review */}
                        <td className="fwpSnippetCell">
                          {item.snippet || "No review text"}
                        </td>

                        {/* Rating */}
                        <td>
                          <RatingStars rating={item.rating} />
                        </td>

                        {/* Status */}
                        <td>
                          <span
                            className={`fwpStatusTag ${statusClass(
                              item.status
                            )}`}
                          >
                            {item.status}
                          </span>
                        </td>

                        {/* Employer response */}
                        <td>
                          <span
                            className={`fwpResponseBadge ${
                              item.response === "Yes"
                                ? "yes"
                                : "no"
                            }`}
                          >
                            {item.response}
                          </span>
                        </td>

                        {/* Date */}
                        <td className="fwpDateCell">
                          {item.submitted}
                        </td>

                        {/* Action */}
                        <td style={{ textAlign: "right" }}>
                          <div className="fwpActionCell">
                            <button
                              type="button"
                              className="fwpViewBtn"
                              onClick={() =>
                                setSelectedReview(item)
                              }
                            >
                              View
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>

            {/* Footer */}
            <div className="fwpTableFooter">
              <span>
                Showing {reviews.length} reviews
              </span>

              <div className="fwpPagination">
                <button
                  type="button"
                  className="fwpPageBtn"
                  disabled
                >
                  Previous
                </button>

                <button
                  type="button"
                  className="fwpPageBtn active"
                  disabled
                >
                  1
                </button>

                <button
                  type="button"
                  className="fwpPageBtn"
                  disabled
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Review details modal */}
      {selectedReview && (
        <dialog
          open
          className="fwpModalDialog"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedReview(null);
            }
          }}
        >
          <div className="fwpModalCard">
            <div className="fwpModalHeader">
              <div>
                <h2>{selectedReview.company}</h2>

                <small>
                  {selectedReview.category}
                  {selectedReview.category ? " · " : ""}
                  Submitted {selectedReview.submitted}
                </small>
              </div>

              <button
                type="button"
                className="fwpCloseBtn"
                aria-label="Close review details"
                onClick={() => setSelectedReview(null)}
              >
                ×
              </button>
            </div>

            <div className="fwpModalBody">
              <div
                style={{
                  display: "flex",
                  gap: "12px",
                  marginBottom: "16px",
                  alignItems: "center",
                  flexWrap: "wrap",
                }}
              >
                <span
                  className={`fwpStatusTag ${statusClass(
                    selectedReview.status
                  )}`}
                >
                  {selectedReview.status}
                </span>

                <RatingStars
                  rating={selectedReview.rating}
                />
              </div>

              <p className="fwpModalText">
                {selectedReview.fullText ||
                  "No review text available."}
              </p>
            </div>
          </div>
        </dialog>
      )}
    </div>
  );
}
