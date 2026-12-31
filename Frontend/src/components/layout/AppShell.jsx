import { NavLink, useLocation } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import DashboardLayout from "../dashboard/DashboardLayout";

import { DashboardIcon } from "../dashboard/DashboardNavItem";

function getInitialTheme() {
  const savedTheme = localStorage.getItem("farmtech-theme");
  if (savedTheme === "light" || savedTheme === "dark") {
    return savedTheme;
  }

  return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function AppShell({ children }) {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const normalizedPathname = pathname.replace(/\/+$/, "") || "/";
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const menuRef = useRef(null);
  const toggleRef = useRef(null);

  useEffect(() => {
    if (!isMenuOpen) return;
    function dismiss(event) {
      if (!menuRef.current?.contains(event.target) && !toggleRef.current?.contains(event.target)) {
        setIsMenuOpen(false);
      }
    }
    function onKey(event) {
      if (event.key === "Escape") {
        setIsMenuOpen(false);
        toggleRef.current?.focus();
      }
    }
    const desktop = window.matchMedia("(min-width: 1024px)");
    const close = () => setIsMenuOpen(false);
    desktop.addEventListener("change", close);
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      desktop.removeEventListener("change", close);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, [isMenuOpen]);

  const [theme, setTheme] = useState(getInitialTheme);
  useEffect(() => {
    setIsMenuOpen(false);
  }, [pathname]);

  function toggleTheme() {
    const nextTheme = theme === "light" ? "dark" : "light";
    localStorage.setItem("farmtech-theme", nextTheme);
    setTheme(nextTheme);
  }

  const farmerNavItems = [
    { label: "Home", path: "/" },
    { label: "Marketplace", path: "/marketplace" },
    { label: "Dashboard", path: "/dashboard" },
    { label: "My listings", path: "/my-listings" },
    { label: "Sell", path: "/sell" },
    { label: "Orders", path: "/orders" },
    { label: "Profile", path: "/profile" }
  ];
  const accountNavItems = [
    { label: "Home", path: "/" },
    { label: "Marketplace", path: "/marketplace" },
    { label: "Orders", path: "/orders" },
    { label: "Profile", path: "/profile" }
  ];
  const customerNavItems = [
    { label: "Home", path: "/" },
    { label: "Marketplace", path: "/marketplace" },
    { label: "Dashboard", path: "/dashboard" },
    { label: "Orders", path: "/orders" },
    { label: "Profile", path: "/profile" }
  ];
  const guestNavItems = [
    { label: "Home", path: "/" },
    { label: "Marketplace", path: "/marketplace" },
    { label: "Login", path: "/login" },
    { label: "Register", path: "/register" }
  ];
  const navItems = user
    ? user.role === "FARMER"
      ? farmerNavItems
      : user.role === "CUSTOMER"
        ? customerNavItems
        : accountNavItems
    : guestNavItems;
  const workspacePaths = ["/dashboard", "/my-listings", "/sell", "/orders", "/profile"];
  const isWorkspaceRoute =
    Boolean(user) &&
    (workspacePaths.includes(normalizedPathname) || normalizedPathname.startsWith("/my-listings/"));
  const isAuthRoute = normalizedPathname === "/login" || normalizedPathname === "/register";
  return (
    <div
      className={`app-shell ${normalizedPathname === "/" ? "home-shell" : normalizedPathname === "/marketplace" ? "market-shell" : ""} ${isAuthRoute ? "app-shell--login" : ""}`}
      data-theme={theme}
    >
      <header className="site-header">
        <nav className="navbar" aria-label="Main navigation">
          <NavLink to="/" className="brand" onClick={() => setIsMenuOpen(false)} aria-label="FARM-TECH home">
            <img className="brand-mark" src={`${import.meta.env.BASE_URL}assets/farm-tech-logo.svg`} width="34" height="34" alt="" />FARM-TECH
          </NavLink>

          <div className="nav-links" aria-label="Desktop navigation">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
              >
                {item.label}
              </NavLink>
            ))}

            {user && (
              <button type="button" className="nav-link nav-logout" onClick={logout}>
                Logout
              </button>
            )}
          </div>

          <button
            type="button"
            className="theme-switch"
            aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
            onClick={toggleTheme}
          >
            <DashboardIcon name={theme === "light" ? "moon" : "sun"} />
          </button>
          <button
            type="button"
            ref={toggleRef}
            className="nav-toggle"
            aria-label={isMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={isMenuOpen}
            aria-controls="public-navigation-menu"
            onClick={() => setIsMenuOpen((open) => !open)}
          >
            <DashboardIcon name={isMenuOpen ? "close" : "menu"} />
          </button>
        </nav>

        <div
          ref={menuRef}
          inert={isMenuOpen ? undefined : ""}
          id="public-navigation-menu"
          className={`mobile-menu ${isMenuOpen ? "open" : ""}`}
        >
          <div className="mobile-menu-list">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
                onClick={() => setIsMenuOpen(false)}
              >
                {item.label}
              </NavLink>
            ))}

            {user && (
              <button
                type="button"
                className="nav-link nav-logout"
                onClick={() => {
                  logout();
                  setIsMenuOpen(false);
                }}
              >
                Logout
              </button>
            )}
          </div>
        </div>
      </header>

      <main key={isAuthRoute ? "account-access" : normalizedPathname} className={`main-content ${isWorkspaceRoute ? "dashboard-main-content" : ""}`}>
        {isWorkspaceRoute ? (
          <DashboardLayout theme={theme}>{children}</DashboardLayout>
        ) : (
          children
        )}
      </main>

      <footer className="site-footer">
        <div className="footer-inner">
          <span>© 2026 FARM-TECH</span>
          <span>Smart agricultural commerce foundation</span>
        </div>
      </footer>
    </div>
  );
}

export default AppShell;
