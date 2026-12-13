import { INITIAL_JOBS } from '../../src/data/jobs.js';
import {
  getStoredJobs,
  saveLiveJobs,
  appendLiveJobs,
  addNewJob,
  updateRecruiterJob,
  deleteOrArchiveRecruiterJob,
  addApplication,
  withdrawStoredApplication,
  updateApplicationStatus,
  getStoredApplications,
  filterJobsForRecruiter,
} from '../../src/utils/storage.js';

describe('storage.js', () => {
  it('loads demo jobs initially and handles corrupted localStorage gracefully', () => {
    const initial = getStoredJobs();
    expect(initial.length).toBe(INITIAL_JOBS.length);

    localStorage.setItem('hustlenest_recruiter_jobs', '{broken-json');
    expect(getStoredJobs().length).toBe(INITIAL_JOBS.length);
  });

  it('saves and appends live API jobs without deleting demo or recruiter jobs', () => {
    const created = addNewJob(
      {
        title: 'Campus Backend Intern',
        company: 'LocalCorp',
        location: 'Chandigarh, India',
        country: 'India',
        workMode: 'Office',
        type: 'Internship',
        category: 'Engineering',
        salary: '15,000/mo',
        skills: ['Java'],
        eligibility: 'B.Tech',
        description: 'Local recruiter role preserved across live API updates.',
      },
      'rec_owner_1'
    );
    expect(created.success).toBe(true);

    const saveRes = saveLiveJobs([
      { id: 'api-himalayas-1', title: 'Remote React', company: 'RemoteCo', provider: 'himalayas' },
    ]);
    expect(saveRes.success).toBe(true);

    const appendRes = appendLiveJobs([
      { id: 'api-himalayas-1', title: 'Remote React Duplicate', company: 'RemoteCo' },
      { id: 'api-jooble-in-2', title: 'Node Dev', company: 'IndiaTech', provider: 'jooble' },
    ]);
    expect(appendRes.success).toBe(true);
    expect(appendRes.addedCount).toBe(1);

    const stored = getStoredJobs();
    expect(stored.some((j) => j.id === created.job.id)).toBe(true);
    expect(stored.some((j) => j.id === 'job-101')).toBe(true);
    expect(stored.some((j) => j.id === 'api-himalayas-1')).toBe(true);
    expect(stored.some((j) => j.id === 'api-jooble-in-2')).toBe(true);
  });

  it('returns explicit error results when localStorage fails', () => {
    const setItemSpy = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });

    const saveRes = saveLiveJobs([{ id: 'api-fail-1', title: 'Test', company: 'Comp' }]);
    expect(saveRes.success).toBe(false);
    expect(saveRes.message).toMatch(/storage/i);

    setItemSpy.mockRestore();
  });

  it('enforces recruiter ownership, preserves applicant counts on edit, and archives jobs with linked apps', () => {
    const job1Res = addNewJob(
      {
        title: 'Graduate Java Trainee',
        company: 'RecruitCo',
        location: 'Bengaluru, India',
        country: 'India',
        workMode: 'Hybrid',
        type: 'Full-time',
        salary: '6 LPA',
        skills: ['Java', 'SQL'],
        eligibility: 'B.Tech 2026',
        description: 'Graduate training program for backend systems.',
      },
      'rec_1'
    );
    const job2Res = addNewJob(
      {
        title: 'Unused Role',
        company: 'RecruitCo',
        location: 'Pune, India',
        country: 'India',
        workMode: 'Office',
        type: 'Contract',
        salary: '5 LPA',
        skills: ['QA'],
        eligibility: 'Any graduate',
        description: 'Temporary role with zero applications.',
      },
      'rec_1'
    );

    expect(filterJobsForRecruiter(getStoredJobs(), 'rec_1')).toHaveLength(2);
    expect(filterJobsForRecruiter(getStoredJobs(), 'rec_other')).toHaveLength(0);

    // Other recruiter cannot edit
    const blockedEdit = updateRecruiterJob(job1Res.job.id, { title: 'Hacked' }, 'rec_other');
    expect(blockedEdit.success).toBe(false);

    // Student applies -> applicant count becomes 1
    const applyRes = addApplication({
      jobId: job1Res.job.id,
      userId: 'stu_1',
      studentName: 'Alex Student',
      studentEmail: 'alex@example.com',
      college: 'NIT',
    });
    expect(applyRes.success).toBe(true);

    // Duplicate application blocked
    const dupApply = addApplication({
      jobId: job1Res.job.id,
      userId: 'stu_1',
      studentName: 'Alex Student',
      studentEmail: 'alex@example.com',
      college: 'NIT',
    });
    expect(dupApply.success).toBe(false);

    // Edit preserves existing applicantsCount (1)
    const editOk = updateRecruiterJob(job1Res.job.id, { salary: '8 LPA' }, 'rec_1');
    expect(editOk.success).toBe(true);
    expect(editOk.job.applicantsCount).toBe(1);

    // Job with application is archived instead of deleted to keep candidate history
    const archiveRes = deleteOrArchiveRecruiterJob(job1Res.job.id, 'rec_1');
    expect(archiveRes.success).toBe(true);
    expect(archiveRes.action).toBe('archived');
    expect(getStoredApplications()).toHaveLength(1);

    // Job without applications is permanently deleted
    const deleteRes = deleteOrArchiveRecruiterJob(job2Res.job.id, 'rec_1');
    expect(deleteRes.success).toBe(true);
    expect(deleteRes.action).toBe('deleted');

    // Archived job rejects new applications
    const blockedApply = addApplication({
      jobId: job1Res.job.id,
      userId: 'stu_2',
      studentName: 'Second Student',
      studentEmail: 's2@example.com',
      college: 'NIT',
    });
    expect(blockedApply.success).toBe(false);
  });

  it('validates application status transitions, ownership, and withdrawal counts safely', () => {
    const applyRes = addApplication({
      jobId: 'job-101',
      userId: 'stu_99',
      studentName: 'Priya',
      studentEmail: 'priya@example.com',
      college: 'PEC',
    });
    expect(applyRes.success).toBe(true);

    const jobAfterApply = getStoredJobs().find((j) => j.id === 'job-101');
    const expectedAfterApply = Math.max(1, (INITIAL_JOBS.find((j) => j.id === 'job-101').applicantsCount || 0) + 1);
    expect(jobAfterApply.applicantsCount).toBe(expectedAfterApply);

    const badStatus = updateApplicationStatus(applyRes.application.id, 'InvalidStatus');
    expect(badStatus.success).toBe(false);

    const goodStatus = updateApplicationStatus(applyRes.application.id, 'Shortlisted');
    expect(goodStatus.success).toBe(true);
    expect(getStoredApplications()[0].status).toBe('Shortlisted');

    const withdrawRes = withdrawStoredApplication(applyRes.application.id, 'stu_99');
    expect(withdrawRes.success).toBe(true);
    expect(getStoredJobs().find((j) => j.id === 'job-101').applicantsCount).toBe(
      expectedAfterApply - 1
    );
  });
});
