import React, { useState, useEffect, useRef } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import ThemeToggle from './ThemeToggle';
import UserMenu from './UserMenu';
import BrandLogoMark from './BrandLogoMark';

const DRAWER_FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

export const Navbar = ({
  theme,
  onToggleTheme,
  user,
  onLogout,
  savedCount = 0,
  applicationCount = 0,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const routeKey = `${location.pathname}${location.search}`;
  const [prevRouteKey, setPrevRouteKey] = useState(routeKey);
  const drawerRef = useRef(null);
  const hamburgerRef = useRef(null);

  // Close mobile drawer automatically on route navigation
  if (routeKey !== prevRouteKey) {
    setPrevRouteKey(routeKey);
    if (mobileOpen) {
      setMobileOpen(false);
    }
  }

  // Manage drawer Escape dismissal, focus trap, and body scroll lock
  useEffect(() => {
    if (!mobileOpen) return undefined;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const rafId = window.requestAnimationFrame(() => {
      const focusables = drawerRef.current
        ? Array.from(drawerRef.current.querySelectorAll(DRAWER_FOCUSABLE_SELECTOR))
        : [];
      focusables[0]?.focus();
    });

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setMobileOpen(false);
        hamburgerRef.current?.focus();
        return;
      }

      if (e.key === 'Tab' && drawerRef.current) {
        const focusables = Array.from(
          drawerRef.current.querySelectorAll(DRAWER_FOCUSABLE_SELECTOR)
        );
        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && (document.activeElement === first || !drawerRef.current.contains(document.activeElement))) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileOpen]);

  const closeMenu = () => {
    setMobileOpen(false);
  };

  const handleCloseWithFocusRestore = () => {
    setMobileOpen(false);
    window.requestAnimationFrame(() => {
      hamburgerRef.current?.focus();
    });
  };

  const handleMobileLogout = () => {
    closeMenu();
    onLogout();
  };

  const isLogged = user && user.isLogged;
  const userName = user?.name || user?.email || 'Candidate';

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        {/* Brand Logo */}
        <Link to="/" className="brand-logo" onClick={closeMenu}>
          <span className="logo-badge"><BrandLogoMark /></span>
          <span>HustleNest</span>
        </Link>

        {/* Desktop Navigation Links */}
        <nav className="desktop-nav" aria-label="Main navigation">
          <ul className="nav-links">
            <li>
              <NavLink to="/" end className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
                Home
              </NavLink>
            </li>
            <li>
              <NavLink to="/jobs" className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
                Jobs
                {savedCount > 0 && <span className="nav-badge" aria-label={`${savedCount} saved jobs`}>{savedCount}</span>}
              </NavLink>
            </li>
            <li>
              <NavLink to="/generate-cv" className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
                Generate CV
              </NavLink>
            </li>
            <li>
              <NavLink to="/applications" className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
                My Applications
                {applicationCount > 0 && (
                  <span className="nav-badge" aria-label={`${applicationCount} applications`}>{applicationCount}</span>
                )}
              </NavLink>
            </li>
            <li>
              <NavLink to="/recruiter" className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
                Recruiter Hub
              </NavLink>
            </li>
          </ul>
        </nav>

        {/* Desktop Actions */}
        <div className="nav-actions desktop-actions">
          <ThemeToggle theme={theme} onToggleTheme={onToggleTheme} />
          <UserMenu user={user} onLogout={onLogout} />
        </div>

        {/* Mobile Header Right Actions (Theme Toggle + Hamburger) */}
        <div className="mobile-header-actions">
          <ThemeToggle theme={theme} onToggleTheme={onToggleTheme} />
          <button
            ref={hamburgerRef}
            type="button"
            className="mobile-hamburger-btn"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation-drawer"
          >
            <span aria-hidden="true">{mobileOpen ? '✕' : '☰'}</span>
          </button>
        </div>
      </div>

      {/* MOBILE OVERLAY DRAWER */}
      {mobileOpen && (
        <div className="mobile-drawer-backdrop" onClick={handleCloseWithFocusRestore}>
          <div
            id="mobile-navigation-drawer"
            className="mobile-drawer-content"
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation menu"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mobile-drawer-header">
              <Link to="/" className="brand-logo" onClick={closeMenu}>
                <span className="logo-badge"><BrandLogoMark /></span>
                <span>HustleNest</span>
              </Link>
              <button
                type="button"
                className="close-btn"
                aria-label="Close navigation menu"
                onClick={handleCloseWithFocusRestore}
              >
                ✕
              </button>
            </div>

            {/* User Profile Card inside Drawer */}
            <div className="mobile-drawer-user">
              {isLogged ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div className="user-avatar" style={{ width: '40px', height: '40px', fontSize: '1.1rem' }} aria-hidden="true">
                    {userName.charAt(0).toUpperCase()}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-main)' }}>
                      {userName}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', overflowWrap: 'anywhere' }}>
                      {user.email || 'Candidate User'}
                    </div>
                    {user.country && (
                      <div style={{ fontSize: '0.75rem', color: 'var(--primary-color)', marginTop: '0.1rem' }}>
                        📍 {user.country} • {user.role === 'recruiter' ? '👔 Recruiter' : '🎓 Student'}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Guest Candidate</span>
                  <Link to="/login" className="btn btn-primary btn-sm" onClick={closeMenu}>
                    Sign In / Register
                  </Link>
                </div>
              )}
            </div>

            {/* Mobile Drawer Menu Links */}
            <ul className="mobile-drawer-links">
              <li>
                <NavLink to="/" end className={({ isActive }) => (isActive ? 'mobile-link active' : 'mobile-link')} onClick={closeMenu}>
                  🏠 Home
                </NavLink>
              </li>
              <li>
                <NavLink to="/jobs" className={({ isActive }) => (isActive ? 'mobile-link active' : 'mobile-link')} onClick={closeMenu}>
                  💼 Browse Jobs {savedCount > 0 ? `(${savedCount} saved)` : ''}
                </NavLink>
              </li>
              <li>
                <NavLink to="/generate-cv" className={({ isActive }) => (isActive ? 'mobile-link active' : 'mobile-link')} onClick={closeMenu}>
                  📄 Generate My CV
                </NavLink>
              </li>
              <li>
                <NavLink to="/applications" className={({ isActive }) => (isActive ? 'mobile-link active' : 'mobile-link')} onClick={closeMenu}>
                  📁 My Applications {applicationCount > 0 ? `(${applicationCount})` : ''}
                </NavLink>
              </li>
              <li>
                <NavLink to="/recruiter" className={({ isActive }) => (isActive ? 'mobile-link active' : 'mobile-link')} onClick={closeMenu}>
                  👔 Recruiter Hub
                </NavLink>
              </li>

              {isLogged && (
                <>
                  {user.role !== 'recruiter' && (
                    <li style={{ borderTop: '1px solid var(--border-color)', marginTop: '0.5rem', paddingTop: '0.5rem' }}>
                      <NavLink to="/profile" className={({ isActive }) => (isActive ? 'mobile-link active' : 'mobile-link')} onClick={closeMenu}>
                        👤 My Profile &amp; Preferences
                      </NavLink>
                    </li>
                  )}
                  <li style={user.role === 'recruiter' ? { borderTop: '1px solid var(--border-color)', marginTop: '0.5rem', paddingTop: '0.5rem' } : undefined}>
                    <button
                      type="button"
                      className="mobile-link danger"
                      onClick={handleMobileLogout}
                    >
                      🚪 Sign Out ({userName})
                    </button>
                  </li>
                </>
              )}
            </ul>
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
