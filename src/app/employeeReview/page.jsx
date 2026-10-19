

"use client";

import Link from "next/link";
import Sidebar from "../Components/Sidebar";

import { useEffect, useState } from "react";

import { useRouter } from "next/navigation";

import { getCurrentUser } from "../fairwork-auth";

import { getRole, fetchAuthSession } from "../fairwork-auth";

import "./employeeReview.css";

const API_BASE =

  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "") ||

  "https://jx2nbjvuck.execute-api.us-east-1.amazonaws.com/poc";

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

    search: (

      <>

        <circle cx="11" cy="11" r="8" />

        <path d="m21 21-4.3-4.3" />

      </>

    ),

    check: <path d="M20 6L9 17l-5-5" />,

    info: (

      <>

        <circle cx="12" cy="12" r="10" />

        <path d="M12 16v-4M12 8h.01" />

      </>

    ),

    shield: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />,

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

function filterVerifiedCompanies(associations) {

  if (!Array.isArray(associations)) return [];

  return associations.filter((item) => {

    const verified = item.status === "VERIFIED";

    const activeEmployment = !item.endedAt;

    const notExpired =

      !item.expiresAt ||

      new Date(item.expiresAt).getTime() > Date.now();

    return (

      verified &&

      activeEmployment &&

      notExpired &&

      item.companyId != null &&

      Boolean(item.companyName)

    );

  });

}

