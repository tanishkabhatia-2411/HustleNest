import React, { useState, useEffect, useRef, useMemo } from 'react';
import Button from '../components/Button';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import CVPreview from '../components/CVPreview';
import Tabs from '../components/Tabs';
import {
  SelectInput,
  SubmitButton,
  TextArea,
  TextInput,
} from '../components/forms/FormComponents';
import { COUNTRIES } from './Login';
import { BASE_CATEGORIES } from '../utils/jobDiscovery';
import {
  APPLICATION_STATUSES,
  JOB_STATUSES,
  filterJobsForRecruiter,
  getJobStatus,
  isValidStatusTransition,
} from '../utils/storage';
import { focusFirstInvalidField, validateJobForm } from '../utils/validation';

const INITIAL_JOB_FORM = {
  title: '',
  company: '',
  location: 'Bengaluru, India',
  country: 'India',
  workMode: 'Remote',
  type: 'Full-time',
  category: 'Engineering',
  status: 'Active',
  salary: '',
  skillsInput: '',
  eligibility: '',
  description: '',
  deadline: '',
};

const jobToFormState = (job) => ({
  title: job.title || '',
  company: job.company || '',
  location: job.location || '',
  country: job.country || 'India',
  workMode: job.workMode || 'Remote',
  type: job.type || 'Full-time',
  category: job.category || 'Engineering',
  status: getJobStatus(job),
  salary: job.salary || '',
  skillsInput: Array.isArray(job.skills) ? job.skills.join(', ') : '',
  eligibility: job.eligibility || '',
  description: job.description || '',
  deadline: job.deadline || '',
});

