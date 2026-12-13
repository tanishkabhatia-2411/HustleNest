import { INITIAL_JOBS } from '../data/jobs.js';

const KEYS = {
  JOBS: 'hustlenest_jobs',
  DEMO_JOBS: 'hustlenest_demo_jobs',
  RECRUITER_JOBS: 'hustlenest_recruiter_jobs',
  LIVE_JOBS: 'hustlenest_live_jobs',
  APPLICATIONS: 'hustlenest_applications',
  SAVED_JOBS: 'hustlenest_saved_jobs',
  USER: 'hustlenest_user',
  THEME: 'hustlenest_theme',
  USERS_LIST: 'hustlenest_users_registry',
};

const INITIAL_JOB_IDS = new Set(INITIAL_JOBS.map((job) => job.id));

// Generate a deterministic or unique ID for a candidate user
export const getUserId = (user) => {
  if (!user) return 'guest';
  if (typeof user.id === 'string' && user.id.trim()) return user.id;
  if (typeof user.email === 'string' && user.email.trim()) {
    return 'usr_' + user.email.trim().toLowerCase().replace(/[^a-z0-9]/g, '_');
  }
  return 'usr_guest';
};

const readArray = (key) => {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error(`Error reading ${key}:`, error);
    return [];
  }
};

const createRecordId = (prefix) => {
  const randomId = globalThis.crypto?.randomUUID?.();
  return `${prefix}-${randomId || `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;
};

const uniqueJobs = (jobs) => {
  const byId = new Map();
  jobs.forEach((job) => {
    if (job && typeof job.id === 'string' && job.id) {
      byId.set(job.id, job);
    }
  });
  return [...byId.values()];
};

const normalizeApplicationUserId = (application) => {
  if (typeof application?.userId === 'string' && application.userId.trim()) {
    return application.userId;
  }
  const email = application?.userEmail || application?.studentEmail;
  return typeof email === 'string' && email.trim() ? getUserId({ email }) : null;
};

export const filterApplicationsForUser = (applications, userId) => {
  if (!Array.isArray(applications) || !userId) return [];
  return applications.filter((application) => normalizeApplicationUserId(application) === userId);
};

export const filterJobsForRecruiter = (jobs, recruiterId) => {
  if (!Array.isArray(jobs) || !recruiterId) return [];
  return jobs.filter((job) => job?.recruiterId === recruiterId);
};

export const filterApplicationsForRecruiter = (applications, jobs, recruiterId) => {
  if (!Array.isArray(applications)) return [];
  const ownedJobIds = new Set(filterJobsForRecruiter(jobs, recruiterId).map((job) => job.id));
  return applications.filter((application) => ownedJobIds.has(application?.jobId));
};

// Theme Storage
export const getStoredTheme = () => {
  try {
    const saved = localStorage.getItem(KEYS.THEME);
    if (saved === 'dark' || saved === 'light') return saved;
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  } catch (error) {
    console.warn('Could not read theme preferences:', error);
    return 'light';
  }
};

export const saveStoredTheme = (theme) => {
  try {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(KEYS.THEME, theme);
    return { success: true };
  } catch (error) {
    console.error('Error saving theme:', error);
    return { success: false, message: 'Could not save theme preference.' };
  }
};

// USER-ISOLATED CV STORAGE (hustlenest_cv_<userId>)
export const getUserCV = (userId) => {
  if (!userId) return null;
  try {
    const key = `hustlenest_cv_${userId}`;
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    console.error(`Error reading CV for user ${userId}:`, error);
    return null;
  }
};

export const saveUserCV = (userId, cvData) => {
  if (!userId || userId === 'guest') {
    return { success: false, message: 'Please sign in to save your CV.' };
  }
  try {
    const key = `hustlenest_cv_${userId}`;
    const dataToSave = {
      ...cvData,
      updatedAt: new Date().toISOString(),
    };
    localStorage.setItem(key, JSON.stringify(dataToSave));
    return { success: true, data: dataToSave };
  } catch (error) {
    console.error(`Error saving CV for user ${userId}:`, error);
    return {
      success: false,
      message: 'Could not save your CV to browser storage. Please check available storage space.',
    };
  }
};

