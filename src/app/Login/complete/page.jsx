
"use client";

import "../authSteps.css";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  getCurrentUser,
  fetchUserAttributes,
} from "../../fairwork-auth";

import {
  signIn,
  signOut,
  getRole,
  roleDestination,
  redeemRegistration,
} from "../../fairwork-auth";

function Completion() {
  const router = useRouter();
  const params = useSearchParams();

  const [email, setEmail] = useState(
    params.get("email") || ""
  );
  const [password, setPassword] = useState("");
  const [type, setType] = useState("employee");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);

  // Restore registration details and check existing session.
  useEffect(() => {
    let active = true;

    async function initialise() {
      try {
        const pending = JSON.parse(
          sessionStorage.getItem(
            "fwp-pending-registration"
          ) || "null"
        );

        if (pending && active) {
          setEmail(pending.email || "");
          setType(pending.type || "employee");
          setCode(pending.code || "");
        }
      } catch (err) {
        console.error(
          "Unable to restore registration state:",
          err
        );
      }

      try {
        await getCurrentUser();

        if (!active) return;

        setSignedIn(true);

        const role = await getRole();

        if (!active) return;

        if (role) {
          sessionStorage.removeItem(
            "fwp-pending-registration"
          );

          router.replace(roleDestination(role));
          return;
        }
      } catch (err) {
        if (
          err.name === "UserUnAuthenticatedException" ||
          err.name === "NotAuthorizedException"
        ) {
          if (active) setSignedIn(false);
        } else {
          console.error("Session check failed:", err);

          if (active) {
            setError(
              "Unable to check your session. Please try again."
            );
          }
        }
      } finally {
        if (active) setCheckingSession(false);
      }
    }

    initialise();

    return () => {
      active = false;
    };
  }, [router]);

  async function finish(e) {
    e.preventDefault();

    if (busy) return;

    setBusy(true);
    setError("");

    try {
      const requestedEmail = email.trim().toLowerCase();

      if (!requestedEmail || !code.trim()) {
        throw new Error(
          "Please complete all required fields."
        );
      }

      // Check the actual session rather than relying
      // only on the React signedIn state.
      let currentUser = null;

      try {
        currentUser = await getCurrentUser();
      } catch (err) {
        if (
          err.name !== "UserUnAuthenticatedException" &&
          err.name !== "NotAuthorizedException"
        ) {
          throw err;
        }
      }

      if (currentUser) {
        const attributes = await fetchUserAttributes();

        const sessionEmail = (
          attributes.email || ""
        ).trim().toLowerCase();

        // Never redeem a code using another user's session.
        if (sessionEmail !== requestedEmail) {
          throw new Error(
            "A different account is already signed in. " +
            "Please switch accounts before continuing."
          );
        }

        setSignedIn(true);
      } else {
        if (!password) {
          throw new Error(
            "Please enter your password to sign in."
          );
        }

        const result = await signIn({
          username: requestedEmail,
          password,
        });

        if (!result.isSignedIn) {
          throw new Error(
            "Additional sign-in verification is required. " +
            "Please complete it before activation."
          );
        }

        setSignedIn(true);
      }

      // Already activated? Go to the correct dashboard.
      const role = await getRole();

      if (role) {
        sessionStorage.removeItem(
          "fwp-pending-registration"
        );

        router.replace(roleDestination(role));
        return;
      }

      // Activate the account using its verification code.
      await redeemRegistration(
        type,
        code.trim().toUpperCase()
      );

      sessionStorage.removeItem(
        "fwp-pending-registration"
      );

      // Group membership may not appear in an old ID token.
      // Sign in again to obtain updated Cognito claims.
      await signOut();

      if (!password) {
        throw new Error(
          "Account activated successfully. " +
          "Please return to login to continue."
        );
      }

      const result = await signIn({
        username: requestedEmail,
        password,
      });

      if (!result.isSignedIn) {
        throw new Error(
          "Account activated successfully. " +
          "Please return to login to complete sign-in."
        );
      }

      const newRole = await getRole();

      if (!newRole) {
        throw new Error(
          "Your account was activated, but the new role " +
          "is not available yet. Please sign in again."
        );
      }

      router.replace(roleDestination(newRole));
    } catch (err) {
      console.error("Account activation error:", err);

      setError(
        err.message ||
        "Registration could not be completed."
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleSwitchAccount() {
    setBusy(true);
    setError("");

    try {
      await signOut();

      setSignedIn(false);
      setPassword("");

      router.replace("/Login/");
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
      <main className="fwpAuthScreen">
        <section className="fwpAuthCard">
          <p role="status" className="fwpAuthIntro">
            Checking your session...
          </p>
        </section>
      </main>
    );
  }

  return (
    <main className="fwpAuthScreen">
      <section className="fwpAuthCard">
        <div className="fwpAuthBrand">
          <span className="fwpAuthLogo">F</span>
          <span>FairWork Pulse</span>
        </div>

        <p className="fwpAuthEyebrow">
          Step 2 of 2 · Account activation
        </p>

        <h1 className="fwpAuthTitle">
          Activate your account
        </h1>

        <p className="fwpAuthIntro">
          {signedIn
            ? "You're already signed in. Enter your workplace or employer verification code to activate your account."
            : "Sign in and enter the verification code provided for your workplace or employer account."}
        </p>

        <form
          onSubmit={finish}
          className="fwpAuthForm"
        >
          <label className="fwpAuthField">
            Email address
            <input
              className="fwpAuthInput"
              type="email"
              required
              value={email}
              onChange={(e) =>
                setEmail(e.target.value)
              }
              autoComplete="email"
              placeholder="Enter your email"
            />
          </label>

          <label className="fwpAuthField">
            Password
            <input
              className="fwpAuthInput"
              type="password"
              required={!signedIn}
              value={password}
              onChange={(e) =>
                setPassword(e.target.value)
              }
              autoComplete="current-password"
              placeholder={
                signedIn
                  ? "Only needed if signing in again"
                  : "Enter your password"
              }
            />
          </label>

          <label className="fwpAuthField">
            Account type
            <select
              className="fwpAuthInput"
              value={type}
              onChange={(e) =>
                setType(e.target.value)
              }
            >
              <option value="employee">
                Employee
              </option>
              <option value="employer">
                Employer
              </option>
            </select>
          </label>

          <label className="fwpAuthField">
            {type === "employee"
              ? "Workplace verification code"
              : "Employer registration code"}

            <input
              className="fwpAuthInput"
              type="text"
              required
              value={code}
              onChange={(e) =>
                setCode(e.target.value)
              }
              placeholder={
                type === "employee"
                  ? "FW-XXXX-XXXX"
                  : "FWP-E-XXXXX-XXXXX"
              }
            />
          </label>

          {error && (
            <p
              role="alert"
              className="fwpAuthNotice fwpAuthError"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            className="fwpAuthButton"
            disabled={busy}
          >
            {busy
              ? "Completing registration..."
              : "Activate account"}
          </button>
        </form>

        {signedIn && (
          <div
            className="fwpAuthFooter"
            style={{ marginTop: "14px" }}
          >
            <button
              type="button"
              onClick={handleSwitchAccount}
              disabled={busy}
              style={{
                background: "none",
                border: "none",
                color: "#2563eb",
                cursor: "pointer",
                textDecoration: "underline",
                font: "inherit",
              }}
            >
              Switch account
            </button>
          </div>
        )}

        <div className="fwpAuthFooter">
          <a href="/Login/">
            Return to login
          </a>
        </div>
      </section>
    </main>
  );
}

export default function CompletePage() {
  return (
    <Suspense
      fallback={
        <main className="fwpAuthScreen">
          <section className="fwpAuthCard">
            <p>Loading...</p>
          </section>
        </main>
      }
    >
      <Completion />
    </Suspense>
  );
}