export const RecruiterDashboard = ({
  jobs = [],
  applications = [],
  recruiterId,
  onAddNewJob,
  onEditJob,
  onChangeJobStatus,
  onDeleteOrArchiveJob,
  onUpdateAppStatus,
}) => {
  const ownedJobs = useMemo(
    () => (recruiterId ? filterJobsForRecruiter(jobs, recruiterId) : jobs),
    [jobs, recruiterId]
  );

  const ownedApplications = useMemo(() => {
    const ownedJobIds = new Set(ownedJobs.map((job) => job.id));
    return applications.filter((app) => ownedJobIds.has(app?.jobId));
  }, [applications, ownedJobs]);

  const [jobStatusFilter, setJobStatusFilter] = useState('All');
  const [selectedJobIdForApps, setSelectedJobIdForApps] = useState(null);
  const [viewingCVApp, setViewingCVApp] = useState(null);

  // Create / Edit Job Modal State
  const [jobModalOpen, setJobModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState(null);
  const [jobForm, setJobForm] = useState(INITIAL_JOB_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSavingJob, setIsSavingJob] = useState(false);
  const jobFormRef = useRef(null);

  // Delete / Archive Confirmation Modal State
  const [confirmAction, setConfirmAction] = useState(null); // { job, mode: 'delete' | 'archive', linkedAppsCount }
  const [isConfirmingAction, setIsConfirmingAction] = useState(false);

  // Banner Feedback State
  const [banner, setBanner] = useState({ message: '', type: 'success' });
  const bannerTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    };
  }, []);

  const showBanner = (message, type = 'success') => {
    if (bannerTimerRef.current) {
      clearTimeout(bannerTimerRef.current);
    }
    setBanner({ message, type });
    bannerTimerRef.current = setTimeout(() => {
      setBanner({ message: '', type: 'success' });
      bannerTimerRef.current = null;
    }, 5000);
  };

  // Summary metrics derived from actual stored recruiter data
  const totalJobs = ownedJobs.length;
  const activeJobsCount = ownedJobs.filter((job) => getJobStatus(job) === 'Active').length;
  const totalApplicants = ownedApplications.length;
  const shortlistedCount = ownedApplications.filter(
    (app) => app.status === 'Shortlisted' || app.status === 'Interview' || app.status === 'Offer'
  ).length;

  const jobCountsByStatus = useMemo(() => {
    return ownedJobs.reduce((acc, job) => {
      const status = getJobStatus(job);
      acc[status] = (acc[status] || 0) + 1;
      return acc;
    }, {});
  }, [ownedJobs]);

  const visibleJobs = useMemo(() => {
    if (jobStatusFilter === 'All') return ownedJobs;
    return ownedJobs.filter((job) => getJobStatus(job) === jobStatusFilter);
  }, [ownedJobs, jobStatusFilter]);

  const selectedJobForApps = useMemo(
    () => ownedJobs.find((job) => job.id === selectedJobIdForApps) || null,
    [ownedJobs, selectedJobIdForApps]
  );

  const selectedJobApplications = useMemo(
    () =>
      selectedJobForApps
        ? ownedApplications.filter((app) => app.jobId === selectedJobForApps.id)
        : [],
    [ownedApplications, selectedJobForApps]
  );

  const openCreateModal = () => {
    setEditingJob(null);
    setJobForm(INITIAL_JOB_FORM);
    setFormErrors({});
    setSubmitError('');
    setJobModalOpen(true);
  };

  const openEditModal = (job) => {
    setEditingJob(job);
    setJobForm(jobToFormState(job));
    setFormErrors({});
    setSubmitError('');
    setJobModalOpen(true);
  };

  const closeJobModal = () => {
    if (isSavingJob) return;
    setJobModalOpen(false);
    setEditingJob(null);
    setFormErrors({});
    setSubmitError('');
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setJobForm((prev) => ({ ...prev, [name]: value }));
    if (formErrors[name]) {
      setFormErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (submitError) setSubmitError('');
  };

  const handleJobSubmit = (e) => {
    e.preventDefault();
    if (isSavingJob) return;

    setSubmitError('');
    const validation = validateJobForm(jobForm);
    if (!validation.isValid) {
      setFormErrors(validation.errors);
      focusFirstInvalidField(jobFormRef.current, validation.errors);
      return;
    }

    setIsSavingJob(true);
    const payload = {
      title: jobForm.title.trim(),
      company: jobForm.company.trim(),
      location: jobForm.location.trim(),
      country: jobForm.country,
      workMode: jobForm.workMode,
      type: jobForm.type,
      category: jobForm.category,
      status: jobForm.status,
      salary: jobForm.salary.trim(),
      skills: validation.skills,
      eligibility: jobForm.eligibility.trim(),
      description: jobForm.description.trim(),
      deadline: jobForm.deadline.trim() || '2026-10-31',
    };

    const result = editingJob
      ? onEditJob?.(editingJob.id, payload)
      : onAddNewJob?.(payload);

    setIsSavingJob(false);

    if (result && result.success === false) {
      setSubmitError(result.message || 'Could not save job listing. Please try again.');
      showBanner(result.message || 'Could not save job listing.', 'error');
      return;
    }

    setJobModalOpen(false);
    setEditingJob(null);
    setJobForm(INITIAL_JOB_FORM);
    setFormErrors({});

    showBanner(
      editingJob
        ? `✅ "${payload.title}" updated successfully!`
        : '🎉 Job drive successfully published to HustleNest!'
    );
  };

  const handleQuickStatusChange = (job, nextStatus) => {
    if (!onChangeJobStatus) return;
    const result = onChangeJobStatus(job.id, nextStatus);
    if (result && result.success === false) {
      showBanner(result.message || 'Could not update job status.', 'error');
      return;
    }
    showBanner(`Job "${job.title}" marked as ${nextStatus}.`);
  };

  const openConfirmModal = (job, mode) => {
    const linkedAppsCount = ownedApplications.filter((app) => app.jobId === job.id).length;
    setConfirmAction({ job, mode, linkedAppsCount });
  };

  const handleConfirmDeleteOrArchive = () => {
    if (!confirmAction || isConfirmingAction || !onDeleteOrArchiveJob) return;

    setIsConfirmingAction(true);
    const { job, mode } = confirmAction;
    const result = onDeleteOrArchiveJob(job.id, { forceArchive: mode === 'archive' });
    setIsConfirmingAction(false);
    setConfirmAction(null);

    if (result && result.success === false) {
      showBanner(result.message || 'Could not complete the requested action.', 'error');
      return;
    }

    if (result?.action === 'deleted' && selectedJobIdForApps === job.id) {
      setSelectedJobIdForApps(null);
    }

    showBanner(result?.message || `Updated "${job.title}".`);
  };

  const handleApplicantStatusChange = (app, nextStatus) => {
    if (!onUpdateAppStatus) return;
    const result = onUpdateAppStatus(app.id, nextStatus);
    if (result && result.success === false) {
      showBanner(result.message || 'Could not update applicant status.', 'error');
      return;
    }
    showBanner(`Updated ${app.studentName}'s status to "${nextStatus}".`);
  };

  return (
    <div className="recruiter-page section">
      <div className="container">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1.5rem',
            flexWrap: 'wrap',
            gap: '1rem',
          }}
        >
          <div>
            <h1 className="section-title">HustleNest Recruiter Dashboard</h1>
            <p className="section-subtitle" style={{ marginBottom: '0.35rem' }}>
              Create, edit, archive, and manage your hiring drives and review candidate pipelines.
            </p>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-light)', margin: 0 }}>
              Demo safeguard: Job ownership and status checks are enforced in browser localStorage and do not replace backend authorization.
            </p>
          </div>
          <Button variant="primary" size="lg" onClick={openCreateModal}>
            + Post Global Drive
          </Button>
        </div>

        {banner.message && (
          <div
            role={banner.type === 'error' ? 'alert' : 'status'}
            style={{
              backgroundColor:
                banner.type === 'error' ? 'var(--status-error-bg)' : 'var(--status-success-bg)',
              color:
                banner.type === 'error' ? 'var(--status-error-text)' : 'var(--status-success-text)',
              padding: '0.95rem 1.25rem',
              borderRadius: 'var(--radius-md)',
              marginBottom: '1.75rem',
              fontWeight: 600,
              border: `1px solid ${
                banner.type === 'error' ? 'var(--status-error-text)' : 'var(--accent-color)'
              }`,
            }}
          >
            {banner.message}
          </div>
        )}

        {/* Dashboard Summary Cards */}
        <div className="dashboard-stats">
          <div className="stat-card" style={{ textAlign: 'left' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Total Jobs Posted</span>
            <div className="stat-value" style={{ fontSize: '2rem', marginTop: '0.2rem' }}>
              {totalJobs}
            </div>
          </div>
          <div className="stat-card" style={{ textAlign: 'left' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Active Drives</span>
            <div className="stat-value" style={{ fontSize: '2rem', color: 'var(--accent-color)', marginTop: '0.2rem' }}>
              {activeJobsCount}
            </div>
          </div>
          <div className="stat-card" style={{ textAlign: 'left' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Applications Received</span>
            <div className="stat-value" style={{ fontSize: '2rem', color: 'var(--primary-color)', marginTop: '0.2rem' }}>
              {totalApplicants}
            </div>
          </div>
          <div className="stat-card" style={{ textAlign: 'left' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Shortlisted / Offers</span>
            <div className="stat-value" style={{ fontSize: '2rem', color: 'var(--accent-color)', marginTop: '0.2rem' }}>
              {shortlistedCount}
            </div>
          </div>
        </div>

        {/* Job Status Filter Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem',
            marginBottom: '1rem',
          }}
        >
          <h2 style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
            My Job Listings ({ownedJobs.length})
          </h2>

          {ownedJobs.length > 0 && (
            <Tabs
              ariaLabel="Filter recruiter jobs by publication status"
              variant="pills"
              idPrefix="recruiter-job-tab"
              activeTab={jobStatusFilter}
              onChange={setJobStatusFilter}
              tabs={['All', ...JOB_STATUSES].map((status) => ({
                id: status,
                label: `${status} (${status === 'All' ? ownedJobs.length : jobCountsByStatus[status] || 0})`,
                panelId: 'recruiter-jobs-panel',
              }))}
            />
          )}
        </div>

        {/* Posted Jobs Table or Empty State */}
        <div
          id="recruiter-jobs-panel"
          role={ownedJobs.length > 0 ? 'tabpanel' : undefined}
          aria-labelledby={ownedJobs.length > 0 ? `recruiter-job-tab-${jobStatusFilter}` : undefined}
        >
        {ownedJobs.length === 0 ? (
          <div className="empty-state" style={{ marginBottom: '3rem' }}>
            <div className="empty-icon">💼</div>
            <h3 className="empty-title">No job drives posted yet</h3>
            <p className="empty-desc">
              Publish your first hiring drive to start receiving applications from candidates across global and remote markets.
            </p>
            <Button variant="primary" size="md" onClick={openCreateModal}>
              + Post Your First Job Drive
            </Button>
          </div>
        ) : visibleJobs.length === 0 ? (
          <div className="empty-state" style={{ marginBottom: '3rem' }}>
            <div className="empty-icon">📋</div>
            <h3 className="empty-title">No {jobStatusFilter.toLowerCase()} jobs</h3>
            <p className="empty-desc">
              You do not have any job listings with status "{jobStatusFilter}".
            </p>
            <Button variant="outline" size="md" onClick={() => setJobStatusFilter('All')}>
              Show All Jobs
            </Button>
          </div>
        ) : (
          <div className="table-wrapper" style={{ marginBottom: '3rem' }}>
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Job Title</th>
                  <th>Company</th>
                  <th>Location &amp; Country</th>
                  <th>Mode &amp; Type</th>
                  <th>Applicants</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleJobs.map((job) => {
                  const jobApps = ownedApplications.filter((a) => a.jobId === job.id);
                  const jobStatus = getJobStatus(job);
                  const isViewingApps = selectedJobForApps?.id === job.id;

                  return (
                    <tr key={job.id}>
                      <td>
                        <strong>{job.title}</strong>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                          {job.category || 'Engineering'}
                          {job.postedDate ? ` • Posted ${job.postedDate}` : ''}
                        </div>
                      </td>
                      <td>{job.company}</td>
                      <td>
                        <div>{job.location || 'Global'}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {job.country || 'Worldwide'}
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', alignItems: 'flex-start' }}>
                          <span className="skill-chip">{job.workMode || 'Office'}</span>
                          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                            {job.type || 'Full-time'} • {job.salary}
                          </span>
                        </div>
                      </td>
                      <td>
                        <strong style={{ color: 'var(--primary-color)' }}>{jobApps.length}</strong>{' '}
                        {jobApps.length === 1 ? 'applicant' : 'applicants'}
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', alignItems: 'flex-start' }}>
                          <StatusBadge status={jobStatus} />
                          <select
                            className="filter-select"
                            aria-label={`Change publication status for ${job.title}`}
                            style={{ padding: '0.3rem 0.5rem', fontSize: '0.8rem', minWidth: '115px' }}
                            value={jobStatus}
                            onChange={(e) => handleQuickStatusChange(job, e.target.value)}
                          >
                            {JOB_STATUSES.map((statusOption) => (
                              <option key={statusOption} value={statusOption}>
                                {statusOption}
                              </option>
                            ))}
                          </select>
                        </div>
                      </td>
                      <td>
                        <div className="recruiter-row-actions">
                          <Button
                            variant={isViewingApps ? 'primary' : 'outline'}
                            size="sm"
                            onClick={() =>
                              setSelectedJobIdForApps(isViewingApps ? null : job.id)
                            }
                          >
                            {isViewingApps ? 'Hide Candidates' : `Candidates (${jobApps.length})`}
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => openEditModal(job)}
                          >
                            ✏️ Edit
                          </Button>
                          {jobStatus !== 'Archived' && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openConfirmModal(job, 'archive')}
                            >
                              Archive
                            </Button>
                          )}
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() => openConfirmModal(job, 'delete')}
                          >
                            Delete
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        </div>

        {/* Selected Job Applicants Drawer */}
        {selectedJobForApps && (
          <div className="recruiter-apps-drawer">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '1.5rem',
                flexWrap: 'wrap',
                gap: '1rem',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
                  <h3 style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
                    Candidates for "{selectedJobForApps.title}" ({selectedJobForApps.company})
                  </h3>
                  <StatusBadge status={getJobStatus(selectedJobForApps)} />
                </div>
                <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                  Review applicant profiles and update selection pipeline statuses.
                </p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setSelectedJobIdForApps(null)}>
                Close List ✕
              </Button>
            </div>

            {selectedJobApplications.length > 0 ? (
              <div className="table-wrapper">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Candidate</th>
                      <th>College &amp; CGPA</th>
                      <th>Applied Job</th>
                      <th>CV / Resume</th>
                      <th>Applied Date</th>
                      <th>Status</th>
                      <th>Update Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedJobApplications.map((app) => {
                      const hasExternalUrl =
                        typeof app.resumeUrl === 'string' &&
                        /^https?:\/\//i.test(app.resumeUrl.trim());
                      const email = app.studentEmail || app.userEmail || 'Not provided';

                      return (
                        <tr key={app.id}>
                          <td>
                            <strong>{app.studentName}</strong>
                            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', overflowWrap: 'anywhere' }}>
                              {email}
                            </div>
                          </td>
                          <td>
                            <div>{app.college || 'Not provided'}</div>
                            {app.cgpa && (
                              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                                CGPA: {app.cgpa}
                              </div>
                            )}
                          </td>
                          <td>{app.jobTitle || selectedJobForApps.title}</td>
                          <td>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', alignItems: 'flex-start' }}>
                              {app.attachedCV && (
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                                  <span style={{ color: 'var(--accent-color)', fontWeight: 600, fontSize: '0.82rem' }}>
                                    📄 Saved CV Data
                                  </span>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setViewingCVApp(app)}
                                  >
                                    View Profile
                                  </Button>
                                </div>
                              )}
                              {hasExternalUrl && (
                                <a
                                  href={app.resumeUrl.trim()}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  style={{ color: 'var(--primary-color)', textDecoration: 'underline', fontSize: '0.85rem' }}
                                >
                                  Resume Link 🔗
                                </a>
                              )}
                              {!app.attachedCV && !hasExternalUrl && (
                                <span style={{ color: 'var(--text-light)' }}>Not provided</span>
                              )}
                            </div>
                          </td>
                          <td>{app.appliedDate}</td>
                          <td>
                            <StatusBadge status={app.status} />
                          </td>
                          <td>
                            <select
                              className="filter-select"
                              aria-label={`Update status for ${app.studentName}`}
                              style={{ padding: '0.35rem 0.5rem', fontSize: '0.85rem', minWidth: '140px' }}
                              value={app.status}
                              onChange={(e) => handleApplicantStatusChange(app, e.target.value)}
                            >
                              {APPLICATION_STATUSES.map((statusOption) => {
                                const allowed = isValidStatusTransition(app.status, statusOption);
                                return (
                                  <option
                                    key={statusOption}
                                    value={statusOption}
                                    disabled={!allowed}
                                  >
                                    {statusOption}
                                  </option>
                                );
                              })}
                            </select>
                            {(app.status === 'Offer' || app.status === 'Rejected') && (
                              <div style={{ fontSize: '0.72rem', color: 'var(--text-light)', marginTop: '0.2rem' }}>
                                Final decision recorded
                              </div>
                            )}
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

        {/* Reusable Modal for Creating & Editing a Job */}
        <Modal
          isOpen={jobModalOpen}
          onClose={closeJobModal}
          ariaLabelledBy="job-form-modal-title"
        >
          <div className="modal-header">
            <h2 id="job-form-modal-title">
              {editingJob ? `Edit Job Drive — ${editingJob.title}` : 'Publish New Global Job Drive'}
            </h2>
            <button
              type="button"
              className="close-btn"
              aria-label="Close job form modal"
              onClick={closeJobModal}
              disabled={isSavingJob}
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

          <form ref={jobFormRef} noValidate onSubmit={handleJobSubmit}>
            <TextInput
              id="job-title"
              name="title"
              label="Job Title"
              value={jobForm.title}
              onChange={handleInputChange}
              placeholder="e.g. Frontend Engineer"
              error={formErrors.title}
              required
            />

            <TextInput
              id="job-company"
              name="company"
              label="Company Name"
              value={jobForm.company}
              onChange={handleInputChange}
              placeholder="e.g. Stripe or Google"
              error={formErrors.company}
              required
            />

            <div className="cv-grid-3">
              <SelectInput
                id="job-workMode"
                name="workMode"
                label="Work Mode"
                value={jobForm.workMode}
                onChange={handleInputChange}
                options={[
                  { value: 'Remote', label: 'Remote / WFH' },
                  { value: 'Office', label: 'Office / On-site' },
                  { value: 'Hybrid', label: 'Hybrid' },
                ]}
                error={formErrors.workMode}
                required
              />

              <SelectInput
                id="job-country"
                name="country"
                label="Country"
                value={jobForm.country}
                onChange={handleInputChange}
                options={COUNTRIES}
                error={formErrors.country}
                required
              />

              <SelectInput
                id="job-type"
                name="type"
                label="Job Type"
                value={jobForm.type}
                onChange={handleInputChange}
                options={['Full-time', 'Internship', 'Part-time', 'Contract']}
                error={formErrors.type}
                required
              />
            </div>

            <div className="cv-grid-2">
              <SelectInput
                id="job-category"
                name="category"
                label="Category"
                value={jobForm.category}
                onChange={handleInputChange}
                options={BASE_CATEGORIES}
                error={formErrors.category}
                required
              />

              <SelectInput
                id="job-status"
                name="status"
                label="Publication Status"
                value={jobForm.status}
                onChange={handleInputChange}
                options={JOB_STATUSES}
                error={formErrors.status}
                required
              />
            </div>

            <div className="cv-grid-2">
              <TextInput
                id="job-salary"
                name="salary"
                label="Salary / Stipend"
                value={jobForm.salary}
                onChange={handleInputChange}
                placeholder="e.g. $90,000 / yr or ₹15 LPA"
                error={formErrors.salary}
                required
              />

              <TextInput
                id="job-location"
                name="location"
                label="Location / City"
                value={jobForm.location}
                onChange={handleInputChange}
                placeholder="e.g. Bengaluru, India"
                error={formErrors.location}
                required
              />
            </div>

            <div className="cv-grid-2">
              <TextInput
                id="job-skills"
                name="skillsInput"
                label="Required Skills (Comma separated)"
                value={jobForm.skillsInput}
                onChange={handleInputChange}
                placeholder="React, JavaScript, Node.js, SQL"
                error={formErrors.skillsInput}
                required
              />

              <TextInput
                id="job-deadline"
                name="deadline"
                label="Application Deadline (YYYY-MM-DD)"
                type="date"
                value={jobForm.deadline}
                onChange={handleInputChange}
                error={formErrors.deadline}
              />
            </div>

            <TextInput
              id="job-eligibility"
              name="eligibility"
              label="Experience & Eligibility Criteria"
              value={jobForm.eligibility}
              onChange={handleInputChange}
              placeholder="Bachelor's degree in CS/IT (Batch 2025/2026)"
              error={formErrors.eligibility}
              required
            />

            <TextArea
              id="job-description"
              name="description"
              label="Job Description"
              rows={4}
              value={jobForm.description}
              onChange={handleInputChange}
              placeholder="Provide overview of key responsibilities, stack, and expectations..."
              error={formErrors.description}
              maxLength={1500}
              showCount
              required
            />

            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: '0.75rem',
                marginTop: '1.5rem',
                flexWrap: 'wrap',
                alignItems: 'center',
              }}
            >
              <Button
                variant="outline"
                size="md"
                onClick={closeJobModal}
                type="button"
                disabled={isSavingJob}
              >
                Cancel
              </Button>
              <SubmitButton
                label={editingJob ? 'Save Changes' : 'Publish Drive'}
                loadingLabel={editingJob ? 'Saving...' : 'Publishing...'}
                isLoading={isSavingJob}
                size="md"
                fullWidth={false}
                style={{ marginTop: 0 }}
              />
            </div>
          </form>
        </Modal>

        {/* Confirm Delete / Archive Modal */}
        <Modal
          isOpen={Boolean(confirmAction)}
          onClose={() => !isConfirmingAction && setConfirmAction(null)}
          role="alertdialog"
          ariaLabelledBy="confirm-job-action-title"
          ariaDescribedBy="confirm-job-action-desc"
          contentStyle={{ maxWidth: '460px', textAlign: 'center' }}
        >
          {confirmAction && (
            <>
              <div style={{ fontSize: '2.4rem', marginBottom: '0.75rem' }}>
                {confirmAction.mode === 'archive' || confirmAction.linkedAppsCount > 0 ? '📦' : '🗑️'}
              </div>
              <h3
                id="confirm-job-action-title"
                style={{
                  fontSize: '1.25rem',
                  fontWeight: 700,
                  marginBottom: '0.6rem',
                  color: 'var(--text-main)',
                }}
              >
                {confirmAction.mode === 'archive'
                  ? `Archive "${confirmAction.job.title}"?`
                  : confirmAction.linkedAppsCount > 0
                    ? `Archive "${confirmAction.job.title}" Instead of Deleting?`
                    : `Delete "${confirmAction.job.title}"?`}
              </h3>
              <p
                id="confirm-job-action-desc"
                style={{
                  fontSize: '0.9rem',
                  color: 'var(--text-muted)',
                  marginBottom: '1.5rem',
                  lineHeight: 1.55,
                }}
              >
                {confirmAction.mode === 'archive'
                  ? `Archiving "${confirmAction.job.title}" hides it from student job listings and stops new applications while keeping all existing application records intact.`
                  : confirmAction.linkedAppsCount > 0
                    ? `"${confirmAction.job.title}" has ${confirmAction.linkedAppsCount} submitted application(s). To preserve candidate application history, confirming will archive this listing instead of deleting it.`
                    : `This will permanently remove "${confirmAction.job.title}". No applications are linked to this job. This action cannot be undone.`}
              </p>
              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                <Button
                  variant="outline"
                  size="md"
                  onClick={() => setConfirmAction(null)}
                  disabled={isConfirmingAction}
                >
                  Cancel
                </Button>
                <Button
                  variant={
                    confirmAction.mode === 'delete' && confirmAction.linkedAppsCount === 0
                      ? 'danger'
                      : 'primary'
                  }
                  size="md"
                  onClick={handleConfirmDeleteOrArchive}
                  disabled={isConfirmingAction}
                >
                  {isConfirmingAction
                    ? 'Processing...'
                    : confirmAction.mode === 'archive' || confirmAction.linkedAppsCount > 0
                      ? 'Confirm Archive'
                      : 'Confirm Delete'}
                </Button>
              </div>
            </>
          )}
        </Modal>

        {/* Candidate Saved CV Profile Preview Modal */}
        <Modal
          isOpen={Boolean(viewingCVApp)}
          onClose={() => setViewingCVApp(null)}
          ariaLabelledBy="candidate-cv-modal-title"
          contentStyle={{ maxWidth: '820px' }}
        >
          {viewingCVApp && (
            <>
              <div className="modal-header">
                <div>
                  <h2 id="candidate-cv-modal-title">
                    Saved CV Profile — {viewingCVApp.studentName}
                  </h2>
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                    Submitted profile data stored in HustleNest (no PDF file uploaded).
                  </p>
                </div>
                <button
                  type="button"
                  className="close-btn"
                  aria-label="Close candidate CV profile"
                  onClick={() => setViewingCVApp(null)}
                >
                  ✕
                </button>
              </div>
              <CVPreview cvData={viewingCVApp.attachedCV} />
            </>
          )}
        </Modal>
      </div>
    </div>
  );
};

export default RecruiterDashboard;