export const deleteUserCV = (userId) => {
  if (!userId || userId === 'guest') {
    return { success: false, message: 'Unable to identify your account.' };
  }
  try {
    const key = `hustlenest_cv_${userId}`;
    localStorage.removeItem(key);
    return { success: true };
  } catch (error) {
    console.error(`Error deleting CV for user ${userId}:`, error);
    return {
      success: false,
      message: 'Could not reset your CV in browser storage. Please try again.',
    };
  }
};

// Stored Jobs
export const getStoredJobs = () => {
  const legacyJobs = readArray(KEYS.JOBS);
  const demoJobs = readArray(KEYS.DEMO_JOBS);
  const recruiterJobs = readArray(KEYS.RECRUITER_JOBS);
  const liveJobs = readArray(KEYS.LIVE_JOBS);
  const legacyLiveJobs = legacyJobs.filter((job) => job?.isApiJob || String(job?.id || '').startsWith('api-'));
  const legacyDemoJobs = legacyJobs.filter(
    (job) => !job?.isApiJob && !String(job?.id || '').startsWith('api-') && INITIAL_JOB_IDS.has(job?.id)
  );
  const legacyRecruiterJobs = legacyJobs.filter(
    (job) => !job?.isApiJob && !String(job?.id || '').startsWith('api-') && !INITIAL_JOB_IDS.has(job?.id)
  );

  if (legacyJobs.length) {
    try {
      localStorage.setItem(KEYS.DEMO_JOBS, JSON.stringify(uniqueJobs([...legacyDemoJobs, ...demoJobs])));
      localStorage.setItem(KEYS.RECRUITER_JOBS, JSON.stringify(uniqueJobs([...legacyRecruiterJobs, ...recruiterJobs])));
      localStorage.setItem(KEYS.LIVE_JOBS, JSON.stringify(uniqueJobs([...legacyLiveJobs, ...liveJobs])));
      localStorage.setItem(KEYS.JOBS, '[]');
    } catch (error) {
      console.error('Error migrating saved job sources:', error);
    }
  }

  return uniqueJobs([
    ...INITIAL_JOBS,
    ...legacyDemoJobs,
    ...demoJobs,
    ...legacyRecruiterJobs,
    ...recruiterJobs,
    ...legacyLiveJobs,
    ...liveJobs,
  ]).map((job) => ({
    ...job,
    applicantsCount: Math.max(0, Number(job.applicantsCount) || 0),
  }));
};

export const saveStoredJobs = (jobs) => {
  try {
    if (!Array.isArray(jobs)) throw new TypeError('Jobs must be an array.');
    localStorage.setItem(
      KEYS.DEMO_JOBS,
      JSON.stringify(
        jobs.filter(
          (job) =>
            !job?.isApiJob &&
            !String(job?.id || '').startsWith('api-') &&
            INITIAL_JOB_IDS.has(job?.id)
        )
      )
    );
    localStorage.setItem(
      KEYS.RECRUITER_JOBS,
      JSON.stringify(
        jobs.filter(
          (job) =>
            !job?.isApiJob &&
            !String(job?.id || '').startsWith('api-') &&
            !INITIAL_JOB_IDS.has(job?.id)
        )
      )
    );
    localStorage.setItem(
      KEYS.LIVE_JOBS,
      JSON.stringify(jobs.filter((job) => job?.isApiJob || String(job?.id || '').startsWith('api-')))
    );
    localStorage.setItem(KEYS.JOBS, '[]');
    return true;
  } catch (error) {
    console.error('Error saving jobs:', error);
    return false;
  }
};

