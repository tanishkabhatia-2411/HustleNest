import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/Button';
import BrandLogoMark from '../components/BrandLogoMark';
import {
  EmailInput,
  SelectInput,
  SubmitButton,
  TextInput,
} from '../components/forms/FormComponents';
import { useAuth } from '../hooks/useContextHooks';
import {
  focusFirstInvalidField,
  getPasswordStrength,
  validateLoginForm,
  validateSignupForm,
} from '../utils/validation';

export const COUNTRIES = [
  'India',
  'United States',
  'United Kingdom',
  'Canada',
  'Australia',
  'Germany',
  'France',
  'Singapore',
  'United Arab Emirates',
  'Other',
];

export const Login = ({ onLoginUser }) => {
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState('login');
  const [role, setRole] = useState('student');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loginFormRef = useRef(null);
  const signupFormRef = useRef(null);

  // Login Form State
  const [loginData, setLoginData] = useState({
    email: currentUser?.email || 'alex.j@hustlenest.io',
    password: '',
  });
  const [loginErrors, setLoginErrors] = useState({});
  const [loginBannerError, setLoginBannerError] = useState('');

  // Signup Form State
  const [signupData, setSignupData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    country: 'India',
    searchLocation: 'Worldwide',
    specificCountry: 'United States',
    workMode: 'Any',
    college: '',
  });
  const [signupErrors, setSignupErrors] = useState({});
  const [signupBannerError, setSignupBannerError] = useState('');

  const passwordStrength = getPasswordStrength(signupData.password);

  // Preset Demo Logins
  const handleQuickLogin = (demoRole) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setLoginBannerError('');
    const demoUser =
      demoRole === 'student'
        ? {
            isLogged: true,
            role: 'student',
            name: 'Alex Johnson',
            email: 'alex.j@hustlenest.io',
            country: 'India',
            searchLocation: 'Worldwide',
            workMode: 'Remote / Work from Home',
            college: 'National Institute of Technology',
          }
        : {
            isLogged: true,
            role: 'recruiter',
            name: 'Sarah TechRecruiter',
            email: 'recruiter@techcorp.com',
            country: 'United States',
            searchLocation: 'Worldwide',
            workMode: 'Hybrid',
            company: 'CloudScale Global',
          };

    const result = onLoginUser(demoUser);
    setIsSubmitting(false);
    if (result && result.success === false) {
      setLoginBannerError(result.message || 'Could not complete demo sign-in.');
      return;
    }
    navigate(demoRole === 'recruiter' ? '/recruiter' : '/jobs');
  };

  const handleLoginChange = (e) => {
    const { name, value } = e.target;
    setLoginData((prev) => ({ ...prev, [name]: value }));
    if (loginErrors[name]) {
      setLoginErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (loginBannerError) setLoginBannerError('');
  };

  const handleLoginBlur = (fieldName) => {
    const { errors } = validateLoginForm(loginData);
    if (errors[fieldName]) {
      setLoginErrors((prev) => ({ ...prev, [fieldName]: errors[fieldName] }));
    }
  };

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    setLoginBannerError('');
    const validation = validateLoginForm(loginData);
    if (!validation.isValid) {
      setLoginErrors(validation.errors);
      focusFirstInvalidField(loginFormRef.current, validation.errors);
      return;
    }

    setIsSubmitting(true);
    // Do not store plaintext passwords in localStorage
    const loggedUser = {
      isLogged: true,
      role,
      name: currentUser?.name || (role === 'student' ? 'Alex Johnson' : 'Recruiter Admin'),
      email: loginData.email.trim(),
      country: currentUser?.country || 'India',
      searchLocation: currentUser?.searchLocation || 'Worldwide',
      workMode: currentUser?.workMode || 'Any',
    };

    const result = onLoginUser(loggedUser);
    setIsSubmitting(false);

    if (result && result.success === false) {
      setLoginBannerError(result.message || 'Could not sign in. Please check browser storage.');
      return;
    }
    navigate(role === 'recruiter' ? '/recruiter' : '/jobs');
  };

  const handleSignupChange = (e) => {
    const { name, value } = e.target;
    setSignupData((prev) => ({ ...prev, [name]: value }));
    if (signupErrors[name]) {
      setSignupErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (name === 'password' && signupErrors.confirmPassword) {
      setSignupErrors((prev) => ({ ...prev, confirmPassword: '' }));
    }
    if (signupBannerError) setSignupBannerError('');
  };

  const handleSignupBlur = (fieldName) => {
    const { errors } = validateSignupForm(signupData);
    if (errors[fieldName]) {
      setSignupErrors((prev) => ({ ...prev, [fieldName]: errors[fieldName] }));
    }
  };

  const handleSignupSubmit = (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    setSignupBannerError('');
    const validation = validateSignupForm(signupData);
    if (!validation.isValid) {
      setSignupErrors(validation.errors);
      focusFirstInvalidField(signupFormRef.current, validation.errors);
      return;
    }

    setIsSubmitting(true);
    // Store profile preferences only; never store plaintext passwords in localStorage
    const newUser = {
      isLogged: true,
      role,
      name: signupData.name.trim(),
      email: signupData.email.trim(),
      country: signupData.country,
      searchLocation: signupData.searchLocation,
      specificCountry: signupData.specificCountry,
      workMode: signupData.workMode,
      college: signupData.college.trim() || 'University Graduate',
    };

    const result = onLoginUser(newUser);
    setIsSubmitting(false);

    if (result && result.success === false) {
      setSignupBannerError(result.message || 'Could not create account in browser storage.');
      return;
    }
    navigate(role === 'recruiter' ? '/recruiter' : '/jobs');
  };

  return (
    <div className="login-page section">
      <div className="container" style={{ maxWidth: '560px' }}>
        <div className="auth-card">
          {/* Header Branding */}
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <div
              className="logo-badge"
              style={{ width: '52px', height: '52px', fontSize: '1.6rem', margin: '0 auto 1rem' }}
            >
              <BrandLogoMark />
            </div>
            <h1 style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-main)' }}>
              Welcome to HustleNest
            </h1>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginTop: '0.3rem' }}>
              Find your next opportunity. Build your future.
            </p>
          </div>

          {/* Auth Tab Switcher (Login vs Create Account) */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '0.5rem',
              padding: '0.35rem',
              backgroundColor: 'var(--bg-surface-secondary)',
              borderRadius: 'var(--radius-md)',
              marginBottom: '1.75rem',
            }}
          >
            <button
              type="button"
              className={`btn ${activeTab === 'login' ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => {
                setActiveTab('login');
                setLoginBannerError('');
              }}
            >
              🔑 Sign In
            </button>
            <button
              type="button"
              className={`btn ${activeTab === 'signup' ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => {
                setActiveTab('signup');
                setSignupBannerError('');
              }}
            >
              ✨ Create Account
            </button>
          </div>

          {/* Persona Selection */}
          <div
            style={{
              display: 'flex',
              gap: '1rem',
              alignItems: 'center',
              justifyContent: 'center',
              flexWrap: 'wrap',
              marginBottom: '1.5rem',
              fontSize: '0.88rem',
            }}
          >
            <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>I am a:</span>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}>
              <input
                type="radio"
                name="role"
                value="student"
                checked={role === 'student'}
                onChange={() => setRole('student')}
              />
              🎓 Student / Candidate
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}>
              <input
                type="radio"
                name="role"
                value="recruiter"
                checked={role === 'recruiter'}
                onChange={() => setRole('recruiter')}
              />
              👔 Recruiter
            </label>
          </div>

          {/* TAB 1: LOGIN FORM */}
          {activeTab === 'login' && (
            <form ref={loginFormRef} noValidate onSubmit={handleLoginSubmit}>
              {loginBannerError && (
                <div
                  role="alert"
                  style={{
                    backgroundColor: 'var(--status-error-bg)',
                    color: 'var(--status-error-text)',
                    padding: '0.65rem 1rem',
                    borderRadius: 'var(--radius-md)',
                    marginBottom: '1.25rem',
                    fontSize: '0.88rem',
                    fontWeight: 600,
                  }}
                >
                  {loginBannerError}
                </div>
              )}

              <EmailInput
                id="login-email"
                name="email"
                label="Email Address"
                value={loginData.email}
                onChange={handleLoginChange}
                onBlur={() => handleLoginBlur('email')}
                placeholder="candidate@hustlenest.io"
                error={loginErrors.email}
                required
              />

              <TextInput
                id="login-password"
                name="password"
                type="password"
                label="Password"
                value={loginData.password}
                onChange={handleLoginChange}
                onBlur={() => handleLoginBlur('password')}
                placeholder="••••••••"
                error={loginErrors.password}
                showPasswordToggle
                required
              />

              <SubmitButton
                label="Sign In to HustleNest"
                loadingLabel="Signing in..."
                isLoading={isSubmitting}
              />

              <div
                style={{
                  marginTop: '1.75rem',
                  paddingTop: '1.25rem',
                  borderTop: '1px solid var(--border-color)',
                  textAlign: 'center',
                }}
              >
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
                  Quick Demo Access:
                </p>
                <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                  <Button
                    variant="outline"
                    size="sm"
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => handleQuickLogin('student')}
                  >
                    🎓 Demo Student
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => handleQuickLogin('recruiter')}
                  >
                    👔 Demo Recruiter
                  </Button>
                </div>
              </div>
            </form>
          )}

          {/* TAB 2: SIGNUP FORM */}
          {activeTab === 'signup' && (
            <form ref={signupFormRef} noValidate onSubmit={handleSignupSubmit}>
              {signupBannerError && (
                <div
                  role="alert"
                  style={{
                    backgroundColor: 'var(--status-error-bg)',
                    color: 'var(--status-error-text)',
                    padding: '0.65rem 1rem',
                    borderRadius: 'var(--radius-md)',
                    marginBottom: '1.25rem',
                    fontSize: '0.88rem',
                    fontWeight: 600,
                  }}
                >
                  {signupBannerError}
                </div>
              )}

              <TextInput
                id="signup-name"
                name="name"
                label="Full Name"
                value={signupData.name}
                onChange={handleSignupChange}
                onBlur={() => handleSignupBlur('name')}
                placeholder="e.g. Alex Johnson"
                error={signupErrors.name}
                required
              />

              <EmailInput
                id="signup-email"
                name="email"
                label="Email Address"
                value={signupData.email}
                onChange={handleSignupChange}
                onBlur={() => handleSignupBlur('email')}
                placeholder="alex.j@university.edu"
                error={signupErrors.email}
                required
              />

              <div className="cv-grid-2">
                <TextInput
                  id="signup-password"
                  name="password"
                  type="password"
                  label="Password"
                  value={signupData.password}
                  onChange={handleSignupChange}
                  onBlur={() => handleSignupBlur('password')}
                  placeholder="••••••••"
                  error={signupErrors.password}
                  showPasswordToggle
                  required
                />

                <TextInput
                  id="signup-confirmPassword"
                  name="confirmPassword"
                  type="password"
                  label="Confirm Password"
                  value={signupData.confirmPassword}
                  onChange={handleSignupChange}
                  onBlur={() => handleSignupBlur('confirmPassword')}
                  placeholder="••••••••"
                  error={signupErrors.confirmPassword}
                  showPasswordToggle
                  required
                />
              </div>

              {signupData.password && (
                <div className="password-strength-meter" aria-live="polite">
                  <div className="password-strength-track">
                    <div
                      className={`password-strength-fill ${passwordStrength.tone}`}
                      style={{ width: `${(passwordStrength.score / 4) * 100}%` }}
                    />
                  </div>
                  <div className="password-strength-text">
                    Password strength: <strong>{passwordStrength.label}</strong> — {passwordStrength.feedback}
                  </div>
                </div>
              )}

              <SelectInput
                id="signup-country"
                name="country"
                label="Country of Residence"
                value={signupData.country}
                onChange={handleSignupChange}
                onBlur={() => handleSignupBlur('country')}
                options={COUNTRIES}
                error={signupErrors.country}
                required
              />

              <SelectInput
                id="signup-searchLocation"
                name="searchLocation"
                label="Preferred Job Search Location"
                value={signupData.searchLocation}
                onChange={handleSignupChange}
                options={[
                  { value: 'My country', label: `My Country (${signupData.country})` },
                  { value: 'Worldwide', label: 'Worldwide / Global' },
                  { value: 'Specific country', label: 'Specific Country' },
                ]}
              />

              {signupData.searchLocation === 'Specific country' && (
                <SelectInput
                  id="signup-specificCountry"
                  name="specificCountry"
                  label="Select Target Country"
                  value={signupData.specificCountry}
                  onChange={handleSignupChange}
                  options={COUNTRIES}
                  error={signupErrors.specificCountry}
                  required
                />
              )}

              <SelectInput
                id="signup-workMode"
                name="workMode"
                label="Preferred Work Mode"
                value={signupData.workMode}
                onChange={handleSignupChange}
                options={[
                  { value: 'Any', label: 'Any Work Mode' },
                  { value: 'Remote / Work from Home', label: 'Work from Home / Remote' },
                  { value: 'Office', label: 'Office / On-site' },
                  { value: 'Hybrid', label: 'Hybrid' },
                ]}
              />

              {role === 'student' && (
                <TextInput
                  id="signup-college"
                  name="college"
                  label="College / University"
                  value={signupData.college}
                  onChange={handleSignupChange}
                  placeholder="e.g. Stanford University or IIT Bombay"
                />
              )}

              <SubmitButton
                label="Create HustleNest Account 🚀"
                loadingLabel="Creating account..."
                isLoading={isSubmitting}
              />
            </form>
          )}

          <div
            style={{
              marginTop: '2rem',
              paddingTop: '1rem',
              textAlign: 'center',
              fontSize: '0.8rem',
              color: 'var(--text-light)',
            }}
          >
            ⚠️ <strong>Frontend Demo Account:</strong> Profile preferences are stored in this browser; passwords are not saved. Demo sign-in and role checks are not secure authentication.
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
