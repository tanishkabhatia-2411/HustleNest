import React, { createContext, useState, useCallback } from 'react';
import {
  getStoredJobs,
  saveLiveJobs,
  getSavedJobIds,
  toggleSavedJobId,
  addNewJob,
} from '../utils/storage';

// JobsContext manages job listings and saved jobs for the whole app
export const JobsContext = createContext(null);

export const JobsProvider = ({ children }) => {
  const [jobs, setJobs] = useState(() => getStoredJobs());
  const [savedJobIds, setSavedJobIds] = useState(() => getSavedJobIds());

  // Toggle a job as saved/unsaved
  const toggleSave = useCallback((jobId) => {
    const result = toggleSavedJobId(jobId);
    if (result.success) {
      setSavedJobIds(result.savedJobIds);
    }
    return result;
  }, []);

  // Replace only the live API source while preserving demo and recruiter jobs.
  const updateJobsList = useCallback((newJobs) => {
    const result = saveLiveJobs(newJobs);
    if (result.success) {
      setJobs(getStoredJobs());
    }
    return result;
  }, []);

  // Add a recruiter-posted job
  const addJob = useCallback((newJobData, recruiterId) => {
    const result = addNewJob(newJobData, recruiterId);
    if (result.success) {
      setJobs(result.jobs);
    }
    return result;
  }, []);

  // Refresh jobs from localStorage (e.g. after application updates applicantCount)
  const refreshJobs = useCallback(() => {
    setJobs(getStoredJobs());
  }, []);

  const value = {
    jobs,
    savedJobIds,
    toggleSave,
    updateJobsList,
    addJob,
    refreshJobs,
  };

  return <JobsContext.Provider value={value}>{children}</JobsContext.Provider>;
};