export const saveLiveJobs = (jobs) => {
  try {
    if (!Array.isArray(jobs)) throw new TypeError('Live jobs must be an array.');
    const existingLiveById = new Map(
      readArray(KEYS.LIVE_JOBS)
        .filter((job) => job && typeof job.id === 'string')
        .map((job) => [job.id, job])
    );
    const storedApps = readArray(KEYS.APPLICATIONS);
    const appsCountByJobId = storedApps.reduce((acc, app) => {
      if (app?.jobId) acc.set(app.jobId, (acc.get(app.jobId) || 0) + 1);
      return acc;
    }, new Map());

    const normalizedJobs = uniqueJobs(
      jobs.map((job) => {
        const existingCount = Number(existingLiveById.get(job?.id)?.applicantsCount) || 0;
        const storedAppCount = appsCountByJobId.get(job?.id) || 0;
        const incomingCount = Number(job?.applicantsCount) || 0;
        return {
          ...job,
          isApiJob: true,
          applicantsCount: Math.max(0, incomingCount, existingCount, storedAppCount),
        };
      })
    );
    localStorage.setItem(KEYS.LIVE_JOBS, JSON.stringify(normalizedJobs));
    return { success: true, jobs: normalizedJobs };
  } catch (error) {
    console.error('Error saving live jobs:', error);
    return {
      success: false,
      message: 'Could not save live job listings to browser storage.',
    };
  }
};

// Add new job listing
export const addNewJob = (newJobData, recruiterId) => {
  const currentJobs = getStoredJobs();
  const newJob = {
    id: createRecordId('job'),
    postedDate: new Date().toISOString().split('T')[0],
    applicantsCount: 0,
    logo: newJobData.workMode === 'Remote' ? '🌐' : '💼',
    workModeLabel:
      newJobData.workMode === 'Remote'
        ? 'Remote — Worldwide'
        : newJobData.workMode === 'Hybrid'
        ? `Hybrid — ${newJobData.location}`
        : `On-site — ${newJobData.location}`,
    ...newJobData,
    recruiterId,
  };
  const updatedJobs = [newJob, ...currentJobs];
  if (!saveStoredJobs(updatedJobs)) {
    return {
      success: false,
      jobs: currentJobs,
      message: 'Could not save the job listing to browser storage. Please try again.',
    };
  }
  return { success: true, job: newJob, jobs: updatedJobs };
};

// Stored Applications
export const getStoredApplications = () => {
  return readArray(KEYS.APPLICATIONS)
    .filter((application) => application && typeof application === 'object' && !Array.isArray(application))
    .map((application) => ({
      ...application,
      status: typeof application.status === 'string' ? application.status : 'Applied',
    }));
};

export const saveStoredApplications = (applications) => {
  try {
    if (!Array.isArray(applications)) throw new TypeError('Applications must be an array.');
    localStorage.setItem(KEYS.APPLICATIONS, JSON.stringify(applications));
    return true;
  } catch (error) {
    console.error('Error saving applications:', error);
    return false;
  }
};

// Submit candidate application
export const addApplication = (appData) => {
  if (!appData?.jobId) {
    return { success: false, message: 'Invalid job selected for application.' };
  }
  const currentApps = getStoredApplications();
  const userId = appData.userId || (appData.studentEmail ? getUserId({ email: appData.studentEmail }) : null);
  if (!userId || userId === 'guest') {
    return { success: false, message: 'Please sign in before submitting an application.' };
  }
  const exists = currentApps.some(
    (app) => app.jobId === appData.jobId && normalizeApplicationUserId(app) === userId
  );
  if (exists) {
    return { success: false, message: 'You have already applied for this position!' };
  }

  const newApp = {
    id: createRecordId('app'),
    status: 'Applied',
    appliedDate: new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }),
    ...appData,
    userId,
  };

  const updatedApps = [newApp, ...currentApps];
  const jobs = getStoredJobs();
  const updatedJobs = jobs.map((job) =>
    job.id === appData.jobId
      ? { ...job, applicantsCount: Math.max(0, Number(job.applicantsCount) || 0) + 1 }
      : job
  );
  if (!saveStoredJobs(updatedJobs)) {
    return { success: false, message: 'Could not save the application. Please try again.' };
  }
  if (!saveStoredApplications(updatedApps)) {
    saveStoredJobs(jobs);
    return { success: false, message: 'Could not save the application. Please try again.' };
  }

  return { success: true, application: newApp, jobs: updatedJobs };
};

