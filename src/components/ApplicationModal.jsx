import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from './Button';
import Modal from './Modal';
import {
  EmailInput,
  SubmitButton,
  TextArea,
  TextInput,
} from './forms/FormComponents';
import { getJobStatus, getUserId, isJobAcceptingApplications } from '../utils/storage';
import { useAuth } from '../hooks/useContextHooks';
import { focusFirstInvalidField, validateApplicationForm } from '../utils/validation';

export const ApplicationModal = ({ job, user, savedCV: propSavedCV, onClose, onSubmitApplication }) => {
  const navigate = useNavigate();
  const userId = getUserId(user);
  const { savedCV: contextSavedCV } = useAuth();
  const rawSavedCV = contextSavedCV ?? propSavedCV;
  const savedCV = rawSavedCV && (rawSavedCV.fullName || rawSavedCV.email) ? rawSavedCV : null;

  const [useSavedCV, setUseSavedCV] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const nameInputRef = useRef(null);
  const formRef = useRef(null);

  const [formData, setFormData] = useState({
    studentName: user?.name || '',
    studentEmail: user?.email || '',
    college: user?.college || '',
    cgpa: user?.cgpa || '',
    resumeUrl: '',
    coverLetter: '',
  });

  const [errors, setErrors] = useState({});

  if (!job) return null;

  const jobAccepting = isJobAcceptingApplications(job);
  const jobStatusLabel = getJobStatus(job);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (submitError) setSubmitError('');
  };

  const handleBlur = (fieldName) => {
    const { errors: validationErrors } = validateApplicationForm(formData);
    if (validationErrors[fieldName]) {
      setErrors((prev) => ({ ...prev, [fieldName]: validationErrors[fieldName] }));
    }
  };

  const handleUseCV = () => {
    if (!savedCV) return;
    setUseSavedCV(true);
    setFormData((prev) => ({
      ...prev,
      studentName: savedCV.fullName || prev.studentName,
      studentEmail: savedCV.email || prev.studentEmail,
      college: savedCV.education?.[0]?.college || prev.college,
    }));
    setErrors((prev) => ({
      ...prev,
      studentName: savedCV.fullName ? '' : prev.studentName,
      studentEmail: savedCV.email ? '' : prev.studentEmail,
      college: savedCV.education?.[0]?.college ? '' : prev.college,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!jobAccepting) {
      setSubmitError(`This position is currently ${jobStatusLabel.toLowerCase()} and is not accepting applications.`);
      return;
    }

    setSubmitError('');
    const validation = validateApplicationForm(formData);
    if (!validation.isValid) {
      setErrors(validation.errors);
      focusFirstInvalidField(formRef.current, validation.errors);
      return;
    }

    setIsSubmitting(true);
    const result = onSubmitApplication({
      jobId: job.id,
      jobTitle: job.title,
      company: job.company,
      location: job.location,
      salary: job.salary,
      type: job.type,
      workMode: job.workMode,
      userId,
      userEmail: user?.email || formData.studentEmail.trim(),
      attachedCV: useSavedCV ? savedCV : null,
      studentName: formData.studentName.trim(),
      studentEmail: formData.studentEmail.trim(),
      college: formData.college.trim(),
      cgpa: formData.cgpa.trim(),
      resumeUrl: formData.resumeUrl.trim(),
      coverLetter: formData.coverLetter.trim(),
    });
    if (result && result.success === false) {
      setIsSubmitting(false);
      setSubmitError(result.message || 'Could not submit application. Please try again.');
    }
  };

  return (
    <Modal isOpen={Boolean(job)} onClose={onClose} ariaLabelledBy="apply-modal-title">
      <div className="modal-header">
        <div>
          <h2 id="apply-modal-title">Apply to {job.company}</h2>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
            Position: <strong>{job.title}</strong> • {job.workMode || 'Office'}
          </p>
        </div>
        <button
          type="button"
          className="close-btn"
          aria-label="Close application modal"
          onClick={onClose}
        >
          ✕
        </button>
      </div>

      {/* CANDIDATE CV PROFILE DATA CHOICE BANNER */}
      <div
        style={{
          backgroundColor: 'var(--bg-surface-secondary)',
          border: '1px solid var(--border-color)',
          borderRadius: 'var(--radius-md)',
          padding: '1rem 1.25rem',
          marginBottom: '1.5rem',
        }}
      >
        {savedCV ? (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
              <span style={{ fontSize: '1.1rem' }}>📄</span>
              <strong style={{ fontSize: '0.92rem', color: 'var(--text-main)' }}>
                Saved CV Profile Available ({savedCV.fullName || user?.name})
              </strong>
            </div>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.65rem' }}>
              Includes your saved HustleNest CV profile data (not an uploaded PDF file). You can also add an external resume URL below.
            </p>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <Button
                variant={useSavedCV ? 'primary' : 'outline'}
                size="sm"
                type="button"
                onClick={handleUseCV}
              >
                {useSavedCV ? '✓ Saved CV Profile Included' : 'Include Saved CV Profile'}
              </Button>
              {useSavedCV && (
                <Button
                  variant="ghost"
                  size="sm"
                  type="button"
                  onClick={() => setUseSavedCV(false)}
                >
                  Apply Without Saved CV
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                type="button"
                onClick={() => {
                  onClose();
                  navigate('/generate-cv');
                }}
              >
                Edit CV ✏️
              </Button>
            </div>
          </div>
        ) : (
          <div>
            <div style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '0.5rem' }}>
              Would you like to create a CV profile before applying? (Optional)
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <Button
                variant="outline"
                size="sm"
                type="button"
                onClick={() => {
                  onClose();
                  navigate('/generate-cv');
                }}
              >
                ✨ Generate My CV
              </Button>
              <Button
                variant="ghost"
                size="sm"
                type="button"
                onClick={() => nameInputRef.current?.focus()}
              >
                Continue Without CV
              </Button>
            </div>
          </div>
        )}
      </div>

      {submitError && (
        <div
          role="alert"
          style={{
            backgroundColor: 'var(--status-error-bg)',
            color: 'var(--status-error-text)',
            padding: '0.75rem 1rem',
            borderRadius: 'var(--radius-md)',
            marginBottom: '1.25rem',
            fontSize: '0.88rem',
            fontWeight: 600,
          }}
        >
          {submitError}
        </div>
      )}

      <form ref={formRef} noValidate onSubmit={handleSubmit}>
        <TextInput
          inputRef={nameInputRef}
          id="apply-studentName"
          name="studentName"
          label="Full Name"
          value={formData.studentName}
          onChange={handleChange}
          onBlur={() => handleBlur('studentName')}
          placeholder="e.g. Alex Johnson"
          error={errors.studentName}
          required
        />

        <EmailInput
          id="apply-studentEmail"
          name="studentEmail"
          label="Email Address"
          value={formData.studentEmail}
          onChange={handleChange}
          onBlur={() => handleBlur('studentEmail')}
          placeholder="alex.j@university.edu"
          error={errors.studentEmail}
          required
        />

        <div className="cv-grid-2-1">
          <TextInput
            id="apply-college"
            name="college"
            label="College / University"
            value={formData.college}
            onChange={handleChange}
            onBlur={() => handleBlur('college')}
            placeholder="e.g. Stanford University"
            error={errors.college}
            required
          />

          <TextInput
            id="apply-cgpa"
            name="cgpa"
            label="CGPA / %"
            value={formData.cgpa}
            onChange={handleChange}
            onBlur={() => handleBlur('cgpa')}
            placeholder="e.g. 8.4"
            error={errors.cgpa}
          />
        </div>

        <TextInput
          id="apply-resumeUrl"
          name="resumeUrl"
          type="url"
          label="External Resume / Portfolio Link"
          value={formData.resumeUrl}
          onChange={handleChange}
          onBlur={() => handleBlur('resumeUrl')}
          placeholder="https://drive.google.com/your-resume or LinkedIn link"
          error={errors.resumeUrl}
        />

        <TextArea
          id="apply-coverLetter"
          name="coverLetter"
          label="Cover Letter / Note"
          rows={3}
          value={formData.coverLetter}
          onChange={handleChange}
          onBlur={() => handleBlur('coverLetter')}
          placeholder="Brief note detailing why you are interested in this position..."
          error={errors.coverLetter}
          maxLength={1000}
          showCount
        />

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <Button variant="outline" size="md" onClick={onClose} type="button" disabled={isSubmitting}>
            Cancel
          </Button>
          <SubmitButton
            label="Submit Application"
            loadingLabel="Submitting..."
            isLoading={isSubmitting}
            disabled={!jobAccepting}
            size="md"
            fullWidth={false}
            style={{ marginTop: 0 }}
          />
        </div>
      </form>
    </Modal>
  );
};

export default ApplicationModal;
