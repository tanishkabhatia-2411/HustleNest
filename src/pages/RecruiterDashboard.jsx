import React, { useState, useEffect, useRef } from 'react';
import Button from '../components/Button';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import { COUNTRIES } from './Login';

export const RecruiterDashboard = ({
  jobs = [],
  applications = [],
  onAddNewJob,
  onUpdateAppStatus,
}) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedJobForApps, setSelectedJobForApps] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');
  const [submitError, setSubmitError] = useState('');
  const bannerTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    };
  }, []);

  const showBanner = (msg) => {
    if (bannerTimerRef.current) {
      clearTimeout(bannerTimerRef.current);
    }
    setSuccessMsg(msg);
    bannerTimerRef.current = setTimeout(() => {
      setSuccessMsg('');
      bannerTimerRef.current = null;
    }, 5000);
  };

  // Form State for new job
  const [jobForm, setJobForm] = useState({
    title: '',
    company: '',
    location: 'Bengaluru, India',
    country: 'India',
    workMode: 'Remote', // Remote, Office, Hybrid
    type: 'Full-time',
    salary: '',
    category: 'Engineering',
    skillsInput: '',
    eligibility: '',
    description: '',
    deadline: '',
  });

  const [formErrors, setFormErrors] = useState({});

  const totalJobs = jobs.length;
  const totalApplicants = applications.length;
  const shortlistedCount = applications.filter(
    (a) => a.status === 'Shortlisted' || a.status === 'Offer' || a.status === 'Interview'
  ).length;

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setJobForm((prev) => ({ ...prev, [name]: value }));
    if (formErrors[name]) setFormErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const validateForm = () => {
    const errs = {};
    if (!jobForm.title.trim()) errs.title = 'Title is required';
    if (!jobForm.company.trim()) errs.company = 'Company name is required';
    if (!jobForm.salary.trim()) errs.salary = 'Salary / Stipend is required';
    if (!jobForm.eligibility.trim()) errs.eligibility = 'Eligibility details required';
    if (!jobForm.description.trim()) errs.description = 'Job description required';
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleJobSubmit = (e) => {
    e.preventDefault();
    setSubmitError('');
    if (validateForm()) {
      const skillsArray = jobForm.skillsInput
        ? jobForm.skillsInput.split(',').map((s) => s.trim()).filter(Boolean)
        : ['JavaScript', 'Communication'];

      const result = onAddNewJob({
        title: jobForm.title,
        company: jobForm.company,
        location: jobForm.location,
        country: jobForm.country,
        workMode: jobForm.workMode,
        type: jobForm.type,
        salary: jobForm.salary,
        category: jobForm.category,
        skills: skillsArray,
        eligibility: jobForm.eligibility,
        description: jobForm.description,
        deadline: jobForm.deadline || '2026-10-31',
      });

      if (result && result.success === false) {
        setSubmitError(result.message || 'Could not publish job drive. Please try again.');
        return;
      }

      setShowAddModal(false);
      setJobForm({
        title: '',
        company: '',
        location: 'Bengaluru, India',
        country: 'India',
        workMode: 'Remote',
        type: 'Full-time',
        salary: '',
        category: 'Engineering',
        skillsInput: '',
        eligibility: '',
        description: '',
        deadline: '',
      });

      showBanner('🎉 Job drive successfully published to HustleNest! Candidates worldwide can now view and apply.');
    }
  };

  return (
    <div className="recruiter-page section">
      <div className="container">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 className="section-title">HustleNest Recruiter Dashboard</h1>
            <p className="section-subtitle" style={{ marginBottom: 0 }}>
              Publish global hiring drives, manage candidate pipelines, and review candidate CVs.
            </p>
          </div>
          <Button variant="primary" size="lg" onClick={() => setShowAddModal(true)}>
            + Post Global Drive
          </Button>
        </div>

        {successMsg && (
          <div style={{ backgroundColor: 'var(--status-success-bg)', color: 'var(--status-success-text)', padding: '1rem 1.25rem', borderRadius: 'var(--radius-md)', marginBottom: '2rem', fontWeight: 600, border: '1px solid var(--accent-color)' }}>
            {successMsg}
          </div>
        )}

        {/* Dashboard Summary Cards */}
        <div className="dashboard-stats">
          <div className="stat-card" style={{ textAlign: 'left' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Total Drives Posted</span>
            <div className="stat-value" style={{ fontSize: '2rem', marginTop: '0.2rem' }}>{totalJobs}</div>
          </div>
          <div className="stat-card" style={{ textAlign: 'left' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Total Applicants</span>
            <div className="stat-value" style={{ fontSize: '2rem', color: 'var(--primary-color)', marginTop: '0.2rem' }}>
              {totalApplicants}
            </div>
          </div>
          <div className="stat-card" style={{ textAlign: 'left' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Shortlisted / Interviewing</span>
            <div className="stat-value" style={{ fontSize: '2rem', color: 'var(--accent-color)', marginTop: '0.2rem' }}>
              {shortlistedCount}
            </div>
          </div>
        </div>

        {/* Posted Jobs Table */}
        <h2 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: '1rem', color: 'var(--text-main)' }}>
          Active Drive Listings
        </h2>

        <div className="table-wrapper" style={{ marginBottom: '3rem' }}>
          <table className="custom-table">
            <thead>
              <tr>
                <th>Job Title</th>
                <th>Company</th>
                <th>Work Mode</th>
                <th>Country</th>
                <th>Offer Package</th>
                <th>Applicants</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((job) => {
                const jobApps = applications.filter((a) => a.jobId === job.id);
                return (
                  <tr key={job.id}>
                    <td><strong>{job.title}</strong></td>
                    <td>{job.company}</td>
                    <td><span className="skill-chip">{job.workMode || 'Office'}</span></td>
                    <td>{job.country || 'Global'}</td>
                    <td>{job.salary}</td>
                    <td>
                      <strong style={{ color: 'var(--primary-color)' }}>{jobApps.length}</strong> candidates
                    </td>
                    <td>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedJobForApps(selectedJobForApps?.id === job.id ? null : job)}
                      >
                        {selectedJobForApps?.id === job.id ? 'Hide Candidates' : `View Candidates (${jobApps.length})`}
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Selected Job Applicants Drawer */}
        {selectedJobForApps && (
          <div className="recruiter-apps-drawer">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
              <div>
                <h3 style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--text-main)' }}>
                  Candidates for "{selectedJobForApps.title}" ({selectedJobForApps.company})
                </h3>
                <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                  Update applicant selection statuses to notify candidates.
                </p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setSelectedJobForApps(null)}>
                Close List ✕
              </Button>
            </div>

            {applications.filter((a) => a.jobId === selectedJobForApps.id).length > 0 ? (
              <div className="table-wrapper">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Candidate Name</th>
                      <th>Email</th>
                      <th>College</th>
                      <th>Resume / CV</th>
                      <th>Applied Date</th>
                      <th>Status</th>
                      <th>Update Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {applications
                      .filter((a) => a.jobId === selectedJobForApps.id)
                      .map((app) => {
                        const hasExternalUrl =
                          typeof app.resumeUrl === 'string' && /^https?:\/\//i.test(app.resumeUrl.trim());
                        return (
                          <tr key={app.id}>
                            <td><strong>{app.studentName}</strong></td>
                            <td>{app.studentEmail}</td>
                            <td>{app.college}</td>
                            <td>
                              {app.attachedCV && (
                                <span style={{ color: 'var(--accent-color)', fontWeight: 600 }}>
                                  📄 Saved CV Data
                                </span>
                              )}
                              {hasExternalUrl && (
                                <>
                                  {app.attachedCV && ' • '}
                                  <a
                                    href={app.resumeUrl.trim()}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    style={{ color: 'var(--primary-color)', textDecoration: 'underline' }}
                                  >
                                    Link 🔗
                                  </a>
                                </>
                              )}
                              {!app.attachedCV && !hasExternalUrl && (
                                <span style={{ color: 'var(--text-light)' }}>Not provided</span>
                              )}
                            </td>
                            <td>{app.appliedDate}</td>
                            <td><StatusBadge status={app.status} /></td>
                            <td>
                              <select
                                className="filter-select"
                                aria-label={`Update status for ${app.studentName}`}
                                style={{ padding: '0.35rem 0.5rem', fontSize: '0.85rem' }}
                                value={app.status}
                                onChange={(e) => onUpdateAppStatus(app.id, e.target.value)}
                              >
                                <option value="Applied">Applied</option>
                                <option value="Shortlisted">Shortlisted</option>
                                <option value="Interview">Interview</option>
                                <option value="Offer">Offer</option>
                                <option value="Rejected">Rejected</option>
                              </select>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                No candidate applications submitted for this role yet.
              </div>
            )}
          </div>
        )}

        {/* Modal for Adding New Job */}
        <Modal
          isOpen={showAddModal}
          onClose={() => {
            setShowAddModal(false);
            setSubmitError('');
          }}
          ariaLabelledBy="add-job-modal-title"
        >
          <div className="modal-header">
            <h2 id="add-job-modal-title">Publish New Global Job Drive</h2>
            <button
              type="button"
              className="close-btn"
              aria-label="Close publish job modal"
              onClick={() => {
                setShowAddModal(false);
                setSubmitError('');
              }}
            >
              ✕
            </button>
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

          <form onSubmit={handleJobSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="job-title">Job Title *</label>
              <input
                id="job-title"
                type="text"
                name="title"
                className="form-input"
                value={jobForm.title}
                onChange={handleInputChange}
                placeholder="e.g. Frontend Engineer"
              />
              {formErrors.title && <span className="form-error">{formErrors.title}</span>}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="job-company">Company Name *</label>
              <input
                id="job-company"
                type="text"
                name="company"
                className="form-input"
                value={jobForm.company}
                onChange={handleInputChange}
                placeholder="e.g. Stripe or Google"
              />
              {formErrors.company && <span className="form-error">{formErrors.company}</span>}
            </div>

            <div className="cv-grid-3">
              <div className="form-group">
                <label className="form-label" htmlFor="job-workMode">Work Mode</label>
                <select id="job-workMode" name="workMode" className="form-select" value={jobForm.workMode} onChange={handleInputChange}>
                  <option value="Remote">Remote / WFH</option>
                  <option value="Office">Office / On-site</option>
                  <option value="Hybrid">Hybrid</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="job-country">Country</label>
                <select id="job-country" name="country" className="form-select" value={jobForm.country} onChange={handleInputChange}>
                  {COUNTRIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="job-type">Offer Type</label>
                <select id="job-type" name="type" className="form-select" value={jobForm.type} onChange={handleInputChange}>
                  <option value="Full-time">Full-time</option>
                  <option value="Internship">Internship</option>
                  <option value="Part-time">Part-time</option>
                  <option value="Contract">Contract</option>
                </select>
              </div>
            </div>

            <div className="cv-grid-2">
              <div className="form-group">
                <label className="form-label" htmlFor="job-salary">Salary / Stipend *</label>
                <input
                  id="job-salary"
                  type="text"
                  name="salary"
                  className="form-input"
                  value={jobForm.salary}
                  onChange={handleInputChange}
                  placeholder="e.g. $90,000 / yr or ₹15 LPA"
                />
                {formErrors.salary && <span className="form-error">{formErrors.salary}</span>}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="job-location">Location / City</label>
                <input
                  id="job-location"
                  type="text"
                  name="location"
                  className="form-input"
                  value={jobForm.location}
                  onChange={handleInputChange}
                  placeholder="e.g. Bengaluru, India"
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="job-skills">Required Skills (Comma separated)</label>
              <input
                id="job-skills"
                type="text"
                name="skillsInput"
                className="form-input"
                value={jobForm.skillsInput}
                onChange={handleInputChange}
                placeholder="React, JavaScript, Node.js, SQL"
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="job-eligibility">Eligibility Criteria *</label>
              <input
                id="job-eligibility"
                type="text"
                name="eligibility"
                className="form-input"
                value={jobForm.eligibility}
                onChange={handleInputChange}
                placeholder="Bachelor's degree in CS/IT (Batch 2025/2026)"
              />
              {formErrors.eligibility && <span className="form-error">{formErrors.eligibility}</span>}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="job-description">Job Description *</label>
              <textarea
                id="job-description"
                name="description"
                rows="3"
                className="form-textarea"
                value={jobForm.description}
                onChange={handleInputChange}
                placeholder="Provide overview of key responsibilities..."
              />
              {formErrors.description && <span className="form-error">{formErrors.description}</span>}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem', flexWrap: 'wrap' }}>
              <Button
                variant="outline"
                size="md"
                onClick={() => {
                  setShowAddModal(false);
                  setSubmitError('');
                }}
                type="button"
              >
                Cancel
              </Button>
              <Button variant="primary" size="md" type="submit">
                Publish Drive
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </div>
  );
};

export default RecruiterDashboard;
