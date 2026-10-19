
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { signOut } from "../fairwork-auth";

export default function Sidebar({ sidebarOpen, setSidebarOpen, Icon }) {
  const pathname = usePathname();
  const router = useRouter();

  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  const navItems = [
    { name: "Overview", href: "/employeeoverview", icon: "home" },
    { name: "Reviews", href: "/personalReviews", icon: "review" },
    { name: "Wellbeing", href: "/employeeWellbeing", icon: "heart" },
    { name: "Insights", href: "/employeeInsights", icon: "insights" },
  ];

  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);
    setLogoutError("");

    try {
      // Sign out of the current AWS Cognito session.
      await signOut();

      // Close the mobile sidebar.
      setSidebarOpen(false);

      // Redirect to the login page.
      router.replace("/Login");
      router.refresh();
    } catch (error) {
      console.error("Logout failed:", error);
      setLogoutError("Unable to log out. Please try again.");
      setLoggingOut(false);
    }
  };

  return (
    <>
      {/* Mobile Drawer Backdrop */}
      <div
        className={`fwpEmployee-sidebarBackdrop ${sidebarOpen ? "open" : ""}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`fwpEmployee-sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="fwpEmployee-sidebarTop">
          <div className="fwpEmployee-mobileUserCard">
            <div className="fwpEmployee-accountMobile">
              <div className="fwpAvatarCircle">E</div>
              <div>
                <strong>Employee Account</strong>
                <small>employee@fairwork.com</small>
              </div>
            </div>
          </div>

          <nav
            className="fwpEmployee-navigation"
            aria-label="Employee navigation"
          >
            {navItems.map((item) => {
              const isActive = pathname === item.href;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`fwpEmployee-navItem ${
                    isActive ? "fwpEmployee-active" : ""
                  }`}
                  onClick={() => setSidebarOpen(false)}
                >
                  <Icon name={item.icon} />
                  {item.name}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="fwpEmployee-sidebarBottom">
          <button
            className="fwpEmployee-navItem"
            type="button"
          >
            <Icon name="settings" />
            Settings
          </button>

          {logoutError && (
            <p role="alert">{logoutError}</p>
          )}

          <button
            type="button"
            className="fwpEmployee-navItem fwpEmployee-logout"
            onClick={handleLogout}
            disabled={loggingOut}
          >
            <Icon name="logout" />
            {loggingOut ? "Logging out..." : "Logout"}
          </button>
        </div>
      </aside>
    </>
  );
}
