"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { signUp } from "../../fairwork-auth";
import "./employeeReg.css";

function Icon({ name, size = 18, ...props }) {
  const paths = {
    pulse: <path d="M2 12h4l3-8 4 16 3-12 2 4h4" />,
    shield: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />,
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
    mail: (
      <>
        <rect x="2" y="4" width="20" height="16" rx="2" />
        <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
      </>
    ),
    key: (
      <>
        <circle cx="7.5" cy="15.5" r="5.5" />
        <path d="m21 2-9.6 9.6" />
        <path d="m15.5 7.5 3 3" />
        <path d="m18 5 2 2" />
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
    info: (
      <>
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="16" x2="12" y2="12" />
        <line x1="12" y1="8" x2="12.01" y2="8" />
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

export default function RegisterEmployeePage() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    workplaceCode: "",
    password: "",
    confirmPassword: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault(); setError('');
    if (formData.password !== formData.confirmPassword) { setError('Passwords do not match.'); return; }
    setBusy(true);
    try {
      const email = formData.email.trim();
      await signUp({ username: email, password: formData.password,
        options: { userAttributes: { email, name: formData.fullName.trim() } } });
      sessionStorage.setItem('fwp-pending-registration', JSON.stringify({
        email, type: 'employee', code: formData.workplaceCode.trim().toUpperCase()
      }));
      router.push('/Login/confirm?email=' + encodeURIComponent(email));
    } catch (err) { setError(err.message || 'Unable to create account.'); }
    finally { setBusy(false); }
  };

  return (
    <div className="fwpRegEmpShell">
      <div className="fwpRegEmpContainer">
        {/* Left Column: Hero & Value Proposition */}
        <div className="fwpRegEmpHeroCol">
          <div className="fwpRegEmpBrandHeader">
            <span className="fwpRegEmpBrandIcon">
              <Icon name="pulse" size={18} />
            </span>
            <div>
              <strong className="fwpRegEmpBrandTitle">FairWorkPulse</strong>
              <small className="fwpRegEmpBrandSubtitle">PEOPLE. WORKPLACES. PROGRESS.</small>
            </div>
          </div>

          <div className="fwpRegEmpHeroText">
            <h1>Share your experience and make a difference</h1>
            <p>
              Create your employee account to share honest feedback anonymously and help build healthier, fairer workplaces.
            </p>
          </div>

          {/* Feature Highlight Rows */}
          <div className="fwpRegEmpFeatureList">
            <div className="fwpFeatureRowItem">
              <div className="fwpFeatureIconBox blue">
                <Icon name="shield" size={20} />
              </div>
              <div>
                <strong>Anonymous Feedback</strong>
                <p>Share your experiences safely and securely.</p>
              </div>
            </div>

            <div className="fwpFeatureRowItem">
              <div className="fwpFeatureIconBox teal">
                <Icon name="chart" size={20} />
              </div>
              <div>
                <strong>Help Improve Workplaces</strong>
                <p>Your feedback contributes to real change.</p>
              </div>
            </div>

            <div className="fwpFeatureRowItem">
              <div className="fwpFeatureIconBox green">
                <Icon name="heart" size={20} />
              </div>
              <div>
                <strong>Be Part of a Healthier Workplace</strong>
                <p>Support better working environments for everyone.</p>
              </div>
            </div>
          </div>

          {/* Laptop Mockup Image */}
          <div className="fwpRegEmpMockupWrapper">
            <img
              src="https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800&auto=format&fit=crop&q=80"
              alt="FairWorkPulse Employee Platform Mockup"
              className="fwpRegEmpLaptopImg"
            />
          </div>
        </div>

        {/* Right Column: Registration Card */}
        <div className="fwpRegEmpCardCol">
          <div className="fwpRegEmpCard">
            <div className="fwpRegCardBrandHeader">
              <span className="fwpRegCardBrandIcon">
                <Icon name="pulse" size={20} />
              </span>
              <div>
                <h2>FairWorkPulse</h2>
                <small>PEOPLE. WORKPLACES. PROGRESS.</small>
              </div>
            </div>

            <div className="fwpRegCardWelcomeText">
              <h3>Create your employee account</h3>
              <p>Join FairWorkPulse and start sharing your workplace experience.</p>
            </div>

            <form onSubmit={handleSubmit} className="fwpRegEmpForm">
              {error && <p role="alert" style={{color:"#b91c1c"}}>{error}</p>}
              <div className="fwpRegInputGroup">
                <label htmlFor="fullName">Full name</label>
                <div className="fwpRegInputWrapper">
                  <span className="fwpRegInputIcon">
                    <Icon name="user" size={16} />
                  </span>
                  <input
                    id="fullName"
                    name="fullName"
                    type="text"
                    placeholder="Enter your full name"
                    value={formData.fullName}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="fwpRegInputGroup">
                <label htmlFor="email">Email address</label>
                <div className="fwpRegInputWrapper">
                  <span className="fwpRegInputIcon">
                    <Icon name="mail" size={16} />
                  </span>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="you@example.com"
                    value={formData.email}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="fwpRegInputGroup">
                <label htmlFor="workplaceCode">Workplace verification code</label>
                <div className="fwpRegInputWrapper">
                  <span className="fwpRegInputIcon">
                    <Icon name="key" size={16} />
                  </span>
                  <input
                    id="workplaceCode"
                    name="workplaceCode"
                    type="text"
                    placeholder="Enter the code provided by your employer"
                    value={formData.workplaceCode}
                    onChange={handleChange}
                    required
                  />
                  <span className="fwpInputInfoIcon" title="Provided by your employer to verify your workplace">
                    <Icon name="info" size={16} />
                  </span>
                </div>
                <small className="fwpInputHelpText">This code is provided by your employer to verify your workplace.</small>
              </div>

              <div className="fwpRegInputGroup">
                <label htmlFor="password">Password</label>
                <div className="fwpRegInputWrapper">
                  <span className="fwpRegInputIcon">
                    <Icon name="lock" size={16} />
                  </span>
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Create a password"
                    value={formData.password}
                    onChange={handleChange}
                    required
                  />
                  <button
                    type="button"
                    className="fwpTogglePwdBtn"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label="Toggle password visibility"
                  >
                    <Icon name={showPassword ? "eyeOff" : "eye"} size={16} />
                  </button>
                </div>
              </div>

              <div className="fwpRegInputGroup">
                <label htmlFor="confirmPassword">Confirm password</label>
                <div className="fwpRegInputWrapper">
                  <span className="fwpRegInputIcon">
                    <Icon name="lock" size={16} />
                  </span>
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Confirm your password"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    required
                  />
                  <button
                    type="button"
                    className="fwpTogglePwdBtn"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    aria-label="Toggle password visibility"
                  >
                    <Icon name={showConfirmPassword ? "eyeOff" : "eye"} size={16} />
                  </button>
                </div>
              </div>

              <button type="submit" disabled={busy} className="fwpRegSubmitBtn">
                Create employee account <Icon name="arrowRight" size={16} />
              </button>
            </form>

            <div className="fwpRegDividerRow">
              <span>or</span>
            </div>

            <div className="fwpRegSignInCard">
              <div className="fwpSignInIconSquare">
                <Icon name="user" size={18} />
              </div>
              <div className="fwpSignInText">
                <strong>Already have an account?</strong>
              </div>
              <Link href="/Login" className="fwpSignInActionBtn">
                Sign in →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
