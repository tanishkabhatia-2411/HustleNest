import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from './Button';
import Modal from './Modal';
import { getUserId } from '../utils/storage';
import { useAuth } from '../hooks/useContextHooks';

export const ApplicationModal = ({ job, user, savedCV: propSavedCV, onClose, onSubmitApplication }) => {
  const navigate = useNavigate();
  const userId = getUserId(user);
  // Read savedCV from AuthContext — always up to date without prop drilling
  const { savedCV: contextSavedCV } = useAuth();
  const rawSavedCV = contextSavedCV ?? propSavedCV;
  const savedCV = rawSavedCV && (rawSavedCV.fullName || rawSavedCV.email) ? rawSavedCV : null;

  const [useSavedCV, setUseSavedCV] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const nameInputRef = useRef(null);

  const [formData, setFormData] = useState({
    studentName: user?.name || '',
    studentEmail: user?.email || '',
    college: user?.college || '',
    cgpa: user?.cgpa || '8.4',
    resumeUrl: '',
    coverLetter: '',
  });

  const [errors, setErrors] = useState({});

  if (!job) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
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
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.studentName.trim()) newErrors.studentName = 'Full Name is required';
    if (!formData.studentEmail.trim()) {
      newErrors.studentEmail = 'Email address is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.studentEmail)) {
      newErrors.studentEmail = 'Enter a valid email address';
    }
    if (!formData.college.trim()) newErrors.college = 'College/University is required';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (validate()) {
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
        userEmail: user?.email || formData.studentEmail,
        attachedCV: useSavedCV ? savedCV : null,
        ...formData,
        resumeUrl: formData.resumeUrl.trim(),
      });
      if (result && result.success === false) {
        setIsSubmitting(false);
      }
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
              Includes your saved HustleNest CV profile data (not a PDF file upload). You can also add an external resume URL below.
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

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label" htmlFor="apply-studentName">Full Name *</label>
          <input
            ref={nameInputRef}
            id="apply-studentName"
            type="text"
            name="studentName"
            className="form-input"
            value={formData.studentName}
            onChange={handleChange}
            placeholder="e.g. Alex Johnson"
          />
          {errors.studentName && <span className="form-error">{errors.studentName}</span>}
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="apply-studentEmail">Email Address *</label>
          <input
            id="apply-studentEmail"
            type="email"
            name="studentEmail"
            className="form-input"
            value={formData.studentEmail}
            onChange={handleChange}
            placeholder="alex.j@university.edu"
          />
          {errors.studentEmail && <span className="form-error">{errors.studentEmail}</span>}
        </div>

        <div className="cv-grid-2-1">
          <div className="form-group">
            <label className="form-label" htmlFor="apply-college">College / University *</label>
            <input
              id="apply-college"
              type="text"
              name="college"
              className="form-input"
              value={formData.college}
              onChange={handleChange}
              placeholder="e.g. Stanford University"
            />
            {errors.college && <span className="form-error">{errors.college}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="apply-cgpa">CGPA / %</label>
            <input
              id="apply-cgpa"
              type="text"
              name="cgpa"
              className="form-input"
              value={formData.cgpa}
              onChange={handleChange}
              placeholder="e.g. 8.4"
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="apply-resumeUrl">External Resume / Portfolio Link (Optional)</label>
          <input
            id="apply-resumeUrl"
            type="url"
            name="resumeUrl"
            className="form-input"
            value={formData.resumeUrl}
            onChange={handleChange}
            placeholder="https://drive.google.com/your-resume or LinkedIn link"
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="apply-coverLetter">Cover Letter / Note (Optional)</label>
          <textarea
            id="apply-coverLetter"
            name="coverLetter"
            rows="3"
            className="form-textarea"
            value={formData.coverLetter}
            onChange={handleChange}
            placeholder="Brief note detailing why you are interested in this position..."
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem', flexWrap: 'wrap' }}>
          <Button variant="outline" size="md" onClick={onClose} type="button">
            Cancel
          </Button>
          <Button variant="primary" size="md" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Submitting...' : 'Submit Application'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default ApplicationModal;
