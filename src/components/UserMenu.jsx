import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';

export const UserMenu = ({ user, onLogout }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const location = useLocation();
  const routeKey = `${location.pathname}${location.search}`;
  const [prevRouteKey, setPrevRouteKey] = useState(routeKey);

  // Close dropdown automatically when route changes
  if (routeKey !== prevRouteKey) {
    setPrevRouteKey(routeKey);
    if (isOpen) {
      setIsOpen(false);
    }
  }

  // Close dropdown on outside click or focus leaving wrapper
  useEffect(() => {
    if (!isOpen) return undefined;

    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    const handleGlobalKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleGlobalKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleGlobalKeyDown);
    };
  }, [isOpen]);

  if (!user || !user.isLogged) {
    return (
      <Link to="/login" className="btn btn-primary btn-sm">
        Login
      </Link>
    );
  }

  const displayName = user.name || user.email || 'User';
  const initial = displayName.charAt(0).toUpperCase();

  const focusMenuItemAt = (index) => {
    const items = menuRef.current
      ? Array.from(menuRef.current.querySelectorAll('[role="menuitem"]'))
      : [];
    if (items.length === 0) return;
    const wrapped = ((index % items.length) + items.length) % items.length;
    items[wrapped]?.focus();
  };

  const handleTriggerKeyDown = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        window.requestAnimationFrame(() => {
          focusMenuItemAt(e.key === 'ArrowUp' ? -1 : 0);
        });
      } else {
        focusMenuItemAt(e.key === 'ArrowUp' ? -1 : 0);
      }
    }
  };

  const handleMenuKeyDown = (e) => {
    const items = menuRef.current
      ? Array.from(menuRef.current.querySelectorAll('[role="menuitem"]'))
      : [];
    if (items.length === 0) return;
    const currentIndex = items.indexOf(document.activeElement);

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      focusMenuItemAt(currentIndex + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      focusMenuItemAt(currentIndex <= 0 ? items.length - 1 : currentIndex - 1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      focusMenuItemAt(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      focusMenuItemAt(items.length - 1);
    } else if (e.key === 'Tab') {
      setIsOpen(false);
    }
  };

  const handleLogoutClick = () => {
    setIsOpen(false);
    onLogout();
  };

  return (
    <div className="user-menu-wrapper" ref={dropdownRef}>
      <button
        ref={triggerRef}
        type="button"
        className="user-menu-trigger"
        onClick={() => setIsOpen((prev) => !prev)}
        onKeyDown={handleTriggerKeyDown}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={isOpen ? 'user-account-menu' : undefined}
        aria-label={`Account menu for ${displayName}`}
      >
        <span className="user-avatar" aria-hidden="true">{initial}</span>
        <span>{displayName}</span>
        <span style={{ fontSize: '0.75rem', opacity: 0.7 }} aria-hidden="true">▼</span>
      </button>

      {isOpen && (
        <div
          id="user-account-menu"
          ref={menuRef}
          className="user-dropdown"
          role="menu"
          aria-label="User account options"
          onKeyDown={handleMenuKeyDown}
        >
          <div style={{ padding: '0.5rem 0.85rem', borderBottom: '1px solid var(--border-color)', marginBottom: '0.25rem' }}>
            <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-main)' }}>{displayName}</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', overflowWrap: 'anywhere' }}>{user.email}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--primary-color)', fontWeight: 600, marginTop: '0.2rem', textTransform: 'capitalize' }}>
              {user.role === 'recruiter' ? '👔 Recruiter Profile' : '🎓 Student Candidate'}
            </div>
          </div>

          {user.role !== 'recruiter' && (
            <>
              <Link to="/profile" role="menuitem" className="dropdown-item" onClick={() => setIsOpen(false)}>
                👤 My Profile
              </Link>
              <Link to="/generate-cv" role="menuitem" className="dropdown-item" onClick={() => setIsOpen(false)}>
                📄 Generate My CV
              </Link>
              <Link to="/applications" role="menuitem" className="dropdown-item" onClick={() => setIsOpen(false)}>
                📁 My Applications
              </Link>
            </>
          )}
          {user.role === 'recruiter' && (
            <Link to="/recruiter" role="menuitem" className="dropdown-item" onClick={() => setIsOpen(false)}>
              👔 Recruiter Hub
            </Link>
          )}

          <div style={{ borderTop: '1px solid var(--border-color)', marginTop: '0.35rem', paddingTop: '0.35rem' }}>
            <button
              type="button"
              role="menuitem"
              className="dropdown-item danger"
              onClick={handleLogoutClick}
            >
              🚪 Sign Out
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserMenu;
