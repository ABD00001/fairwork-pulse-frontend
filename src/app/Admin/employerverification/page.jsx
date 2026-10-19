"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { fetchAuthSession, getRole } from "../../fairwork-auth";
import AdminNavbar from "../../Components/AdminNavbar";
import "./employerverification.css";

const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL || "https://jx2nbjvuck.execute-api.us-east-1.amazonaws.com/poc").replace(/\/+$/, "");

function formatDate(value) {
  if (!value) return "7 days from generation";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
}

export default function EmployerVerificationPage() {
  const router = useRouter();
  const [companies, setCompanies] = useState([]);
  const [companyId, setCompanyId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [codes, setCodes] = useState([]);
  const [expiry, setExpiry] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function api(path, options = {}) {
    const session = await fetchAuthSession();
    const token = session.tokens?.idToken?.toString();
    if (!token) throw new Error("Your session expired. Please sign in again.");
    const response = await fetch(`${API_BASE}${path}`, {
      ...options,
      cache: "no-store",
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json", ...(options.headers || {}) },
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.success === false) throw new Error(data.message || `Request failed (HTTP ${response.status}).`);
    return data;
  }

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const role = await getRole();
        if (!active) return;
        if (role !== "ADMIN") { router.replace("/Login"); return; }
        const data = await api("/companies");
        if (!active) return;
        const list = Array.isArray(data.companies) ? data.companies.filter(Boolean) : [];
        setCompanies(list);
        setCompanyId(list[0] ? String(list[0].companyId) : "");
      } catch (err) {
        if (active) setError(err.message || "Unable to load companies.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [router]);

  const selectedCompany = companies.find(c => String(c.companyId) === companyId);
  const inactive = selectedCompany?.status?.toUpperCase() === "INACTIVE";

  async function generate(event) {
    event.preventDefault();
    if (!selectedCompany || inactive || generating) return;
    setGenerating(true);
    setError("");
    setNotice("");
    setCodes([]);
    setExpiry("");
    try {
      const data = await api(`/admin/companies/${encodeURIComponent(companyId)}/employer-codes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quantity: Number(quantity) }),
      });
      const rawCodes = Array.isArray(data.codes) ? data.codes : data.code ? [data.code] : [];
      const generated = rawCodes.map(item => typeof item === "string" ? item : item?.code || item?.plainCode || item?.value).filter(Boolean);
      if (!generated.length) throw new Error("The API did not return any readable codes. Check its response format.");
      setCodes(generated);
      setExpiry(data.expiresAt || rawCodes[0]?.expiresAt || "");
      setNotice("Employer registration codes generated. Copy them now; they cannot be retrieved later.");
    } catch (err) {
      setError(err.message || "Unable to generate employer codes.");
    } finally {
      setGenerating(false);
    }
  }

  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      setNotice("Copied to clipboard. Share codes securely with the intended employer.");
    } catch {
      setError("Unable to copy automatically. Select and copy the code manually.");
    }
  }

  return (
    <div className="fwpAdmin-shell">
      <AdminNavbar />
      <div className="fwpAdmin-body">
        <main className="fwpAdmin-main fwpEV-main">
          <div className="fwpAdmin-titleRow">
            <h1>Employer Verification</h1>
            <p>Generate secure registration codes for employers to claim their company account.</p>
          </div>

          <div className="fwpEV-summary">
            <div><span>Code validity</span><strong>7 days</strong><small>From generation</small></div>
            <div><span>Active code limit</span><strong>3</strong><small>Per company</small></div>
            <div><span>Access</span><strong>Admin only</strong><small>Codes shown once</small></div>
          </div>

          {error && <div className="fwpEV-alert fwpEV-error" role="alert">{error}</div>}
          {notice && <div className="fwpEV-alert fwpEV-success" role="status">{notice}</div>}

          <div className="fwpEV-grid">
            <section className="fwpEV-card">
              <div className="fwpEV-cardHead"><h2>Generate Registration Codes</h2><p>Choose the company the employer will register against.</p></div>
              {loading ? <p>Loading companies...</p> : (
                <form onSubmit={generate}>
                  <label className="fwpEV-label" htmlFor="fwpEV-company">Company</label>
                  <select id="fwpEV-company" className="fwpEV-control" value={companyId} onChange={e => { setCompanyId(e.target.value); setCodes([]); setExpiry(""); setNotice(""); setError(""); }} required>
                    {companies.length === 0 && <option value="">No companies available</option>}
                    {companies.map(c => <option key={c.companyId} value={String(c.companyId)}>{c.name} ({c.status || "Unknown"})</option>)}
                  </select>
                  {selectedCompany && <div className="fwpEV-companyInfo"><div><strong>{selectedCompany.name}</strong><span>{[selectedCompany.industry, selectedCompany.location].filter(Boolean).join(" · ") || "Registered company"}</span></div><span className={`fwpEV-status ${inactive ? "inactive" : "active"}`}>{selectedCompany.status || "Unknown"}</span></div>}
                  {inactive && <div className="fwpEV-alert fwpEV-warning">This company is inactive. Reactivate it in Company Management before issuing new employer codes.</div>}
                  <label className="fwpEV-label" htmlFor="fwpEV-quantity">Number of codes</label>
                  <select id="fwpEV-quantity" className="fwpEV-control" value={quantity} onChange={e => setQuantity(Number(e.target.value))}>
                    <option value={1}>1 code</option><option value={2}>2 codes</option><option value={3}>3 codes</option>
                  </select>
                  <p className="fwpEV-help">Up to 3 active codes per company. The API may reject a request if existing unused codes already reach the limit.</p>
                  <button className="fwpEV-primary" type="submit" disabled={!selectedCompany || inactive || generating}>{generating ? "Generating..." : "Generate Employer Codes"}</button>
                </form>
              )}
            </section>

            <section className="fwpEV-card">
              <div className="fwpEV-cardHead"><h2>Generated Codes</h2><p>Share these one-time codes privately with the intended employer.</p></div>
              {codes.length ? <>
                <div className="fwpEV-codeList">{codes.map((code, index) => <div className="fwpEV-code" key={`${code}-${index}`}><code>{code}</code><button type="button" onClick={() => copy(code)}>Copy</button></div>)}</div>
                <p className="fwpEV-expiry">Expires: <strong>{formatDate(expiry)}</strong></p>
                <button type="button" className="fwpEV-secondary" onClick={() => copy(codes.join("\n"))}>Copy All Codes</button>
                <div className="fwpEV-alert fwpEV-warning">Keep these codes safe. Once you leave this page, they cannot be retrieved.</div>
              </> : <div className="fwpEV-empty"><div className="fwpEV-emptyIcon">#</div><strong>No new codes generated</strong><p>Choose a company and generate codes to display them here.</p></div>}
            </section>
          </div>
          <div className="fwpEV-note"><strong>How it works</strong><p>Admin generates a code → Employer registers and redeems it → The backend verifies the code and associates the employer with the company.</p></div>
        </main>
      </div>
    </div>
  );
}