export default function EmployeeReview() {

  const router = useRouter();

  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [rating, setRating] = useState(0);

  const [hoverRating, setHoverRating] = useState(0);

  const [reviewText, setReviewText] = useState("");

  const [company, setCompany] = useState("");

  const [agreed, setAgreed] = useState(false);

  const [submitted, setSubmitted] = useState(false);

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");

  const [companies, setCompanies] = useState([]);

  const [workplaceMessage, setWorkplaceMessage] = useState("");

  useEffect(() => {

    let active = true;

    async function loadCompanies() {

      setLoading(true);

      setError("");

      setWorkplaceMessage("");

      try {

        const currentUser = await getCurrentUser();

        const role = await getRole();

        if (!active) return;

        console.log(

          "[EmployeeReview] Signed-in username:",

          currentUser.username

        );

        console.log("[EmployeeReview] Role:", role);

        if (role !== "EMPLOYEE") {

          router.replace(

            role ? "/Login" : "/Login/complete"

          );

          return;

        }

        const session = await fetchAuthSession();

        const token = session.tokens?.idToken?.toString();

        if (!token) {

          throw new Error(

            "Your session does not contain an ID token. Please sign in again."

          );

        }

        const response = await fetch(

          `${API_BASE}/workplace-associations`,

          {

            method: "GET",

            headers: {

              Authorization: `Bearer ${token}`,

              Accept: "application/json",

            },

            cache: "no-store",

          }

        );

        const responseText = await response.text();

        let data;

        try {

          data = JSON.parse(responseText);

        } catch {

          throw new Error(

            `Invalid API response (HTTP ${response.status}).`

          );

        }

        console.log(

          "[EmployeeReview] Workplace API status:",

          response.status

        );

        console.log(

          "[EmployeeReview] Workplace API response:",

          data

        );

        if (!response.ok) {

          throw new Error(

            data.message ||

              data.error ||

              `Could not load workplaces (HTTP ${response.status}).`

          );

        }

        if (!Array.isArray(data.associations)) {

          throw new Error(

            "The API did not return a valid associations array."

          );

        }

        const verifiedCompanies = filterVerifiedCompanies(

          data.associations

        );

        console.log(

          "[EmployeeReview] Verified companies:",

          verifiedCompanies

        );

        if (!active) return;

        setCompanies(verifiedCompanies);

        if (verifiedCompanies.length === 0) {

          setCompany("");

          setWorkplaceMessage(

            "No active verified workplaces were found for your account."

          );

        } else {

          setWorkplaceMessage("");

          if (verifiedCompanies.length === 1) {

            setCompany(

              String(verifiedCompanies[0].companyId)

            );

          } else {

            setCompany((previous) =>

              verifiedCompanies.some(

                (item) =>

                  String(item.companyId) === previous

              )

                ? previous

                : ""

            );

          }

        }

      } catch (err) {

        console.error(

          "[EmployeeReview] Loading error:",

          err

        );

        if (!active) return;

        setCompanies([]);

        setCompany("");

        if (

          err.name === "UserUnAuthenticatedException" ||

          err.name === "NotAuthorizedException"

        ) {

          router.replace("/Login");

          return;

        }

        setError(

          err.message ||

            "Unable to load verified workplaces."

        );

      } finally {

        if (active) setLoading(false);

      }

    }

    loadCompanies();

    return () => {

      active = false;

    };

  }, [router]);

  function resetForm() {

    setRating(0);

    setHoverRating(0);

    setReviewText("");

    setAgreed(false);

    setError("");

    setCompany(

      companies.length === 1

        ? String(companies[0].companyId)

        : ""

    );

  }

  async function handleSubmit(event) {

    event.preventDefault();

    setError("");

    if (!company) {

      setError("Please select a verified workplace.");

      return;

    }

    if (rating < 1 || rating > 5) {

      setError("Please select a rating between 1 and 5.");

      return;

    }

    if (reviewText.trim().length < 10) {

      setError(

        "Your review must contain at least 10 characters."

      );

      return;

    }

    if (!agreed) {

      setError(

        "Please accept the privacy notice before submitting."

      );

      return;

    }

    if (

      !companies.some(

        (item) => String(item.companyId) === company

      )

    ) {

      setError(

        "You can only review a workplace linked to your verified account."

      );

      return;

    }

    setSaving(true);

    try {

      if ((await getRole()) !== "EMPLOYEE") {

        throw new Error("Employee access is required.");

      }

      const session = await fetchAuthSession();

      const token = session.tokens?.idToken?.toString();

      if (!token) {

        throw new Error(

          "Your session has expired. Please sign in again."

        );

      }

      const response = await fetch(

        `${API_BASE}/companies/${encodeURIComponent(

          company

        )}/reviews`,

        {

          method: "POST",

          headers: {

            "Content-Type": "application/json",

            Authorization: `Bearer ${token}`,

          },

          body: JSON.stringify({

            rating,

            reviewText: reviewText.trim(),

          }),

        }

      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.success) {

        throw new Error(

          data.message ||

            data.error ||

            `Review submission failed (HTTP ${response.status}).`

        );

      }

      setSubmitted(true);

    } catch (err) {

      console.error(

        "[EmployeeReview] Submission error:",

        err

      );

      setError(

        err.message ||

          "Your review could not be submitted."

      );

    } finally {

      setSaving(false);

    }

  }

  if (loading) {

    return (

      <main

        role="status"

        style={{

          minHeight: "100vh",

          display: "grid",

          placeItems: "center",

          textAlign: "center",

          padding: "24px",

        }}

      >

        <div>

          <h2>Loading Employee Review</h2>

          <p>

            Checking employee access and verified workplaces...

          </p>

        </div>

      </main>

    );

  }

  return (

    <div className="fwpEmployee-shell">

      {/* HEADER */}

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

            <span className="fwpBadge">3</span>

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

        <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} Icon={Icon} />

        {/* MAIN CONTENT */}

        <main className="fwpEmployee-main">

          <div className="fwpReviewHeader">

            <h1>Write a Review</h1>

            <p>

              Share your workplace experience anonymously

            </p>

          </div>

          {submitted ? (

            <div className="fwpSuccessCard">

              <div className="fwpSuccessIcon">

                <Icon name="check" size={32} />

              </div>

              <h2>Review Accepted for Moderation!</h2>

              <p>

                Thank you for contributing. Your review was

                saved and queued for moderation. It will

                appear publicly only if approved.

              </p>

              <button

                type="button"

                className="fwpSubmitBtn"

                style={{ marginTop: "20px" }}

                onClick={() => {

                  setSubmitted(false);

                  resetForm();

                }}

              >

                Write Another Review

              </button>

            </div>

          ) : (

            <div className="fwpReviewContainer">

              {/* REVIEW FORM */}

              <form

                className="fwpFormCard"

                onSubmit={handleSubmit}

              >

                {/* COMPANY */}

                <div className="fwpFormGroup">

                  <label htmlFor="company-select">

                    Company{" "}

                    <span className="fwpRequired">*</span>

                  </label>

                  <div className="fwpInputWrapper">

                    <Icon

                      name="search"

                      className="fwpSearchIcon"

                      size={18}

                    />

                    <select

                      id="company-select"

                      className="fwpSelectInput"

                      value={company}

                      onChange={(event) =>

                        setCompany(event.target.value)

                      }

                      required

                      disabled={companies.length === 0}

                    >

                      <option value="" disabled>

                        {companies.length === 0

                          ? "No verified workplaces available"

                          : "Select your verified company"}

                      </option>

                      {companies.map((item) => (

                        <option

                          key={item.associationId}

                          value={String(item.companyId)}

                        >

                          {item.companyName}

                        </option>

                      ))}

                    </select>

                    <span className="fwpDropdownArrow">

                      ⌄

                    </span>

                  </div>

                  {companies.length > 0 && (

                    <p

                      style={{

                        color: "#64748b",

                        fontSize: "13px",

                        marginTop: "8px",

                      }}

                    >

                      {companies.length} verified{" "}

                      {companies.length === 1

                        ? "workplace"

                        : "workplaces"}{" "}

                      available.

                    </p>

                  )}

                  {workplaceMessage && (

                    <p

                      role="status"

                      style={{

                        color: "#92400e",

                        fontSize: "13px",

                        marginTop: "8px",

                      }}

                    >

                      {workplaceMessage}

                    </p>

                  )}

                </div>

                {/* RATING */}

                <div className="fwpFormGroup">

                  <label>

                    Overall Rating{" "}

                    <span className="fwpRequired">*</span>

                  </label>

                  <div className="fwpStarRating">

                    {[1, 2, 3, 4, 5].map((star) => (

                      <button

                        key={star}

                        type="button"

                        className={`fwpStarBtn ${

                          star <= (hoverRating || rating)

                            ? "filled"

                            : ""

                        }`}

                        onClick={() => setRating(star)}

                        onMouseEnter={() =>

                          setHoverRating(star)

                        }

                        onMouseLeave={() =>

                          setHoverRating(0)

                        }

                        aria-label={`Rate ${star} out of 5 stars`}

                        aria-pressed={rating === star}

                      >

                        ★

                      </button>

                    ))}

                    <span className="fwpRatingHint">

                      {rating > 0

                        ? `${rating} of 5 stars`

                        : "Select a rating"}

                    </span>

                  </div>

                </div>

                {/* REVIEW TEXT */}

                <div className="fwpFormGroup">

                  <label htmlFor="review-text">

                    Your Review{" "}

                    <span className="fwpRequired">*</span>

                  </label>

                  <div className="fwpTextareaWrapper">

                    <textarea

                      id="review-text"

                      className="fwpTextarea"

                      rows={5}

                      maxLength={1000}

                      placeholder="Write about your workplace experience. What did you like? What could be improved?"

                      value={reviewText}

                      onChange={(event) =>

                        setReviewText(event.target.value)

                      }

                      required

                    />

                    <div className="fwpCharCount">

                      {reviewText.length}/1000

                    </div>

                  </div>

                </div>

                {/* PRIVACY NOTICE */}

                <div className="fwpPrivacyNotice">

                  <span className="fwpInfoBadge">

                    <Icon name="info" size={18} />

                  </span>

                  <div>

                    <strong>Privacy Reminder</strong>

                    <p>

                      Do not include names, contact details

                      or other information that could

                      identify an individual.

                    </p>

                  </div>

                </div>

                {/* PRIVACY CHECKBOX */}

                <div className="fwpCheckboxGroup">

                  <input

                    type="checkbox"

                    id="privacy-agree"

                    checked={agreed}

                    onChange={(event) =>

                      setAgreed(event.target.checked)

                    }

                    required

                  />

                  <label htmlFor="privacy-agree">

                    I understand my review will be

                    submitted anonymously.

                  </label>

                </div>

                {/* ERRORS */}

                {error && (

                  <div

                    role="alert"

                    style={{

                      background: "#fef2f2",

                      border: "1px solid #fecaca",

                      borderRadius: "8px",

                      color: "#b91c1c",

                      padding: "12px",

                      marginBottom: "16px",

                      fontSize: "14px",

                    }}

                  >

                    {error}

                  </div>

                )}

                {/* ACTIONS */}

                <div className="fwpFormActions">

                  <button

                    type="button"

                    className="fwpCancelBtn"

                    onClick={resetForm}

                    disabled={saving}

                  >

                    Cancel

                  </button>

                  <button

                    type="submit"

                    className="fwpSubmitBtn"

                    disabled={

                      saving || companies.length === 0

                    }

                  >

                    {saving

                      ? "Submitting..."

                      : "Submit Review"}

                  </button>

                </div>

              </form>

              {/* RIGHT SIDEBAR */}

              <div className="fwpSidebarGuidance">

                <div className="fwpTipsCard">

                  <h3>Tips for a helpful review</h3>

                  <ul className="fwpTipsList">

                    <li>

                      <span className="fwpTipIcon success">

                        <Icon name="check" size={14} />

                      </span>

                      <div>

                        <strong>

                          Be honest and constructive

                        </strong>

                        <p>

                          Share your genuine experience

                          to help others.

                        </p>

                      </div>

                    </li>

                    <li>

                      <span className="fwpTipIcon success">

                        <Icon name="check" size={14} />

                      </span>

                      <div>

                        <strong>

                          Focus on the workplace

                        </strong>

                        <p>

                          Comment on culture, management,

                          workload, etc.

                        </p>

                      </div>

                    </li>

                    <li>

                      <span className="fwpTipIcon success">

                        <Icon name="check" size={14} />

                      </span>

                      <div>

                        <strong>

                          Keep it professional

                        </strong>

                        <p>Use respectful language.</p>

                      </div>

                    </li>

                    <li>

                      <span className="fwpTipIcon danger">

                        <Icon name="close" size={14} />

                      </span>

                      <div>

                        <strong>

                          Do not include personal information

                        </strong>

                        <p>

                          Avoid names, contact details

                          or anything that could identify

                          an individual.

                        </p>

                      </div>

                    </li>

                  </ul>

                </div>

                <div className="fwpSecurityCard">

                  <span className="fwpShieldIcon">

                    <Icon name="shield" size={20} />

                  </span>

                  <div>

                    <strong>Anonymous and secure</strong>

                    <p>

                      Your review will be submitted

                      anonymously and reviewed before

                      it is published.

                    </p>

                  </div>

                </div>

              </div>

            </div>

          )}

        </main>

      </div>

    </div>

  );

}
