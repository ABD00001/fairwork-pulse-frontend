"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "../fairwork-auth";
import { useState } from "react";
import "./AdminNavbar.css";

function Icon({ name, size = 18, ...props }) {
  const paths = {
    pulse: <path d="M2 12h4l3-8 4 16 3-12 2 4h4" />,
    overview: (<><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>),
    companies: (<><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></>),
    moderation: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />,
    verification: (<><rect x="3" y="10" width="18" height="11" rx="2" /><path d="M7 10V7a5 5 0 0 1 10 0v3M9 16l2 2 4-4" /></>),
    logout: <path d="M9 3H4v18h5M10 12h11m-4-4 4 4-4 4" />,
    bell: <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />,
    menu: <path d="M4 6h16M4 12h16M4 18h16" />,
    close: <path d="M18 6L6 18M6 6l12 12" />,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>{paths[name] || paths.overview}</svg>;
}

export default function AdminNavbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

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
      console.error("Admin logout failed:", error);
      setLogoutError("Unable to log out. Please try again.");
      setLoggingOut(false);
    }
  }
  const isPathActive = (routePath) => !!pathname && pathname.toLowerCase() === routePath.toLowerCase();

  return (
    <>
      <header className="fwpAdminNavbar-header">
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <button type="button" className="fwpAdminNavbar-menuToggle" aria-label="Toggle Navigation Menu" onClick={() => setSidebarOpen(!sidebarOpen)}><Icon name={sidebarOpen ? "close" : "menu"} size={22} /></button>
          <Link href="/Admin/admindashboard" className="fwpAdminNavbar-brand"><span className="fwpAdminNavbar-brandIcon"><Icon name="pulse" size={16} /></span><div><strong>FairWork Pulse</strong><small className="fwpBrandSubtitle">People · Feedback · Better Workplaces</small></div></Link>
        </div>
        <div className="fwpAdminNavbar-headerActions">
          <button type="button" className="fwpAdminNavbar-iconBtn" aria-label="Notifications"><span className="fwpNotificationDot" /><Icon name="bell" size={18} /></button>
          <div className="fwpAdminNavbar-userProfile"><div className="fwpAdminNavbar-avatar">A</div><div><strong>Admin</strong><small>System Administrator</small></div></div>
        </div>
      </header>
      <div className={`fwpAdminNavbar-sidebarBackdrop ${sidebarOpen ? "open" : ""}`} onClick={() => setSidebarOpen(false)} />
      <aside className={`fwpAdminNavbar-sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="fwpAdminNavbar-sidebarTop">
          <div className="fwpAdminNavbar-mobileDrawerHeader"><span className="fwpAdminNavbar-brand"><span className="fwpAdminNavbar-brandIcon"><Icon name="pulse" size={16} /></span><strong>FairWork Pulse</strong></span><button type="button" style={{ background: "none", border: "none", cursor: "pointer" }} onClick={() => setSidebarOpen(false)}><Icon name="close" size={20} /></button></div>
          <div className="fwpAdminNavbar-mobileUserCard"><div className="fwpAdminNavbar-userProfile"><div className="fwpAdminNavbar-avatar">A</div><div><strong>Admin</strong><small>admin@fairworkpulse.com</small></div></div><button type="button" className="fwpAdminNavbar-iconBtn" aria-label="Notifications"><span className="fwpNotificationDot" /><Icon name="bell" size={18} /></button></div>
          <nav className="fwpAdminNavbar-navigation" aria-label="Admin navigation">
            <Link href="/Admin/admindashboard" className={`fwpAdminNavbar-navItem ${isPathActive("/Admin/admindashboard") ? "fwpAdminNavbar-active" : ""}`} onClick={() => setSidebarOpen(false)}><Icon name="overview" />Overview</Link>
            <Link href="/Admin/admincompanies" className={`fwpAdminNavbar-navItem ${isPathActive("/Admin/admincompanies") ? "fwpAdminNavbar-active" : ""}`} onClick={() => setSidebarOpen(false)}><Icon name="companies" />Companies</Link>
            <Link href="/Admin/reviewmoderation" className={`fwpAdminNavbar-navItem ${isPathActive("/Admin/reviewmoderation") ? "fwpAdminNavbar-active" : ""}`} onClick={() => setSidebarOpen(false)}><Icon name="moderation" />Review Moderation</Link>
          </nav>
        </div>
        <div className="fwpAdminNavbar-sidebarBottom">
          <Link href="/Admin/employerverification" className={`fwpAdminNavbar-navItem ${isPathActive("/Admin/employerverification") ? "fwpAdminNavbar-active" : ""}`} onClick={() => setSidebarOpen(false)}><Icon name="verification" />Employer Verification</Link>
          <button type="button" className="fwpAdminNavbar-navItem fwpAdminNavbar-logout" onClick={handleLogout} disabled={loggingOut} aria-busy={loggingOut}><Icon name="logout" />{loggingOut ? "Logging out..." : "Logout"}</button>
          {logoutError && <p role="alert" style={{ color: "#b91c1c", padding: "0 12px", fontSize: 13 }}>{logoutError}</p>}
        </div>
      </aside>
    </>
  );
}