export const withdrawStoredApplication = (appId, userId) => {
  const currentApps = getStoredApplications();
  const application = currentApps.find((app) => app.id === appId);
  if (!application || !userId || normalizeApplicationUserId(application) !== userId) {
    return {
      applications: currentApps,
      jobId: null,
      success: false,
      message: 'Application not found or you do not have permission to withdraw it.',
    };
  }

  const updatedApps = currentApps.filter((app) => app.id !== appId);
  const remainingAppsForJob = updatedApps.filter((app) => app.jobId === application.jobId).length;
  const jobs = getStoredJobs();
  const updatedJobs = jobs.map((job) =>
    job.id === application.jobId
      ? {
          ...job,
          applicantsCount: Math.max(
            remainingAppsForJob,
            Math.max(0, (Number(job.applicantsCount) || 0) - 1)
          ),
        }
      : job
  );
  if (!saveStoredJobs(updatedJobs)) {
    return {
      applications: currentApps,
      jobId: null,
      success: false,
      message: 'Could not update job count during withdrawal. Please try again.',
    };
  }
  if (!saveStoredApplications(updatedApps)) {
    saveStoredJobs(jobs);
    return {
      applications: currentApps,
      jobId: null,
      success: false,
      message: 'Could not withdraw the application. Please try again.',
    };
  }

  return { applications: updatedApps, jobId: application.jobId, success: true };
};

// Update application status
export const updateApplicationStatus = (appId, newStatus) => {
  const apps = getStoredApplications();
  const exists = apps.some((app) => app.id === appId);
  if (!exists || typeof newStatus !== 'string' || !newStatus.trim()) {
    return {
      applications: apps,
      success: false,
      message: 'Could not find the application or status is invalid.',
    };
  }
  const updatedApps = apps.map((app) => (app.id === appId ? { ...app, status: newStatus } : app));
  const saved = saveStoredApplications(updatedApps);
  return {
    applications: saved ? updatedApps : apps,
    success: saved,
    ...(saved ? {} : { message: 'Could not save the status update. Please try again.' }),
  };
};

// Saved Job IDs
export const getSavedJobIds = () => {
  try {
    const raw = localStorage.getItem(KEYS.SAVED_JOBS);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error('Error reading saved jobs:', error);
    return [];
  }
};

export const toggleSavedJobId = (jobId) => {
  const saved = getSavedJobIds();
  const updated = saved.includes(jobId) ? saved.filter((id) => id !== jobId) : [...saved, jobId];
  try {
    localStorage.setItem(KEYS.SAVED_JOBS, JSON.stringify(updated));
    return { savedJobIds: updated, isSaved: updated.includes(jobId), success: true };
  } catch (error) {
    console.error('Error updating saved jobs:', error);
    return {
      savedJobIds: saved,
      isSaved: saved.includes(jobId),
      success: false,
      message: 'Could not update saved jobs in browser storage.',
    };
  }
};

// User Profile Storage
export const getStoredUser = () => {
  try {
    const raw = localStorage.getItem(KEYS.USER);
    if (!raw) {
      return { isLogged: false, role: 'student', name: '', email: '' };
    }
    const parsed = JSON.parse(raw);
    if (parsed && parsed.isLogged && !parsed.id) {
      parsed.id = getUserId(parsed);
      localStorage.setItem(KEYS.USER, JSON.stringify(parsed));
    }
    return parsed && typeof parsed === 'object'
      ? parsed
      : { isLogged: false, role: 'student', name: '', email: '' };
  } catch (error) {
    console.error('Error reading user:', error);
    return { isLogged: false, role: 'student', name: '', email: '' };
  }
};

export const saveStoredUser = (user) => {
  try {
    if (user && user.isLogged && !user.id) {
      user = { ...user, id: getUserId(user) };
    }
    localStorage.setItem(KEYS.USER, JSON.stringify(user));
    return { success: true, user };
  } catch (error) {
    console.error('Error saving user:', error);
    return {
      success: false,
      message: 'Could not save user profile to browser storage.',
    };
  }
};
