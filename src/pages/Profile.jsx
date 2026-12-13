import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import Button from '../components/Button';
import {
  EmailInput,
  SelectInput,
  SubmitButton,
  TextInput,
} from '../components/forms/FormComponents';
import { COUNTRIES } from './Login';
import { useAuth, useJobs } from '../hooks/useContextHooks';
import { focusFirstInvalidField, validateProfileForm } from '../utils/validation';

export const Profile = ({ onUpdateUser, applicationsCount = 0 }) => {
  const { user, savedCV } = useAuth();
  const { savedJobIds } = useJobs();
  const savedJobsCount = savedJobIds.length;
  const formRef = useRef(null);

  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    country: user?.country || 'India',
    location: user?.location || '',
    searchLocation: user?.searchLocation || 'Worldwide',
    specificCountry: user?.specificCountry || 'United States',
    workMode: user?.workMode || 'Any',
    college: user?.college || '',
    skillsInput: Array.isArray(user?.skills) ? user.skills.join(', ') : '',
  });

  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('success');
  const messageTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (messageTimerRef.current) clearTimeout(messageTimerRef.current);
    };
  }, []);

  const showStatusMessage = (text, type = 'success') => {
    if (messageTimerRef.current) {
      clearTimeout(messageTimerRef.current);
    }
    setMessage(text);
    setMessageType(type);
    messageTimerRef.current = setTimeout(() => {
      setMessage('');
      messageTimerRef.current = null;
    }, 4000);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleBlur = (fieldName) => {
    const { errors: validationErrors } = validateProfileForm(formData);
    if (validationErrors[fieldName]) {
      setErrors((prev) => ({ ...prev, [fieldName]: validationErrors[fieldName] }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isSaving) return;

    const validation = validateProfileForm(formData);
    if (!validation.isValid) {
      setErrors(validation.errors);
      focusFirstInvalidField(formRef.current, validation.errors);
      return;
    }

    setIsSaving(true);
    const { skillsInput: _ignoredSkillsInput, ...profileFields } = formData;
    const result = onUpdateUser({
      ...user,
      ...profileFields,
      name: formData.name.trim(),
      email: formData.email.trim(),
      location: formData.location.trim(),
      college: formData.college.trim(),
      skills: validation.skills,
    });
    setIsSaving(false);

    if (result && result.success === false) {
      showStatusMessage(`❌ ${result.message || 'Could not save profile preferences.'}`, 'error');
      return;
    }
    setErrors({});
    showStatusMessage('✅ Profile preferences updated successfully!', 'success');
  };

  return (
    <div className="profile-page section">
      <div className="container" style={{ maxWidth: '840px' }}>
        <div style={{ marginBottom: '2.5rem' }}>
          <h1 className="section-title">My Profile &amp; Preferences</h1>
          <p className="section-subtitle">
            Manage your personal details, location settings, skills, and global job search preferences.
          </p>
        </div>

        {message && (
          <div
            role={messageType === 'error' ? 'alert' : 'status'}
            style={{
              backgroundColor:
                messageType === 'error' ? 'var(--status-error-bg)' : 'var(--status-success-bg)',
              color:
                messageType === 'error' ? 'var(--status-error-text)' : 'var(--status-success-text)',
              padding: '0.85rem 1.25rem',
              borderRadius: 'var(--radius-md)',
              marginBottom: '2rem',
              fontWeight: 600,
              border: `1px solid ${messageType === 'error' ? 'var(--status-error-text)' : 'var(--accent-color)'}`,
            }}
          >
            {message}
          </div>
        )}

        <div className="profile-layout-grid">
          {/* Left Summary Card */}
          <div
            className="profile-summary-card"
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-lg)',
              padding: '1.75rem',
              boxShadow: 'var(--shadow-sm)',
              textAlign: 'center',
              minWidth: 0,
            }}
          >
            <div
              className="user-avatar"
              style={{
                width: '72px',
                height: '72px',
                fontSize: '2rem',
                margin: '0 auto 1rem',
              }}
            >
              {(user?.name || user?.email || 'U').charAt(0).toUpperCase()}
            </div>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--text-main)', overflowWrap: 'anywhere' }}>
              {user?.name || 'Candidate User'}
            </h3>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: '1.25rem', overflowWrap: 'anywhere' }}>
              {user?.email}
            </p>

            <div
              style={{
                borderTop: '1px solid var(--border-color)',
                paddingTop: '1rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.75rem',
                fontSize: '0.88rem',
                textAlign: 'left',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                <span style={{ color: 'var(--text-muted)' }}>Role:</span>
                <strong style={{ textTransform: 'capitalize', color: 'var(--primary-color)' }}>
                  {user?.role || 'student'}
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                <span style={{ color: 'var(--text-muted)' }}>Country:</span>
                <strong>{user?.country || 'India'}</strong>
              </div>
              {user?.location && (
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <span style={{ color: 'var(--text-muted)' }}>City:</span>
                  <strong>{user.location}</strong>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                <span style={{ color: 'var(--text-muted)' }}>Saved Jobs:</span>
                <strong>{savedJobsCount}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                <span style={{ color: 'var(--text-muted)' }}>Applications:</span>
                <strong>{applicationsCount}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <span style={{ color: 'var(--text-muted)' }}>Saved CV:</span>
                <span
                  style={{
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    padding: '0.2rem 0.5rem',
                    borderRadius: 'var(--radius-full)',
                    backgroundColor: savedCV ? 'var(--status-success-bg)' : 'var(--bg-surface-secondary)',
                    color: savedCV ? 'var(--status-success-text)' : 'var(--text-muted)',
                  }}
                >
                  {savedCV ? '✓ Ready' : 'Not Generated'}
                </span>
              </div>
            </div>

            <div style={{ marginTop: '1.5rem' }}>
              <Link to="/generate-cv">
                <Button variant={savedCV ? 'outline' : 'primary'} size="sm" style={{ width: '100%' }}>
                  {savedCV ? '✏️ Edit Saved CV' : '📄 Generate CV Now'}
                </Button>
              </Link>
            </div>
          </div>

          {/* Right Preferences Form */}
          <div
            className="profile-form-card"
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-lg)',
              padding: '2rem',
              boxShadow: 'var(--shadow-sm)',
              minWidth: 0,
            }}
          >
            <h3
              style={{
                fontSize: '1.25rem',
                fontWeight: 700,
                color: 'var(--text-main)',
                marginBottom: '1.5rem',
                paddingBottom: '0.75rem',
                borderBottom: '1px solid var(--border-color)',
              }}
            >
              Account Preferences
            </h3>

            <form ref={formRef} noValidate onSubmit={handleSubmit}>
              <TextInput
                id="profile-name"
                name="name"
                label="Full Name"
                value={formData.name}
                onChange={handleChange}
                onBlur={() => handleBlur('name')}
                placeholder="e.g. Alex Johnson"
                error={errors.name}
                required
              />

              <EmailInput
                id="profile-email"
                name="email"
                label="Email Address"
                value={formData.email}
                onChange={handleChange}
                onBlur={() => handleBlur('email')}
                placeholder="alex.j@university.edu"
                error={errors.email}
                required
              />

              <div className="cv-grid-2">
                <SelectInput
                  id="profile-country"
                  name="country"
                  label="Country of Residence"
                  value={formData.country}
                  onChange={handleChange}
                  options={COUNTRIES}
                  error={errors.country}
                  required
                />

                <TextInput
                  id="profile-location"
                  name="location"
                  label="City / Location"
                  value={formData.location}
                  onChange={handleChange}
                  onBlur={() => handleBlur('location')}
                  placeholder="e.g. Bengaluru"
                  error={errors.location}
                />
              </div>

              <SelectInput
                id="profile-searchLocation"
                name="searchLocation"
                label="Preferred Job Search Location"
                value={formData.searchLocation}
                onChange={handleChange}
                options={[
                  { value: 'My country', label: `My Country (${formData.country})` },
                  { value: 'Worldwide', label: 'Worldwide / Global' },
                  { value: 'Specific country', label: 'Specific Country' },
                ]}
                error={errors.searchLocation}
                required
              />

              {formData.searchLocation === 'Specific country' && (
                <SelectInput
                  id="profile-specificCountry"
                  name="specificCountry"
                  label="Target Country"
                  value={formData.specificCountry}
                  onChange={handleChange}
                  options={COUNTRIES}
                  error={errors.specificCountry}
                  required
                />
              )}

              <SelectInput
                id="profile-workMode"
                name="workMode"
                label="Preferred Work Mode"
                value={formData.workMode}
                onChange={handleChange}
                options={[
                  { value: 'Any', label: 'Any Work Mode' },
                  { value: 'Remote / Work from Home', label: 'Work from Home / Remote' },
                  { value: 'Office', label: 'Office / On-site' },
                  { value: 'Hybrid', label: 'Hybrid' },
                ]}
              />

              <TextInput
                id="profile-college"
                name="college"
                label="College / University"
                value={formData.college}
                onChange={handleChange}
                onBlur={() => handleBlur('college')}
                placeholder="e.g. Stanford University"
                error={errors.college}
              />

              <TextInput
                id="profile-skills"
                name="skillsInput"
                label="Key Skills"
                hint="Comma-separated (e.g. React, JavaScript, Python, SQL)"
                value={formData.skillsInput}
                onChange={handleChange}
                onBlur={() => handleBlur('skillsInput')}
                placeholder="React, JavaScript, Node.js"
                error={errors.skillsInput}
              />

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
                <SubmitButton
                  label="Save Preferences 💾"
                  loadingLabel="Saving..."
                  isLoading={isSaving}
                  size="md"
                  fullWidth={false}
                  style={{ marginTop: 0 }}
                />
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
