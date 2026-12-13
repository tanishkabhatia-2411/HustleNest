import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Routes, Route, Navigate, Outlet, useNavigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ApplicationModal from './components/ApplicationModal';

// Pages
import Home from './pages/Home';
import Jobs from './pages/Jobs';
import JobDetails from './pages/JobDetails';
import Applications from './pages/Applications';
import RecruiterDashboard from './pages/RecruiterDashboard';
import Login from './pages/Login';
import Profile from './pages/Profile';
import GenerateCV from './pages/GenerateCV';
import NotFound from './pages/NotFound';

// Custom hooks that read from Context
import { useAuth } from './hooks/useContextHooks';
import { useTheme } from './hooks/useContextHooks';
import { useJobs } from './hooks/useContextHooks';
import { useApplications } from './hooks/useContextHooks';
import {
  filterApplicationsForRecruiter,
  filterApplicationsForUser,
  filterJobsForRecruiter,
  getJobStatus,
  isJobAcceptingApplications,
} from './utils/storage';

import './App.css';

const RequireAuth = ({ isLogged }) =>
  isLogged ? <Outlet /> : <Navigate to="/login" replace />;

const RequireRole = ({ user, role }) =>
  user?.role === role ? <Outlet /> : <Navigate to={user?.role === 'recruiter' ? '/recruiter' : '/jobs'} replace />;

/**
 * App.jsx — The main application shell.
 *
 * HOW CONTEXT WORKS HERE:
 * Instead of managing user/jobs/applications/theme state here and passing as props,
 * we now READ from Context using custom hooks. This removes prop drilling.
 * Each page/component can call useAuth(), useJobs(), etc. directly without
 * needing to receive data as props from App.
 *
 * App.jsx still handles:
 * - Route definitions
 * - The Application Modal (needs to be above all routes)
 * - Toast notification display
 */
