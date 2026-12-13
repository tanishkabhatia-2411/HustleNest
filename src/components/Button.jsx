import React from 'react';
import { Link } from 'react-router-dom';

/**
 * Reusable Button component for HustleNest.
 * Renders a semantic <Link> when `to` is provided so navigation links never nest
 * interactive <button> elements inside <a> tags.
 */
export const Button = ({
  variant = 'primary',
  size = 'md',
  onClick,
  children,
  type = 'button',
  disabled = false,
  isLoading = false,
  loadingLabel,
  to,
  className = '',
  ...props
}) => {
  const isDisabled = disabled || isLoading;
  const classes = `btn btn-${variant} btn-${size}${isLoading ? ' is-loading' : ''}${className ? ` ${className}` : ''}`;

  if (to) {
    return (
      <Link
        to={to}
        className={classes}
        onClick={isDisabled ? (e) => e.preventDefault() : onClick}
        aria-disabled={isDisabled || undefined}
        tabIndex={isDisabled ? -1 : undefined}
        {...props}
      >
        {isLoading && loadingLabel ? loadingLabel : children}
      </Link>
    );
  }

  return (
    <button
      type={type}
      className={classes}
      onClick={onClick}
      disabled={isDisabled}
      aria-busy={isLoading || undefined}
      {...props}
    >
      {isLoading && loadingLabel ? loadingLabel : children}
    </button>
  );
};

export default Button;
