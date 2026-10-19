
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  getCurrentUser,
  fetchAuthSession,
} from "../fairwork-auth";
import {
  signIn,
  signOut,
  getRole,
  roleDestination,
} from "../fairwork-auth";
import "./Login.css";

function Icon({ name, size = 18, ...props }) {
  const paths = {
    pulse: <path d="M2 12h4l3-8 4 16 3-12 2 4h4" />,
    mail: (
      <>
        <rect x="2" y="4" width="20" height="16" rx="2" />
        <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
      </>
    ),
    lock: (
      <>
        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
      </>
    ),
    eye: (
      <>
        <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
        <circle cx="12" cy="12" r="3" />
      </>
    ),
    eyeOff: (
      <>
        <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
        <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
        <path d="M6.61 6.61A13.52 13.52 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
        <line x1="2" y1="2" x2="22" y2="22" />
      </>
    ),
    shield: (
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    ),
    chart: (
      <>
        <line x1="18" y1="20" x2="18" y2="10" />
        <line x1="12" y1="20" x2="12" y2="4" />
        <line x1="6" y1="20" x2="6" y2="14" />
      </>
    ),
    heart: (
      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
    ),
    user: (
      <>
        <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </>
    ),
    arrowRight: <path d="M5 12h14M12 5l7 7-7 7" />,
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {paths[name] || paths.pulse}
    </svg>
  );
}

