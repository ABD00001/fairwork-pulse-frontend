"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getCurrentUser } from "../../fairwork-auth";
import { fetchAuthSession, getRole } from "../../fairwork-auth";
import EmployerNavbar from "../../Components/EmployerNavbar";
import "./employeeverification.css";

const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL || "https://jx2nbjvuck.execute-api.us-east-1.amazonaws.com/poc").replace(/\/+$/, "");

export default function EmployerVerificationCodes() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [companies, setCompanies] = useState([]);
  const [companyId, setCompanyId] = useState("");
  const [quantity, setQuantity] = useState(10);
  const [generating, setGenerating] = useState(false);
  const [codes, setCodes] = useState([]);
  const [expiresAt, setExpiresAt] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await getCurrentUser();
        const role = await getRole();
        if (!active) return;
        if (role !== "EMPLOYER") {
          router.replace(role ? "/Login" : "/Login/complete");
          return;
        }
        const session = await fetchAuthSession();
        const token = session.tokens?.idToken?.toString();
        if (!token) throw new Error("Your session expired. Please sign in again.");
        const res = await fetch(`${API_BASE}/employer/company`, {
          headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
          cache: "no-store",
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.success) throw new Error(data.message || "Unable to load your companies.");
        const list = Array.isArray(data.companies) ? data.companies.filter(Boolean) : [];
        if (active) {
          setCompanies(list);
          setCompanyId(list[0] ? String(list[0].companyId) : "");
        }
      } catch (err) {
        if (active) setError(err.message || "Unable to load company access.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [router]);

  const company = companies.find(c => String(c.companyId) === companyId);
  const isInactive = company?.status === "INACTIVE";
  const canGenerate = Boolean(company) && company.status === "ACTIVE";

  async function generateCodes(event) {
    event.preventDefault();
    if (!canGenerate || generating) return;
    setGenerating(true);
    setCodes([]);
    setExpiresAt("");
    setError("");
    setMessage("");
    try {
      const session = await fetchAuthSession();
      const token = session.tokens?.idToken?.toString();
      if (!token) throw new Error("Your session expired. Please sign in again.");
      const res = await fetch(`${API_BASE}/companies/${encodeURIComponent(companyId)}/verification-codes`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ quantity: Number(quantity) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.message || `Code generation failed (HTTP ${res.status}).`);
      const generated = Array.isArray(data.codes) ? data.codes : [];
      if (!generated.length) throw new Error("The API returned no verification codes.");
      setCodes(generated);
      setExpiresAt(data.expiresAt || "");
      setMessage("Codes generated. Copy them now: they will not be displayed again after leaving this page.");
    } catch (err) {
      setError(err.message || "Could not generate codes.");
    } finally {
      setGenerating(false);
    }
  }

  async function copyCodes() {
    try {
      await navigator.clipboard.writeText(codes.join("\n"));
      setMessage("Codes copied. Store and share them securely.");
    } catch {
      setError("Copy failed. Please select and copy the codes manually.");
    }
  }

  return (
    <div className="fwpEmployer-shell">
      <EmployerNavbar />
      <div className="fwpEmployer-body">
        <main className="fwpEmployer-main">
          <div className="fwpEmployer-titleRow">
            <div>
              <h1>Employee Verification Codes</h1>
              <p>Generate one-time codes for employees to verify their workplace.</p>
            </div>
          </div>

          <section className="fwpCodesCard">
            {loading ? <p role="status">Loading your companies...</p> : (
              <>
                <form onSubmit={generateCodes}>
                  <label className="fwpCodesLabel" htmlFor="fwp-company">Company</label>
                  <select id="fwp-company" className="fwpCodesInput" value={companyId}
                    onChange={e => { setCompanyId(e.target.value); setCodes([]); setMessage(""); setError(""); }}>
                    {companies.length === 0 && <option value="">No companies available</option>}
                    {companies.map(c => <option key={c.companyId} value={String(c.companyId)}>{c.name} ({c.status || "Status unknown"})</option>)}
                  </select>

                  {isInactive && <div className="fwpCodesNotice" role="status">This company is inactive. New employee verification codes cannot be generated until an administrator reactivates it.</div>}
                  {!company && <p>No company is currently available for this employer account.</p>}

                  <label className="fwpCodesLabel" htmlFor="fwp-quantity">Number of codes</label>
                  <input id="fwp-quantity" className="fwpCodesInput" type="number" min="1" max="50" step="1"
                    value={quantity} onChange={e => setQuantity(e.target.value)} required />
                  <p className="fwpCodesHint">1–50 codes per request. Each code can be redeemed once.</p>
                  <button className="fwpCodesPrimary" type="submit" disabled={!canGenerate || generating || !Number.isInteger(Number(quantity)) || Number(quantity) < 1 || Number(quantity) > 50}>
                    {generating ? "Generating..." : "Generate Verification Codes"}
                  </button>
                </form>

                {error && <p className="fwpCodesError" role="alert">{error}</p>}
                {message && <p className="fwpCodesSuccess" role="status">{message}</p>}

                {codes.length > 0 && (
                  <div className="fwpCodesResults">
                    <div className="fwpCodesResultsHeader">
                      <h2>Generated Codes ({codes.length})</h2>
                      <button type="button" className="fwpCodesSecondary" onClick={copyCodes}>Copy All</button>
                    </div>
                    {expiresAt && <p className="fwpCodesHint">Expires: {new Date(expiresAt).toLocaleString("en-GB")}</p>}
                    <div className="fwpCodesGrid">{codes.map((code, i) => <code key={`${code}-${i}`}>{code}</code>)}</div>
                    <p className="fwpCodesHint">These codes are shown only once. Share them with the intended employees securely.</p>
                  </div>
                )}
              </>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}
