
"use client";

import "../authSteps.css";

import { Suspense, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  confirmSignUp,
  resendSignUpCode,
} from "../../fairwork-auth";

function Confirmation() {
  const query = useSearchParams();
  const router = useRouter();

  const [email, setEmail] = useState(query.get("email") || "");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setInfo("");

    try {
      await confirmSignUp({
        username: email.trim(),
        confirmationCode: code.trim(),
      });

      router.push(
        "/Login/complete?email=" +
          encodeURIComponent(email.trim())
      );
    } catch (e) {
      setError(e.message || "Confirmation failed.");
    } finally {
      setBusy(false);
    }
  }

  async function resendCode() {
    setError("");
    setInfo("");

    try {
      await resendSignUpCode({
        username: email.trim(),
      });

      setInfo("A new confirmation code was sent.");
    } catch (e) {
      setError(e.message || "Could not resend code.");
    }
  }

  return (
    <main className="fwpAuthScreen">
      <section className="fwpAuthCard">
        <div className="fwpAuthBrand">
          <span className="fwpAuthLogo">F</span>
          <span>FairWork Pulse</span>
        </div>

        <p className="fwpAuthEyebrow">
          Step 1 of 2 · Email verification
        </p>

        <h1 className="fwpAuthTitle">
          Confirm your email
        </h1>

        <p className="fwpAuthIntro">
          Enter the confirmation code sent to your email
          address to continue setting up your account.
        </p>

        <form onSubmit={submit} className="fwpAuthForm">
          <label className="fwpAuthField">
            Email address
            <input
              className="fwpAuthInput"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              placeholder="Enter your email address"
            />
          </label>

          <label className="fwpAuthField">
            Email confirmation code
            <input
              className="fwpAuthInput"
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              autoComplete="one-time-code"
              placeholder="Enter the code from your email"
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

          {info && (
            <p
              role="status"
              className="fwpAuthNotice fwpAuthInfo"
            >
              {info}
            </p>
          )}

          <button
            type="submit"
            className="fwpAuthButton"
            disabled={busy}
          >
            {busy ? "Confirming..." : "Confirm email"}
          </button>
        </form>

        <div className="fwpAuthFooter">
          <p>Didn't receive the email?</p>

          <button
            type="button"
            className="fwpAuthSecondary"
            disabled={busy}
            onClick={resendCode}
          >
            Resend confirmation code
          </button>

          <p>
            <a href="/Login/">Back to login</a>
          </p>
        </div>
      </section>
    </main>
  );
}

export default function ConfirmPage() {
  return (
    <Suspense fallback={<p>Loading...</p>}>
      <Confirmation />
    </Suspense>
  );
}
