"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { resetPassword, confirmResetPassword } from "../fairwork-auth";
import "../Login/authSteps.css";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [step, setStep] = useState("request");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [lastSent, setLastSent] = useState(0);

  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    if (!secondsLeft) return;
    const timer = setTimeout(() => setSecondsLeft((n) => Math.max(0, n - 1)), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  async function sendCode(e) {
    e?.preventDefault();
    if (busy || secondsLeft > 0) return;
    setBusy(true);
    setError("");
    setInfo("");
    try {
      const result = await resetPassword({ username: email.trim() });
      setLastSent(Date.now());
      setSecondsLeft(60);
      setStep("confirm");
      setInfo("If your account supports email recovery, a reset code has been sent. Check your inbox and spam folder.");
    } catch (err) {
      setError(err.message || "Unable to request a password reset.");
    } finally {
      setBusy(false);
    }
  }

  async function submitNewPassword(e) {
    e.preventDefault();
    setError("");
    setInfo("");
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      await confirmResetPassword({
        username: email.trim(),
        confirmationCode: code.trim(),
        newPassword: password,
      });
      setStep("done");
      setInfo("Your password has been reset successfully. You can now sign in.");
    } catch (err) {
      setError(err.message || "Unable to reset your password. Check the code and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="fwpAuthScreen">
      <section className="fwpAuthCard">
        <div className="fwpAuthBrand">
          <span className="fwpAuthLogo">F</span>
          <span>FairWork Pulse</span>
        </div>
        <p className="fwpAuthEyebrow">Account recovery</p>
        <h1 className="fwpAuthTitle">Reset your password</h1>
        <p className="fwpAuthIntro">
          {step === "request"
            ? "Enter your registered email address to request a password reset code."
            : step === "confirm"
              ? "Enter the code from your email and choose a new password."
              : "Your account is ready to use."}
        </p>

        {error && <p role="alert" className="fwpAuthNotice fwpAuthError">{error}</p>}
        {info && <p role="status" className="fwpAuthNotice fwpAuthInfo">{info}</p>}

        {step === "request" && (
          <form className="fwpAuthForm" onSubmit={sendCode}>
            <label className="fwpAuthField">
              Email address
              <input className="fwpAuthInput" type="email" required autoComplete="email"
                value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
            </label>
            <button className="fwpAuthButton" type="submit" disabled={busy}>
              {busy ? "Sending..." : "Send reset code"}
            </button>
          </form>
        )}

        {step === "confirm" && (
          <>
            <form className="fwpAuthForm" onSubmit={submitNewPassword}>
              <label className="fwpAuthField">
                Email address
                <input className="fwpAuthInput" type="email" required autoComplete="email"
                  value={email} onChange={(e) => setEmail(e.target.value)} />
              </label>
              <label className="fwpAuthField">
                Reset code
                <input className="fwpAuthInput" type="text" required autoComplete="one-time-code"
                  value={code} onChange={(e) => setCode(e.target.value)} placeholder="Enter the code from your email" />
              </label>
              <label className="fwpAuthField">
                New password
                <input className="fwpAuthInput" type="password" required autoComplete="new-password"
                  value={password} onChange={(e) => setPassword(e.target.value)} placeholder="New password" />
              </label>
              <label className="fwpAuthField">
                Confirm new password
                <input className="fwpAuthInput" type="password" required autoComplete="new-password"
                  value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Confirm new password" />
              </label>
              <button className="fwpAuthButton" type="submit" disabled={busy}>
                {busy ? "Resetting..." : "Reset password"}
              </button>
            </form>
            <div className="fwpAuthFooter">
              <p>Didn't receive the reset code?</p>
              <button className="fwpAuthSecondary" type="button" disabled={busy || secondsLeft > 0}
                onClick={() => sendCode()}>
                {secondsLeft > 0 ? `Resend in ${secondsLeft}s` : "Resend reset code"}
              </button>
              <p style={{ fontSize: 13 }}>For security, wait 60 seconds between requests.</p>
            </div>
          </>
        )}

        <div className="fwpAuthFooter">
          {step === "done" ? (
            <button className="fwpAuthButton" type="button" onClick={() => router.push("/Login/")}>Go to Login</button>
          ) : (
            <p><Link href="/Login/">Back to login</Link></p>
          )}
        </div>
      </section>
    </main>
  );
}
