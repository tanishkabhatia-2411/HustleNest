/**
 * Reusable Form Components for HustleNest
 *
 * Controlled form primitives supporting validation errors, accessible labels,
 * ARIA descriptions, password visibility toggles, character counters, and loading states.
 */

import React, { useState } from 'react';

// ─── FormError ────────────────────────────────────────────────────────────────
export const FormError = ({ id, message }) => {
  if (!message) return null;
  return (
    <span id={id} className="form-error" role="alert">
      {message}
    </span>
  );
};

// ─── FormSection ─────────────────────────────────────────────────────────────
export const FormSection = ({ title, children, style }) => (
  <div
    style={{
      marginBottom: '1.5rem',
      paddingBottom: '1.5rem',
      borderBottom: '1px solid var(--border-color)',
      ...style,
    }}
  >
    {title && (
      <h3
        style={{
          fontSize: '1rem',
          fontWeight: 700,
          color: 'var(--primary-color)',
          marginBottom: '1rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.4rem',
        }}
      >
        {title}
      </h3>
    )}
    {children}
  </div>
);

// ─── TextInput ────────────────────────────────────────────────────────────────
export const TextInput = ({
  label,
  id,
  name,
  value = '',
  onChange,
  onBlur,
  placeholder = '',
  error,
  required = false,
  type = 'text',
  disabled = false,
  hint,
  showPasswordToggle = false,
  maxLength,
  showCount = false,
  inputRef,
  className = '',
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const fieldId = id || name;
  const errorId = `${fieldId}-error`;
  const hintId = `${fieldId}-hint`;
  const isPasswordField = type === 'password' && showPasswordToggle;
  const resolvedType = isPasswordField ? (showPassword ? 'text' : 'password') : type;
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ') || undefined;
  const stringValue = typeof value === 'string' ? value : String(value ?? '');

  return (
    <div className="form-group">
      {label && (
        <label className="form-label" htmlFor={fieldId}>
          {label}{' '}
          {required ? (
            <span style={{ color: 'var(--status-error-text)' }} aria-hidden="true">*</span>
          ) : (
            <span className="form-optional-tag">(Optional)</span>
          )}
        </label>
      )}
      {hint && (
        <p id={hintId} className="form-hint">
          {hint}
        </p>
      )}
      <div className={isPasswordField ? 'input-password-wrapper' : undefined}>
        <input
          ref={inputRef}
          id={fieldId}
          type={resolvedType}
          name={name}
          className={`form-input${isPasswordField ? ' form-input-password' : ''}${error ? ' form-input-error' : ''}${className ? ` ${className}` : ''}`}
          value={stringValue}
          onChange={onChange}
          onBlur={onBlur}
          placeholder={placeholder}
          disabled={disabled}
          maxLength={maxLength}
          aria-describedby={describedBy}
          aria-invalid={Boolean(error)}
          aria-required={required}
          required={required}
        />
        {isPasswordField && (
          <button
            type="button"
            className="password-toggle-btn"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            aria-pressed={showPassword}
            disabled={disabled}
          >
            {showPassword ? 'Hide' : 'Show'}
          </button>
        )}
      </div>
      {(error || (showCount && maxLength)) && (
        <div className="form-field-meta">
          <div>{error && <FormError id={errorId} message={error} />}</div>
          {showCount && maxLength && (
            <span className={`form-char-count${stringValue.length >= maxLength * 0.9 ? ' near-limit' : ''}`}>
              {stringValue.length} / {maxLength}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

// ─── EmailInput ───────────────────────────────────────────────────────────────
export const EmailInput = ({
  label = 'Email Address',
  id,
  name,
  value,
  onChange,
  onBlur,
  placeholder = 'candidate@example.com',
  error,
  required = false,
  disabled = false,
  hint,
  inputRef,
}) => (
  <TextInput
    type="email"
    label={label}
    id={id}
    name={name}
    value={value}
    onChange={onChange}
    onBlur={onBlur}
    placeholder={placeholder}
    error={error}
    required={required}
    disabled={disabled}
    hint={hint}
    inputRef={inputRef}
  />
);

// ─── SelectInput ──────────────────────────────────────────────────────────────
export const SelectInput = ({
  label,
  id,
  name,
  value = '',
  onChange,
  onBlur,
  options = [],
  error,
  required = false,
  disabled = false,
  placeholder,
  hint,
  selectRef,
}) => {
  const fieldId = id || name;
  const errorId = `${fieldId}-error`;
  const hintId = `${fieldId}-hint`;
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ') || undefined;

  return (
    <div className="form-group">
      {label && (
        <label className="form-label" htmlFor={fieldId}>
          {label}{' '}
          {required && (
            <span style={{ color: 'var(--status-error-text)' }} aria-hidden="true">*</span>
          )}
        </label>
      )}
      {hint && (
        <p id={hintId} className="form-hint">
          {hint}
        </p>
      )}
      <select
        ref={selectRef}
        id={fieldId}
        name={name}
        className={`form-select${error ? ' form-input-error' : ''}`}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        disabled={disabled}
        aria-describedby={describedBy}
        aria-invalid={Boolean(error)}
        aria-required={required}
        required={required}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((opt) =>
          typeof opt === 'string' ? (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ) : (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          )
        )}
      </select>
      <FormError id={errorId} message={error} />
    </div>
  );
};

// ─── TextArea ─────────────────────────────────────────────────────────────────
export const TextArea = ({
  label,
  id,
  name,
  value = '',
  onChange,
  onBlur,
  placeholder = '',
  rows = 4,
  error,
  required = false,
  disabled = false,
  hint,
  maxLength,
  showCount = false,
  textareaRef,
}) => {
  const fieldId = id || name;
  const errorId = `${fieldId}-error`;
  const hintId = `${fieldId}-hint`;
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ') || undefined;
  const stringValue = typeof value === 'string' ? value : String(value ?? '');

  return (
    <div className="form-group">
      {label && (
        <label className="form-label" htmlFor={fieldId}>
          {label}{' '}
          {required ? (
            <span style={{ color: 'var(--status-error-text)' }} aria-hidden="true">*</span>
          ) : (
            <span className="form-optional-tag">(Optional)</span>
          )}
        </label>
      )}
      {hint && (
        <p id={hintId} className="form-hint">
          {hint}
        </p>
      )}
      <textarea
        ref={textareaRef}
        id={fieldId}
        name={name}
        className={`form-textarea${error ? ' form-input-error' : ''}`}
        value={stringValue}
        onChange={onChange}
        onBlur={onBlur}
        placeholder={placeholder}
        rows={rows}
        disabled={disabled}
        maxLength={maxLength}
        aria-describedby={describedBy}
        aria-invalid={Boolean(error)}
        aria-required={required}
        required={required}
      />
      {(error || (showCount && maxLength)) && (
        <div className="form-field-meta">
          <div>{error && <FormError id={errorId} message={error} />}</div>
          {showCount && maxLength && (
            <span className={`form-char-count${stringValue.length >= maxLength * 0.9 ? ' near-limit' : ''}`}>
              {stringValue.length} / {maxLength}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

// ─── Checkbox ─────────────────────────────────────────────────────────────────
export const Checkbox = ({ label, id, name, checked, onChange, disabled = false }) => {
  const fieldId = id || name;
  return (
    <div className="form-group" style={{ flexDirection: 'row', alignItems: 'center', gap: '0.5rem' }}>
      <label
        htmlFor={fieldId}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          cursor: 'pointer',
          fontSize: '0.9rem',
          color: 'var(--text-main)',
        }}
      >
        <input
          type="checkbox"
          id={fieldId}
          name={name}
          checked={checked}
          onChange={onChange}
          disabled={disabled}
          style={{ width: '16px', height: '16px', accentColor: 'var(--primary-color)' }}
        />
        {label}
      </label>
    </div>
  );
};

// ─── SubmitButton ─────────────────────────────────────────────────────────────
export const SubmitButton = ({
  label = 'Submit',
  loadingLabel = 'Please wait...',
  isLoading = false,
  disabled = false,
  variant = 'primary',
  size = 'lg',
  fullWidth = true,
  style,
  className = '',
}) => (
  <button
    type="submit"
    className={`btn btn-${variant} btn-${size}${className ? ` ${className}` : ''}`}
    disabled={isLoading || disabled}
    aria-busy={isLoading}
    style={{ width: fullWidth ? '100%' : undefined, marginTop: '1rem', ...style }}
  >
    {isLoading ? (
      <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', justifyContent: 'center' }}>
        <span
          aria-hidden="true"
          style={{
            display: 'inline-block',
            width: '14px',
            height: '14px',
            border: '2px solid rgba(255,255,255,0.4)',
            borderTopColor: 'white',
            borderRadius: '50%',
            animation: 'spin 0.7s linear infinite',
          }}
        />
        {loadingLabel}
      </span>
    ) : (
      label
    )}
  </button>
);
