"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "../fairwork-auth";
import { useState } from "react";
import "./EmployerNavbar.css";

function Icon({ name, size = 18, ...props }) {
  const paths = {
    pulse: <path d="M2 12h4l3-8 4 16 3-12 2 4h4" />,
    overview: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
      </>
    ),
    reviews: <path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z" />,
    analytics: (
      <>
        <line x1="18" y1="20" x2="18" y2="10" />
        <line x1="12" y1="20" x2="12" y2="4" />
        <line x1="6" y1="20" x2="6" y2="14" />
      </>
    ),
    verification: (
      <>
        <rect x="3" y="10" width="18" height="11" rx="2" />
        <circle cx="9" cy="15.5" r="1.5" />
        <path d="M13 15h5M13 18h3M7 10V7a5 5 0 0 1 10 0v3" />
      </>
    ),
    logout: <path d="M9 3H4v18h5M10 12h11m-4-4 4 4-4 4" />,
    bell: <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />,
    search: (
      <>
        <circle cx="11" cy="11" r="8" />
        <line x1="21" y1="21" x2="16.65" y2="16.65" />
      </>
    ),
    menu: <path d="M4 6h16M4 12h16M4 18h16" />,
    close: <path d="M18 6L6 18M6 6l12 12" />,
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
      {paths[name] || paths.overview}
    </svg>
  );
}

export default function EmployerNavbar({ searchQuery = "", onSearchChange }) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    setLogoutError("");
    try {
      await signOut();
      setSidebarOpen(false);
      router.replace("/Login");
      router.refresh();
    } catch (error) {
      console.error("Employer logout failed:", error);
      setLogoutError("Unable to log out. Please try again.");
      setLoggingOut(false);
    }
  }
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isPathActive = (routePath) => {
    if (!pathname) return false;
    return pathname.toLowerCase() === routePath.toLowerCase();
  };

  // Render search bar exclusively on the Reviews page
  const showSearchBar = isPathActive("/Employer/employerReviews");

  return (
    <>
      {/* Top Header Bar */}
      <header className="fwpNavbar-header">
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <button
            type="button"
            className="fwpNavbar-menuToggle"
            aria-label="Toggle Navigation Menu"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            <Icon name={sidebarOpen ? "close" : "menu"} size={22} />
          </button>

          <Link href="/Employer/employerdashboard" className="fwpNavbar-brand">
            <span className="fwpNavbar-brandIcon">
              <Icon name="pulse" size={16} />
            </span>
            FairWork<span className="fwpNavbar-brandAccent">Pulse</span>
          </Link>
        </div>

        {/* Conditional Search Bar / Clean Empty Slot */}
        {showSearchBar ? (
          <div className="fwpNavbar-searchBar">
            <Icon name="search" size={16} />
            <input
              type="text"
              placeholder="Search reviews..."
              value={searchQuery}
              onChange={(e) => onSearchChange && onSearchChange(e.target.value)}
            />
          </div>
        ) : (
          <div />
        )}

        {/* Right User Profile / Notifications */}
        <div className="fwpNavbar-headerActions">
          <button type="button" className="fwpNavbar-notificationBtn" aria-label="Notifications">
            <Icon name="bell" size={18} />
          </button>

          <div className="fwpNavbar-userProfile">
            <div className="fwpNavbar-avatar">N</div>
            <div>
              <strong>NorthStar Retail</strong>
              <small>Employer Account</small>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Drawer Overlay */}
      <div
        className={`fwpNavbar-sidebarBackdrop ${sidebarOpen ? "open" : ""}`}
        onClick={() => setSidebarOpen(false)}
      />

      {/* Sidebar Navigation Drawer */}
      <aside className={`fwpNavbar-sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="fwpNavbar-sidebarTop">
          <div className="fwpNavbar-mobileDrawerHeader">
            <span className="fwpNavbar-brand">
              FairWork<span className="fwpNavbar-brandAccent">Pulse</span>
            </span>
            <button
              type="button"
              style={{ background: "none", border: "none", cursor: "pointer" }}
              onClick={() => setSidebarOpen(false)}
            >
              <Icon name="close" size={20} />
            </button>
          </div>

          <nav className="fwpNavbar-navigation" aria-label="Employer navigation">
            <Link
              href="/Employer/employerdashboard"
              className={`fwpNavbar-navItem ${
                isPathActive("/Employer/employerdashboard") ? "fwpNavbar-active" : ""
              }`}
              onClick={() => setSidebarOpen(false)}
            >
              <Icon name="overview" />
              Overview
            </Link>

            <Link
              href="/Employer/employerReviews"
              className={`fwpNavbar-navItem ${
                isPathActive("/Employer/employerReviews") ? "fwpNavbar-active" : ""
              }`}
              onClick={() => setSidebarOpen(false)}
            >
              <Icon name="reviews" />
              Reviews
            </Link>

            <Link
              href="/Employer/employeranalytics"
              className={`fwpNavbar-navItem ${
                isPathActive("/Employer/employeranalytics") ? "fwpNavbar-active" : ""
              }`}
              onClick={() => setSidebarOpen(false)}
            >
              <Icon name="analytics" />
              Analytics
            </Link>
          </nav>
        </div>

        <div className="fwpNavbar-sidebarBottom">
          <Link
            href="/Employer/employeeverification"
            className={`fwpNavbar-navItem ${
              isPathActive("/Employer/employeeverification") ? "fwpNavbar-active" : ""
            }`}
            onClick={() => setSidebarOpen(false)}
          >
            <Icon name="verification" />
            Employee Verification
          </Link>

          <button type="button" className="fwpNavbar-navItem fwpNavbar-logout" onClick={handleLogout} disabled={loggingOut} aria-busy={loggingOut}>
            <Icon name="logout" />
            {loggingOut ? "Logging out..." : "Logout"}
          </button>
          {logoutError && <p role="alert" style={{ color: "#b91c1c", padding: "0 12px", fontSize: 13 }}>{logoutError}</p>}
        </div>
      </aside>
    </>
  );
}
