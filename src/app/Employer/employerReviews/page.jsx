"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import EmployerNavbar from "../../Components/EmployerNavbar";
import { fetchAuthSession, getRole } from "../../fairwork-auth";
import "./employerReviews.css";

const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL || "https://jx2nbjvuck.execute-api.us-east-1.amazonaws.com/poc").replace(/\/$/, "");

function formatDate(value) {
  if (!value) return "Date unavailable";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "Date unavailable" : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

async function getToken() {
  const session = await fetchAuthSession();
  const token = session.tokens?.idToken?.toString();
  if (!token) throw new Error("Your session has expired. Please sign in again.");
  return token;
}

async function request(path, options = {}) {
  const token = await getToken();
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    cache: "no-store",
    headers: { Authorization: `Bearer ${token}`, ...(options.body ? { "Content-Type": "application/json" } : {}), ...options.headers },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success === false) throw new Error(data.message || `Request failed (HTTP ${res.status}).`);
  return data;
}

export default function EmployerReviewsPage() {
  const [reviews, setReviews] = useState([]);
  const [company, setCompany] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [rating, setRating] = useState("all");
  const [sort, setSort] = useState("newest");
  const [reply, setReply] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadReviews = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const role = await getRole();
      if (role !== "EMPLOYER") throw new Error("Employer access required. Sign in with your employer account.");
      const data = await request("/employer/reviews");
      setCompany(data.company || null);
      const items = Array.isArray(data.reviews) ? data.reviews : [];
      setReviews(items);
      setSelectedId(old => items.some(r => r.reviewId === old) ? old : (items[0]?.reviewId ?? null));
    } catch (err) { setError(err.message || "Unable to load reviews."); setReviews([]); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadReviews(); }, [loadReviews]);
  const selected = reviews.find(r => r.reviewId === selectedId) || null;
  useEffect(() => { setReply(""); setNotice(""); }, [selectedId]);
  const pending = reviews.filter(r => !r.employerResponse).length;
  const filtered = useMemo(() => reviews.filter(r => {
    if (tab === "pending" && r.employerResponse) return false;
    if (tab === "responded" && !r.employerResponse) return false;
    if (rating !== "all" && Number(r.rating) !== Number(rating)) return false;
    const haystack = `${r.reviewTitle || ""} ${r.reviewText || ""}`.toLowerCase();
    return haystack.includes(search.trim().toLowerCase());
  }).sort((a,b) => sort === "oldest" ? new Date(a.submittedAt) - new Date(b.submittedAt) : new Date(b.submittedAt) - new Date(a.submittedAt)), [reviews,tab,rating,search,sort]);

  async function submitReply(e) {
    e.preventDefault(); setError(""); setNotice("");
    const responseText = reply.trim();
    if (!selected || selected.employerResponse) return;
    if (responseText.length < 10 || responseText.length > 3000) { setError("Response must contain 10–3,000 characters."); return; }
    setSubmitting(true);
    try {
      await request(`/employer/reviews/${selected.reviewId}/response`, { method: "POST", body: JSON.stringify({ responseText }) });
      await loadReviews();
      setNotice("Your response has been published."); setReply("");
    } catch (err) { setError(err.message || "Unable to publish response."); }
    finally { setSubmitting(false); }
  }

  function exportCsv() {
    const escape = v => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = [["Review ID","Date","Title","Rating","Review","Employer response"], ...filtered.map(r => [r.reviewId,formatDate(r.submittedAt),r.reviewTitle,r.rating,r.reviewText,r.employerResponse?.responseText || ""])];
    const csv = "\uFEFF" + rows.map(row => row.map(escape).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = `employer-reviews-${company?.companyId || "company"}.csv`; a.click(); URL.revokeObjectURL(url);
  }

  return (
    <div className="fwpEmployerReviews-shell">
      <EmployerNavbar searchQuery={search} onSearchChange={setSearch} />
      <div className="fwpEmployerReviews-body"><main className="fwpEmployerReviews-main"><div className="fwpReviewsSplitWrapper">
        <div className="fwpReviewFeedCol">
          <div className="fwpPageTopHeader"><div><h1>Employee Reviews</h1><p>Feedback from employees at {company?.name || "your company"}</p></div>
            <div className="fwpPageTopActions"><div className="fwpCompanyBadgePill"><span className="fwpBadgeDot">{company?.name?.charAt(0) || "C"}</span><span>{company?.name || "Employer"}</span></div><button type="button" className="fwpExportBtn" onClick={exportCsv} disabled={!filtered.length}>↓ Export</button></div>
          </div>
          <div className="fwpTabsBar">
            <button type="button" className={`fwpTabBtn ${tab === "all" ? "active" : ""}`} onClick={() => setTab("all")}>All ({reviews.length})</button>
            <button type="button" className={`fwpTabBtn ${tab === "pending" ? "active" : ""}`} onClick={() => setTab("pending")}>Needs Response {pending > 0 && <span className="fwpCountPill">{pending}</span>}</button>
            <button type="button" className={`fwpTabBtn ${tab === "responded" ? "active" : ""}`} onClick={() => setTab("responded")}>Responded</button>
          </div>
          <div className="fwpFilterBar"><div className="fwpFilterSearchInput"><input placeholder="Search reviews..." value={search} onChange={e => setSearch(e.target.value)} /></div>
            <div className="fwpFilterSelects"><select className="fwpSelect" value={sort} onChange={e => setSort(e.target.value)}><option value="newest">Sort: Newest First</option><option value="oldest">Sort: Oldest First</option></select>
              <select className="fwpSelect" value={rating} onChange={e => setRating(e.target.value)}><option value="all">All Ratings</option>{[5,4,3,2,1].map(n => <option key={n} value={n}>{n} Stars</option>)}</select></div></div>
          {error && <div role="alert" style={{ padding: 12, color: "#b91c1c" }}>{error}</div>}
          {notice && <div role="status" style={{ padding: 12, color: "#166534" }}>{notice}</div>}
          <div className="fwpReviewCardList">
            {loading ? <div className="fwpNoReviewsFound"><p>Loading reviews...</p></div> : filtered.length === 0 ? <div className="fwpNoReviewsFound"><p>{reviews.length ? "No reviews match your filters." : "No published reviews are available for this company yet."}</p></div> : filtered.map(item => (
              <div key={item.reviewId} className={`fwpReviewCard ${selectedId === item.reviewId ? "selected" : ""}`} onClick={() => setSelectedId(item.reviewId)} role="button" tabIndex={0} onKeyDown={e => { if (e.key === "Enter") setSelectedId(item.reviewId); }}>
                <div className="fwpReviewCardHeader"><div className="fwpAuthorMeta"><div className="fwpAvatarCircle">◯</div><div><strong>Anonymous Employee</strong><small>{formatDate(item.submittedAt)}</small></div></div>
                  <div className="fwpCardRight"><div className="fwpStars">{[1,2,3,4,5].map(n => <span key={n} className={n <= Number(item.rating) ? "active" : ""}>★</span>)}</div><div className="fwpBadgesRow"><span className="fwpStatusTag approved">Published</span><span className={`fwpStatusTag ${item.employerResponse ? "responded" : "pending"}`}>{item.employerResponse ? "Responded" : "Needs Response"}</span></div></div></div>
                {item.reviewTitle && <strong>{item.reviewTitle}</strong>}<p className="fwpReviewSnippet">“{item.reviewText}”</p>
                <div className="fwpReviewCardFooter"></div>
              </div>
            ))}
          </div>
          <div className="fwpPaginationBar"><span>Showing {filtered.length} of {reviews.length} reviews (API returns up to 100)</span><button type="button" className="fwpOutlineActionBtn" onClick={loadReviews} disabled={loading}>Refresh</button></div>
        </div>
        <div className="fwpReviewDetailCol">{selected ? <div className="fwpDetailPanel"><h2>Review Details</h2>
          <div className="fwpDetailAuthorRow"><div className="fwpDetailAuthorInfo"><div className="fwpAvatarCircle large">◯</div><div><strong>Anonymous Employee</strong><small>{formatDate(selected.submittedAt)}</small></div></div><div className="fwpDetailRating"><div className="fwpStars">{[1,2,3,4,5].map(n => <span key={n} className={n <= Number(selected.rating) ? "active" : ""}>★</span>)}</div><small>{selected.rating} of 5</small></div></div>
          {selected.reviewTitle && <h3>{selected.reviewTitle}</h3>}<div className="fwpDetailQuoteBox"><p>“{selected.reviewText}”</p></div>
          <div className="fwpDetailStatusRow"><span className="fwpStatusTagLabel">Status</span><span className="fwpStatusTag approved">Published</span><span className={`fwpStatusTag ${selected.employerResponse ? "responded" : "pending"}`}>{selected.employerResponse ? "Responded" : "Not responded"}</span></div>
          {selected.employerResponse ? <div className="fwpOfficialResponseCard"><div className="fwpOfficialResponseHeader"><div><strong>Your Official Response</strong><small>{formatDate(selected.employerResponse.respondedAt)}</small></div></div><p>“{selected.employerResponse.responseText}”</p><small>.</small></div> :
            <form className="fwpWriteResponseSection" onSubmit={submitReply}><h3>Write a response</h3><textarea rows={5} placeholder="Type your response to this review..." value={reply} onChange={e => setReply(e.target.value)} maxLength={3000} /><div className="fwpResponseFormActions"><button type="submit" className="fwpSubmitResponseBtn" disabled={submitting || reply.trim().length < 10}>{submitting ? "Publishing..." : "Submit Response"}</button></div></form>}
          <div className="fwpReviewInfoBox"><h3>Review Information</h3><dl className="fwpInfoList"><div><dt>Submitted</dt><dd>{formatDate(selected.submittedAt)}</dd></div><div><dt>Review ID</dt><dd>{selected.reviewId}</dd></div><div><dt>Status</dt><dd className="greenText">Published</dd></div><div><dt>Response</dt><dd className={selected.employerResponse ? "blueText" : "orangeText"}>{selected.employerResponse ? "Responded" : "Not responded"}</dd></div></dl></div>
        </div> : <div className="fwpEmptyDetailPanel"><p>{loading ? "Loading..." : "Select a review from the left to view details and respond."}</p></div>}</div>
      </div></main></div>
    </div>
  );
}
