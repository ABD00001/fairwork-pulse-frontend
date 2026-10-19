"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { signUp } from "../../fairwork-auth";
import "./employerReg.css";

function Icon({ name, size = 18, ...props }) {
  const paths = {
    pulse: <path d="M2 12h4l3-8 4 16 3-12 2 4h4" />,
    building: (
      <>
        <rect x="4" y="2" width="16" height="20" rx="2" ry="2" />
        <path d="M9 22v-4h6v4" />
        <path d="M8 6h.01" />
        <path d="M16 6h.01" />
        <path d="M12 6h.01" />
        <path d="M8 10h.01" />
        <path d="M16 10h.01" />
        <path d="M12 10h.01" />
        <path d="M8 14h.01" />
        <path d="M16 14h.01" />
        <path d="M12 14h.01" />
      </>
    ),
    chart: (
      <>
        <line x1="18" y1="20" x2="18" y2="10" />
        <line x1="12" y1="20" x2="12" y2="4" />
        <line x1="6" y1="20" x2="6" y2="14" />
      </>
    ),
    users: (
      <>
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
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
    user: (
      <>
        <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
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

export default function RegisterEmployerPage() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [formData, setFormData] = useState({
    companyName: "",
    businessEmail: "",
    verificationCode: "",
    fullName: "",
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
      const email = formData.businessEmail.trim();
      await signUp({ username: email, password: formData.password,
        options: { userAttributes: { email, name: formData.fullName.trim() } } });
      sessionStorage.setItem('fwp-pending-registration', JSON.stringify({
        email, type: 'employer', code: formData.verificationCode.trim().toUpperCase()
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
            <h1>Register your organisation and build a better workplace</h1>
            <p>
              Create your employer account to manage your organisation, generate employee verification codes, and gain valuable insights from workplace feedback.
            </p>
          </div>

          {/* Feature Highlight Rows */}
          <div className="fwpRegEmpFeatureList">
            <div className="fwpFeatureRowItem">
              <div className="fwpFeatureIconBox blue">
                <Icon name="building" size={20} />
              </div>
              <div>
                <strong>Authorised Organisation Access</strong>
                <p>Register using a company verification code provided by our administrators.</p>
              </div>
            </div>

            <div className="fwpFeatureRowItem">
              <div className="fwpFeatureIconBox teal">
                <Icon name="chart" size={20} />
              </div>
              <div>
                <strong>Manage Your Workplace</strong>
                <p>Generate employee verification codes and access workplace insights.</p>
              </div>
            </div>

            <div className="fwpFeatureRowItem">
              <div className="fwpFeatureIconBox green">
                <Icon name="users" size={20} />
              </div>
              <div>
                <strong>Support Healthier Workplaces</strong>
                <p>Understand feedback and take meaningful action for positive change.</p>
              </div>
            </div>
          </div>

          {/* Laptop Mockup Image */}
          <div className="fwpRegEmpMockupWrapper">
            <img
              src="https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800&auto=format&fit=crop&q=80"
              alt="Workspace Analytics Platform Mockup"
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
              <h3>Create your employer account</h3>
              <p>Register your organisation using the company verification code provided by our administrators.</p>
            </div>

            <form onSubmit={handleSubmit} className="fwpRegEmpForm">
              {error && <p role="alert" style={{color:"#b91c1c"}}>{error}</p>}
              <div className="fwpRegInputGroup">
                <label htmlFor="companyName">Company name</label>
                <div className="fwpRegInputWrapper">
                  <span className="fwpRegInputIcon">
                    <Icon name="building" size={16} />
                  </span>
                  <input
                    id="companyName"
                    name="companyName"
                    type="text"
                    placeholder="Enter your company name"
                    value={formData.companyName}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="fwpRegInputGroup">
                <label htmlFor="businessEmail">Business email</label>
                <div className="fwpRegInputWrapper">
                  <span className="fwpRegInputIcon">
                    <Icon name="mail" size={16} />
                  </span>
                  <input
                    id="businessEmail"
                    name="businessEmail"
                    type="email"
                    placeholder="name@company.com"
                    value={formData.businessEmail}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="fwpRegInputGroup">
                <label htmlFor="verificationCode">Company verification code</label>
                <div className="fwpRegInputWrapper">
                  <span className="fwpRegInputIcon">
                    <Icon name="key" size={16} />
                  </span>
                  <input
                    id="verificationCode"
                    name="verificationCode"
                    type="text"
                    placeholder="Enter the verification code provided by admin"
                    value={formData.verificationCode}
                    onChange={handleChange}
                    required
                  />
                  <span className="fwpInputInfoIcon" title="Provided by platform administrators">
                    <Icon name="info" size={16} />
                  </span>
                </div>
                <small className="fwpInputHelpText">This code is provided by our administrators to register your company.</small>
              </div>

              <div className="fwpRegInputGroup">
                <label htmlFor="fullName">Your full name</label>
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
                Create employer account <Icon name="arrowRight" size={16} />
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