export function App() {
  const navigate = useNavigate();

  // Read shared state from Context — no more local state needed for these
  const { user, isLogged, isRecruiter, login, logout, savedCV, refreshCV, userId } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const {
    jobs,
    savedJobIds,
    liveJobsMeta,
    toggleSave,
    updateJobsList,
    appendJobsList,
    addJob,
    editJob,
    changeJobStatus,
    removeOrArchiveJob,
    refreshJobs,
  } = useJobs();
  const { applications, applyToJob, changeStatus } = useApplications();
  const activeJobs = jobs.filter(isJobAcceptingApplications);
  const userApplications = filterApplicationsForUser(applications, userId);
  const recruiterJobs = filterJobsForRecruiter(jobs, isRecruiter ? userId : null);
  const recruiterApplications = filterApplicationsForRecruiter(
    applications,
    jobs,
    isRecruiter ? userId : null
  );
  const appliedJobIds = userApplications.map((application) => application.jobId);

  // Application Modal state (kept local — only needed in App for the overlay)
  const [activeJobForModal, setActiveJobForModal] = useState(null);

  // Toast Notification (kept local — transient UI state)
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((message, type = 'success') => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast({ message, type });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 4000);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  // Toggle Save Job
  const handleToggleSave = useCallback(
    (jobId) => {
      const result = toggleSave(jobId);
      if (!result.success) {
        showToast(result.message || 'Could not update saved jobs.', 'error');
        return;
      }
      showToast(result.isSaved ? 'Job saved to your bookmarks!' : 'Job removed from saved.');
    },
    [toggleSave, showToast]
  );

  // Open apply modal
  const handleApplyClick = useCallback(
    (job) => {
      if (!isLogged) {
        navigate('/login');
        return;
      }
      if (!isJobAcceptingApplications(job)) {
        const statusLabel = getJobStatus(job).toLowerCase();
        showToast(`This position is currently ${statusLabel} and is not accepting applications.`, 'error');
        return;
      }
      const alreadyApplied = userApplications.some((app) => app.jobId === job.id);
      if (alreadyApplied) {
        showToast('You have already applied for this position!', 'info');
        return;
      }
      setActiveJobForModal(job);
    },
    [isLogged, userApplications, navigate, showToast]
  );

  // Submit application
  const handleSubmitApplication = useCallback(
    (appData) => {
      const result = applyToJob({ ...appData, userId });
      if (result.success) {
        refreshJobs(); // refresh applicant counts
        setActiveJobForModal(null);
        showToast('🎉 Application submitted! Track updates in My Applications.');
        navigate('/applications');
      } else {
        showToast(result.message, 'error');
      }
      return result;
    },
    [applyToJob, userId, refreshJobs, showToast, navigate]
  );

  // Recruiter: add a new job
  const handleAddNewJob = useCallback(
    (newJobData) => {
      const result = addJob(newJobData, userId);
      if (result.success) {
        showToast('🚀 New job drive published to HustleNest!');
      } else {
        showToast(result.message || 'Could not publish job drive.', 'error');
      }
      return result;
    },
    [addJob, userId, showToast]
  );

  // Recruiter: edit an owned job
  const handleEditJob = useCallback(
    (jobId, updatedFields) => {
      const result = editJob(jobId, updatedFields, userId);
      if (result.success) {
        showToast('✅ Job listing updated successfully!');
      } else {
        showToast(result.message || 'Could not update job listing.', 'error');
      }
      return result;
    },
    [editJob, userId, showToast]
  );

  // Recruiter: update job status
  const handleChangeJobStatus = useCallback(
    (jobId, nextStatus) => {
      const result = changeJobStatus(jobId, nextStatus, userId);
      if (result.success) {
        showToast(`Job status updated to "${nextStatus}".`);
      } else {
        showToast(result.message || 'Could not update job status.', 'error');
      }
      return result;
    },
    [changeJobStatus, userId, showToast]
  );

  // Recruiter: delete or archive an owned job
  const handleDeleteOrArchiveJob = useCallback(
    (jobId, options) => {
      const result = removeOrArchiveJob(jobId, userId, options);
      if (result.success) {
        showToast(result.message || 'Job updated.');
      } else {
        showToast(result.message || 'Could not delete or archive job.', 'error');
      }
      return result;
    },
    [removeOrArchiveJob, userId, showToast]
  );

  // Recruiter: update applicant status
  const handleUpdateAppStatus = useCallback(
    (appId, newStatus) => {
      if (!recruiterApplications.some((application) => application.id === appId)) {
        const denied = { success: false, message: 'You do not have permission to update this application.' };
        showToast(denied.message, 'error');
        return denied;
      }
      const result = changeStatus(appId, newStatus, userId);
      if (result.success) {
        showToast(`Application status updated to "${newStatus}"!`);
      } else {
        showToast(result.message || 'Could not save the status update. Please try again.', 'error');
      }
      return result;
    },
    [changeStatus, recruiterApplications, userId, showToast]
  );

  // User login
  const handleLoginUser = useCallback(
    (userData) => {
      const result = login(userData);
      if (result.success) {
        showToast(`Welcome, ${userData.name || userData.email}!`);
      } else {
        showToast(result.message || 'Could not save user profile.', 'error');
      }
      return result;
    },
    [login, showToast]
  );

  // User logout
  const handleLogout = useCallback(() => {
    logout();
    setActiveJobForModal(null);
    navigate('/login');
    showToast('Signed out successfully.');
  }, [logout, navigate, showToast]);

  // CV saved callback (from GenerateCV page)
  const handleSaveCV = useCallback(
    () => {
      refreshCV(userId);
      showToast('📄 Resume saved to your HustleNest profile!');
    },
    [refreshCV, userId, showToast]
  );

  return (
    <div className="app-container">
      {/* Toast Banner */}
      {toast && (
        <div
          role={toast.type === 'error' ? 'alert' : 'status'}
          aria-live={toast.type === 'error' ? 'assertive' : 'polite'}
          className={`app-toast app-toast--${toast.type || 'success'}`}
        >
          <span className="app-toast-message">{toast.message}</span>
          <button
            type="button"
            className="app-toast-close"
            aria-label="Dismiss notification"
            onClick={dismissToast}
          >
            ✕
          </button>
        </div>
      )}

      {/* Navbar reads user from AuthContext internally */}
      <Navbar
        theme={theme}
        onToggleTheme={toggleTheme}
        user={user}
        onLogout={handleLogout}
        savedCount={savedJobIds.length}
        applicationCount={isRecruiter ? recruiterApplications.length : userApplications.length}
      />

      <main className="main-content">
        <Routes>
          <Route
            path="/"
            element={
              <Home
                jobs={activeJobs}
                applications={userApplications}
                savedJobIds={savedJobIds}
                appliedJobIds={appliedJobIds}
                onToggleSave={handleToggleSave}
                onApplyClick={handleApplyClick}
              />
            }
          />

          <Route
            path="/jobs"
            element={
              <Jobs
                jobs={jobs}
                savedJobIds={savedJobIds}
                appliedJobIds={appliedJobIds}
                liveJobsMeta={liveJobsMeta}
                onToggleSave={handleToggleSave}
                onApplyClick={handleApplyClick}
                onUpdateJobsList={updateJobsList}
                onAppendJobsList={appendJobsList}
                onNotify={showToast}
              />
            }
          />

          <Route
            path="/jobs/:id"
            element={
              <JobDetails
                jobs={jobs}
                savedJobIds={savedJobIds}
                onToggleSave={handleToggleSave}
                onApplyClick={handleApplyClick}
              />
            }
          />

          <Route element={<RequireAuth isLogged={isLogged} />}>
            <Route element={<RequireRole user={user} role="student" />}>
              <Route path="/applications" element={<Applications />} />
              <Route
                path="/generate-cv"
                element={<GenerateCV onSaveCV={handleSaveCV} />}
              />
              <Route
                path="/profile"
                element={
                  <Profile
                    onUpdateUser={handleLoginUser}
                    savedJobsCount={savedJobIds.length}
                    applicationsCount={userApplications.length}
                  />
                }
              />
            </Route>
            <Route element={<RequireRole user={user} role="recruiter" />}>
              <Route
                path="/recruiter"
                element={
                  <RecruiterDashboard
                    jobs={recruiterJobs}
                    applications={recruiterApplications}
                    recruiterId={userId}
                    onAddNewJob={handleAddNewJob}
                    onEditJob={handleEditJob}
                    onChangeJobStatus={handleChangeJobStatus}
                    onDeleteOrArchiveJob={handleDeleteOrArchiveJob}
                    onUpdateAppStatus={handleUpdateAppStatus}
                  />
                }
              />
            </Route>
          </Route>

          <Route
            path="/login"
            element={<Login onLoginUser={handleLoginUser} />}
          />

          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      <Footer />

      {/* Application Modal */}
      {activeJobForModal && (
        <ApplicationModal
          job={activeJobForModal}
          user={user}
          userId={userId}
          savedCV={savedCV}
          onClose={() => setActiveJobForModal(null)}
          onSubmitApplication={handleSubmitApplication}
        />
      )}
    </div>
  );
}

export default App;