export default function LoginPage() {
  const router = useRouter();

  const [busy, setBusy] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [existingSession, setExistingSession] = useState(false);
  const [error, setError] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  function redirectByRole(role) {
    if (!role) {
      router.replace("/Login/complete");
    } else {
      router.replace(roleDestination(role));
    }
  }

  // Check whether the browser already has an active
  // Cognito session before showing the login form.
  useEffect(() => {
    let active = true;

    async function checkExistingSession() {
      try {
        await getCurrentUser();

        const session = await fetchAuthSession();

        if (!session.tokens?.idToken) {
          if (active) setExistingSession(false);
          return;
        }

        const role = await getRole();

        if (!active) return;

        setExistingSession(true);

        if (!role) {
          router.replace("/Login/complete");
        } else {
          router.replace(roleDestination(role));
        }
      } catch (err) {
        if (!active) return;

        if (
          err.name === "UserUnAuthenticatedException" ||
          err.name === "NotAuthorizedException"
        ) {
          setExistingSession(false);
        } else {
          console.error("Session check error:", err);
          setError(
            "We couldn't check your existing session. You can try again or switch accounts."
          );
        }
      } finally {
        if (active) setCheckingSession(false);
      }
    }

    checkExistingSession();

    return () => {
      active = false;
    };
  }, [router]);

  async function handleSubmit(e) {
    e.preventDefault();

    if (busy || checkingSession) return;

    setError("");
    setBusy(true);

    try {
      // Re-check the session to avoid calling signIn()
      // while a Cognito user is already authenticated.
      let hasSession = false;

      try {
        await getCurrentUser();

        const session = await fetchAuthSession();
        hasSession = Boolean(session.tokens?.idToken);
      } catch (err) {
        if (
          err.name !== "UserUnAuthenticatedException" &&
          err.name !== "NotAuthorizedException"
        ) {
          throw err;
        }
      }

      if (hasSession) {
        setExistingSession(true);

        const role = await getRole();
        redirectByRole(role);
        return;
      }

      const result = await signIn({
        username: email.trim(),
        password,
      });

      if (!result.isSignedIn) {
        if (
          result.nextStep?.signInStep === "CONFIRM_SIGN_UP"
        ) {
          router.push(
            "/Login/confirm?email=" +
              encodeURIComponent(email.trim())
          );
          return;
        }

        throw new Error(
          "Additional sign-in step required: " +
            (result.nextStep?.signInStep || "unknown")
        );
      }

      const role = await getRole();
      redirectByRole(role);
    } catch (err) {
      if (
        err.name === "UserAlreadyAuthenticatedException"
      ) {
        // Recover from an existing Cognito session.
        try {
          const role = await getRole();
          setExistingSession(true);
          redirectByRole(role);
          return;
        } catch (sessionError) {
          console.error(
            "Unable to restore existing session:",
            sessionError
          );
        }
      }

      console.error("Login failed:", err);
      setError(err.message || "Unable to sign in.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSwitchAccount() {
    if (busy) return;

    setBusy(true);
    setError("");

    try {
      await signOut();

      setExistingSession(false);
      setEmail("");
      setPassword("");
      setShowPassword(false);

      sessionStorage.removeItem(
        "fwp-pending-registration"
      );

      // Remain on the login page for another account.
      router.refresh();
    } catch (err) {
      console.error("Switch account failed:", err);
      setError(
        "Unable to switch accounts. Please try again."
      );
    } finally {
      setBusy(false);
    }
  }

  if (checkingSession) {
    return (
      <div className="fwpLoginShell">
        <div className="fwpLoginContainer">
          <div
            className="fwpLoginCard"
            style={{
              margin: "auto",
              textAlign: "center",
              padding: "40px",
            }}
          >
            <h2>FairWorkPulse</h2>
            <p role="status">
              Checking your existing session...
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fwpLoginShell">
      <div className="fwpLoginContainer">
        {/* Left Column: Hero & Product Presentation */}
        <div className="fwpLoginHeroCol">
          <div className="fwpLoginBrandHeader">
            <span className="fwpLoginBrandIcon">
              <Icon name="pulse" size={18} />
            </span>
            <div>
              <strong className="fwpLoginBrandTitle">
                FairWorkPulse
              </strong>
              <small className="fwpLoginBrandSubtitle">
                PEOPLE. WORKPLACES. PROGRESS.
              </small>
            </div>
          </div>

          <div className="fwpLoginHeroText">
            <h1>
              A more transparent and supportive workplace
              for everyone
            </h1>
            <p>
              FairWorkPulse helps employees share honest
              feedback, helps employers understand their
              workplace, and promotes healthier, fairer
              working environments.
            </p>
          </div>

          {/* Left Side Visual Deck & Badges */}
          <div className="fwpLoginVisualDeck">
            <div className="fwpFeatureBadgesColumn">
              <div className="fwpBadgeItem blue">
                <Icon name="shield" size={18} />
              </div>
              <div className="fwpBadgeItem green">
                <Icon name="chart" size={18} />
              </div>
              <div className="fwpBadgeItem teal">
                <Icon name="heart" size={18} />
              </div>
            </div>

            <div className="fwpFeatureHighlightBox">
              <strong>Anonymous Feedback</strong>
              <p>
                Share your experiences safely and securely.
              </p>
            </div>

            <div className="fwpMockupContainer">
              <img
                src="https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800&auto=format&fit=crop&q=80"
                alt="FairWorkPulse Workspace Analytics Mockup"
                className="fwpLaptopImg"
              />
            </div>
          </div>
        </div>

        {/* Right Column: Authentication Card */}
        <div className="fwpLoginCardCol">
          <div className="fwpLoginCard">
            <div className="fwpCardBrandHeader">
              <span className="fwpCardBrandIcon">
                <Icon name="pulse" size={20} />
              </span>
              <div>
                <h2>FairWorkPulse</h2>
                <small>
                  PEOPLE. WORKPLACES. PROGRESS.
                </small>
              </div>
            </div>

            <div className="fwpCardWelcomeText">
              <h3>Welcome back</h3>
              <p>
                Log in to your account to continue
              </p>
            </div>

            <form
              onSubmit={handleSubmit}
              className="fwpLoginForm"
            >
              {error && (
                <p
                  role="alert"
                  style={{ color: "#b91c1c" }}
                >
                  {error}
                </p>
              )}

              {existingSession && (
                <div
                  role="status"
                  style={{
                    padding: "12px",
                    background: "#eff6ff",
                    borderRadius: "8px",
                    marginBottom: "12px",
                    color: "#1e40af",
                  }}
                >
                  An account is already signed in.
                  <button
                    type="button"
                    onClick={handleSwitchAccount}
                    disabled={busy}
                    style={{
                      display: "block",
                      marginTop: "8px",
                      border: "none",
                      background: "none",
                      color: "#1d4ed8",
                      textDecoration: "underline",
                      cursor: "pointer",
                      font: "inherit",
                    }}
                  >
                    Switch account
                  </button>
                </div>
              )}

              <div className="fwpInputGroup">
                <label htmlFor="email">
                  Email address
                </label>
                <div className="fwpInputWrapper">
                  <span className="fwpInputIcon">
                    <Icon name="mail" size={16} />
                  </span>
                  <input
                    id="email"
                    type="email"
                    placeholder="you@company.com"
                    value={email}
                    onChange={(e) =>
                      setEmail(e.target.value)
                    }
                    autoComplete="email"
                    required
                  />
                </div>
              </div>

              <div className="fwpInputGroup">
                <label htmlFor="password">
                  Password
                </label>
                <div className="fwpInputWrapper">
                  <span className="fwpInputIcon">
                    <Icon name="lock" size={16} />
                  </span>
                  <input
                    id="password"
                    type={
                      showPassword ? "text" : "password"
                    }
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) =>
                      setPassword(e.target.value)
                    }
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    className="fwpTogglePasswordBtn"
                    onClick={() =>
                      setShowPassword(!showPassword)
                    }
                    aria-label={
                      showPassword
                        ? "Hide password"
                        : "Show password"
                    }
                  >
                    <Icon
                      name={
                        showPassword ? "eyeOff" : "eye"
                      }
                      size={16}
                    />
                  </button>
                </div>
              </div>

              <div className="fwpForgotPasswordRow">
                <Link href="/forgot-password">
                  Forgot password?
                </Link>
              </div>

              <button
                type="submit"
                disabled={busy || existingSession}
                className="fwpSubmitBtn"
              >
                {busy ? "Signing in..." : "Log in"}
                <Icon
                  name="arrowRight"
                  size={16}
                />
              </button>
            </form>

            <div className="fwpDividerRow">
              <span>or</span>
            </div>

            <div className="fwpNewAccountCard">
              <div className="fwpUserIconSquare">
                <Icon name="user" size={18} />
              </div>

              <div className="fwpNewAccountText">
                <strong>New to FairWorkPulse?</strong>
                <p>Choose the account type you want to create.</p>
              </div>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", marginTop: "12px" }}>
              <Link href="/Login/EmployeeReg/" className="fwpCreateAccountBtn" style={{ flex: "1 1 170px", textAlign: "center" }}>
                Register as Employee
              </Link>
              <Link href="/Login/EmployerReg/" className="fwpCreateAccountBtn" style={{ flex: "1 1 170px", textAlign: "center" }}>
                Register as Employer
              </Link>
            </div>

            <p className="fwpEmployerHelpText">
              Employer registration requires a code provided by a FairWorkPulse administrator.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
