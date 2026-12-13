import React from 'react';

/**
 * Accessible Theme Toggle Button for HustleNest (Light / Dark Mode)
 */
export const ThemeToggle = ({ theme, onToggleTheme }) => {
  const isDark = theme === 'dark';
  const label = isDark ? 'Switch to light mode' : 'Switch to dark mode';

  return (
    <button
      type="button"
      className="theme-toggle-btn"
      onClick={onToggleTheme}
      aria-label={label}
      aria-pressed={isDark}
      title={label}
    >
      <span aria-hidden="true">{isDark ? '☀️' : '🌙'}</span>
    </button>
  );
};

export default ThemeToggle;
