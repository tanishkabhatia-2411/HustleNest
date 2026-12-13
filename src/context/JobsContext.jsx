import React, { createContext, useState, useCallback } from 'react';
import {
  getStoredJobs,
  saveLiveJobs,
  appendLiveJobs,
  getLiveJobsMeta,
  saveLiveJobsMeta,
  getSavedJobIds,
  toggleSavedJobId,
  addNewJob,
  updateRecruiterJob,
  updateRecruiterJobStatus,
  deleteOrArchiveRecruiterJob,
} from '../utils/storage';

// JobsContext manages job listings and saved jobs for the whole app
export const JobsContext = createContext(null);

export const JobsProvider = ({ children }) => {
  const [jobs, setJobs] = useState(() => getStoredJobs());
  const [savedJobIds, setSavedJobIds] = useState(() => getSavedJobIds());
  const [liveJobsMeta, setLiveJobsMeta] = useState(() => getLiveJobsMeta());

  // Toggle a job as saved/unsaved
  const toggleSave = useCallback((jobId) => {
    const result = toggleSavedJobId(jobId);
    if (result.success) {
      setSavedJobIds(result.savedJobIds);
    }
    return result;
  }, []);

  // Replace only the live API source while preserving demo and recruiter jobs.
  const updateJobsList = useCallback((newJobs, metaUpdates) => {
    const result = saveLiveJobs(newJobs);
    if (result.success) {
      setJobs(getStoredJobs());
      if (metaUpdates && typeof metaUpdates === 'object') {
        const metaRes = saveLiveJobsMeta(metaUpdates);
        setLiveJobsMeta(metaRes.meta);
      }
    }
    return result;
  }, []);

  // Append additional external API listings while preserving loaded and local jobs.
  const appendJobsList = useCallback((moreJobs, metaUpdates) => {
    const result = appendLiveJobs(moreJobs);
    if (result.success) {
      setJobs(getStoredJobs());
      if (metaUpdates && typeof metaUpdates === 'object') {
        const metaRes = saveLiveJobsMeta(metaUpdates);
        setLiveJobsMeta(metaRes.meta);
      }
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

  // Edit a recruiter-owned job
  const editJob = useCallback((jobId, updatedFields, recruiterId) => {
    const result = updateRecruiterJob(jobId, updatedFields, recruiterId);
    if (result.success) {
      setJobs(result.jobs);
    }
    return result;
  }, []);

  // Change publication status for a recruiter-owned job
  const changeJobStatus = useCallback((jobId, nextStatus, recruiterId) => {
    const result = updateRecruiterJobStatus(jobId, nextStatus, recruiterId);
    if (result.success) {
      setJobs(result.jobs);
    }
    return result;
  }, []);

  // Delete (or archive if applications exist) a recruiter-owned job
  const removeOrArchiveJob = useCallback((jobId, recruiterId, options) => {
    const result = deleteOrArchiveRecruiterJob(jobId, recruiterId, options);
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
    liveJobsMeta,
    toggleSave,
    updateJobsList,
    appendJobsList,
    addJob,
    editJob,
    changeJobStatus,
    removeOrArchiveJob,
    refreshJobs,
  };

  return <JobsContext.Provider value={value}>{children}</JobsContext.Provider>;
};
