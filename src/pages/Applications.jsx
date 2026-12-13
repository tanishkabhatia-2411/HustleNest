import React, { useState } from 'react';
import StatusBadge from '../components/StatusBadge';
import Button from '../components/Button';
import Tabs from '../components/Tabs';
import { useApplications, useAuth, useJobs } from '../hooks/useContextHooks';
import { filterApplicationsForUser, getJobStatus } from '../utils/storage';

/**
 * Applications page — consumes ApplicationsContext directly.
 * No longer needs applications passed as a prop from App.jsx.
 * Adds: withdraw application with confirmation, better stats.
 */
export const Applications = () => {
  const { applications: allApplications, withdrawApplication } = useApplications();
  const { userId } = useAuth();
  const { jobs, refreshJobs } = useJobs();
  const applications = filterApplicationsForUser(allApplications, userId);
  const [statusFilter, setStatusFilter] = useState('All');
  const [withdrawConfirmId, setWithdrawConfirmId] = useState(null);
  const [withdrawError, setWithdrawError] = useState('');

  const filteredApps = applications.filter((app) => {
    if (statusFilter === 'All') return true;
    return app.status.toLowerCase() === statusFilter.toLowerCase();
  });

  // Counts per status
  const counts = applications.reduce((acc, app) => {
    acc[app.status] = (acc[app.status] || 0) + 1;
    return acc;
  }, {});

  const handleWithdraw = (appId) => {
    const result = withdrawApplication(appId, userId);
    if (result.success) {
      refreshJobs();
      setWithdrawError('');
    } else {
      setWithdrawError(result.message || 'Could not withdraw the application. Please try again.');
    }
    setWithdrawConfirmId(null);
  };

  return (
    <div className="applications-page section">
      <div className="container">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            marginBottom: '2rem',
            flexWrap: 'wrap',
            gap: '1rem',
          }}
        >
          <div>
            <h1 className="section-title">My Job Applications</h1>
            <p className="section-subtitle" style={{ marginBottom: 0 }}>
              Track all your global job submissions and live status updates in real-time.
            </p>
          </div>
          <Button to="/generate-cv" variant="outline" size="md">
            📄 Generate / Edit My CV
          </Button>
        </div>

        {withdrawError && (
          <p role="alert" className="form-error" style={{ marginBottom: '1rem' }}>
            {withdrawError}
          </p>
        )}

        {/* Application Stats Summary */}
        {applications.length > 0 && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
              gap: '0.75rem',
              marginBottom: '2rem',
            }}
          >
            {[
              { status: 'Applied', color: 'var(--primary-color)', icon: '📋' },
              { status: 'Under Review', color: '#2563EB', icon: '🔎' },
              { status: 'Shortlisted', color: '#7C3AED', icon: '⭐' },
              { status: 'Interview', color: '#D97706', icon: '📅' },
              { status: 'Offer', color: '#059669', icon: '🏆' },
              { status: 'Rejected', color: '#DC2626', icon: '❌' },
            ].map(({ status, color, icon }) => (
              <div
                key={status}
                className="stat-card"
                style={{ textAlign: 'center', padding: '1rem', borderTop: `3px solid ${color}` }}
              >
                <div style={{ fontSize: '1.2rem' }}>{icon}</div>
                <div style={{ fontSize: '1.4rem', fontWeight: 800, color }}>{counts[status] || 0}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>{status}</div>
              </div>
            ))}
          </div>
        )}

        {/* Status Filter Tabs */}
        {applications.length > 0 && (
          <div style={{ marginBottom: '2rem' }}>
            <Tabs
              ariaLabel="Filter applications by status"
              variant="pills"
              idPrefix="app-status-tab"
              activeTab={statusFilter}
              onChange={setStatusFilter}
              tabs={['All', 'Applied', 'Under Review', 'Shortlisted', 'Interview', 'Offer', 'Rejected'].map((status) => ({
                id: status,
                label:
                  status === 'All'
                    ? `All (${applications.length})`
                    : counts[status]
                      ? `${status} (${counts[status]})`
                      : status,
                panelId: 'applications-list-panel',
              }))}
            />
          </div>
        )}

        {/* Applications List */}
        <div
          id="applications-list-panel"
          role={applications.length > 0 ? 'tabpanel' : undefined}
          aria-labelledby={applications.length > 0 ? `app-status-tab-${statusFilter}` : undefined}
        >
        {filteredApps.length > 0 ? (
          <div className="applications-list">
            {filteredApps.map((app) => {
              const linkedJob = jobs.find((job) => job.id === app.jobId);
              const linkedJobStatus = linkedJob ? getJobStatus(linkedJob) : null;
              return (
              <div key={app.id} className="application-card">
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.4rem', flexWrap: 'wrap' }}>
                    <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--text-main)' }}>
                      {app.jobTitle}
                    </h3>
                    <StatusBadge status={app.status} />
                    {linkedJobStatus && linkedJobStatus !== 'Active' && (
                      <span
                        style={{
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          color: 'var(--text-muted)',
                          backgroundColor: 'var(--bg-surface-secondary)',
                          padding: '0.2rem 0.55rem',
                          borderRadius: 'var(--radius-full)',
                        }}
                      >
                        Job {linkedJobStatus}
                      </span>
                    )}
                  </div>

                  <p style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                    🏢 {app.company} • 📍 {app.location} {app.workMode ? `(${app.workMode})` : ''}
                  </p>

                  <div style={{ display: 'flex', gap: '1.5rem', marginTop: '0.8rem', fontSize: '0.85rem', color: 'var(--text-light)', flexWrap: 'wrap' }}>
                    <span>📅 Applied: <strong>{app.appliedDate}</strong></span>
                    {app.college && <span>🎓 <strong>{app.college}</strong></span>}
                    {app.attachedCV && (
                      <span style={{ color: 'var(--accent-color)', fontWeight: 600 }}>📄 Saved CV Profile Included</span>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  {typeof app.resumeUrl === 'string' && /^https?:\/\//i.test(app.resumeUrl.trim()) && (
                    <a
                      href={app.resumeUrl.trim()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-ghost btn-sm"
                    >
                      🔗 Resume Link
                    </a>
                  )}
                  <Button to={`/jobs/${app.jobId}`} variant="outline" size="sm">
                    View Job
                  </Button>

                  {/* Withdraw application */}
                  {withdrawConfirmId === app.id ? (
                    <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.8rem', color: 'var(--status-error-text)' }}>Withdraw?</span>
                      <Button variant="danger" size="sm" onClick={() => handleWithdraw(app.id)}>Yes</Button>
                      <Button variant="ghost" size="sm" onClick={() => setWithdrawConfirmId(null)}>No</Button>
                    </div>
                  ) : (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setWithdrawConfirmId(app.id)}
                      style={{ color: 'var(--status-error-text)' }}
                    >
                      Withdraw
                    </Button>
                  )}
                </div>
              </div>
              );
            })}
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-icon">📁</div>
            <h3 className="empty-title">
              {applications.length === 0
                ? 'No applications submitted yet'
                : `No applications with status '${statusFilter}'`}
            </h3>
            <p className="empty-desc">
              {applications.length === 0
                ? 'Explore national and remote job drives and submit your application to start tracking here.'
                : 'Switch your status filter to see other applications.'}
            </p>
            <Button to="/jobs" variant="primary" size="md">
              Browse Global Opportunities 🚀
            </Button>
          </div>
        )}
        </div>
      </div>
    </div>
  );
};

export default Applications;
