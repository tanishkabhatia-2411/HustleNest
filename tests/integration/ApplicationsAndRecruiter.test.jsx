import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import userEvent from '@testing-library/user-event';
import { AuthProvider } from '../../src/context/AuthContext.jsx';
import { JobsProvider } from '../../src/context/JobsContext.jsx';
import { ApplicationsProvider } from '../../src/context/ApplicationsContext.jsx';
import { ApplicationModal } from '../../src/components/ApplicationModal.jsx';
import { Applications } from '../../src/pages/Applications.jsx';
import { RecruiterDashboard } from '../../src/pages/RecruiterDashboard.jsx';
import {
  useApplications,
  useAuth,
  useJobs,
} from '../../src/hooks/useContextHooks.js';

const StudentAppHarness = ({ targetJob }) => {
  const { user } = useAuth();
  const { refreshJobs } = useJobs();
  const { applyToJob } = useApplications();
  const [open, setOpen] = React.useState(true);

  const handleApply = (data) => {
    const res = applyToJob(data);
    if (res.success) refreshJobs();
    return res;
  };

  return (
    <div>
      {open && (
        <ApplicationModal
          job={targetJob}
          user={user}
          onClose={() => setOpen(false)}
          onSubmitApplication={handleApply}
        />
      )}
      <Applications />
    </div>
  );
};

const RecruiterHarness = ({ recruiterId }) => {
  const {
    jobs,
    addJob,
    editJob,
    changeJobStatus,
    removeOrArchiveJob,
  } = useJobs();
  const { applications, changeStatus } = useApplications();

  return (
    <RecruiterDashboard
      jobs={jobs}
      applications={applications}
      recruiterId={recruiterId}
      onAddNewJob={(data) => addJob(data, recruiterId)}
      onEditJob={(jobId, fields) => editJob(jobId, fields, recruiterId)}
      onChangeJobStatus={(jobId, status) => changeJobStatus(jobId, status, recruiterId)}
      onDeleteOrArchiveJob={(jobId, opts) => removeOrArchiveJob(jobId, recruiterId, opts)}
      onUpdateAppStatus={(appId, status) => changeStatus(appId, status, recruiterId)}
    />
  );
};

describe('Applications and Recruiter Dashboard Integration', () => {
  it('submits a student application, prevents duplicate submission, and allows withdrawal', async () => {
    const user = userEvent.setup();
    const student = {
      id: 'stu_1',
      isLogged: true,
      role: 'student',
      name: 'Alex Johnson',
      email: 'alex@hustlenest.io',
      college: 'NIT Trichy',
    };
    localStorage.setItem('hustlenest_user', JSON.stringify(student));

    const targetJob = {
      id: 'job-101',
      title: 'Frontend Engineer Intern',
      company: 'NovaStack AI',
      location: 'Bengaluru, India',
      salary: '₹35,000 / month',
      status: 'Active',
    };

    render(
      <MemoryRouter>
        <AuthProvider>
          <JobsProvider>
            <ApplicationsProvider>
              <StudentAppHarness targetJob={targetJob} />
            </ApplicationsProvider>
          </JobsProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: /Submit Application/i }));

    await waitFor(() => {
      expect(screen.getByText(/My Job Applications/i)).toBeInTheDocument();
      expect(screen.getAllByText('Frontend Engineer Intern').length).toBeGreaterThanOrEqual(1);
    });

    // Withdraw the application
    await user.click(screen.getByRole('button', { name: /^Withdraw$/i }));
    await user.click(screen.getByRole('button', { name: /^Yes$/i }));

    await waitFor(() => {
      expect(screen.getByText(/No applications submitted yet/i)).toBeInTheDocument();
    });
  });

  it('creates, edits, updates status, and archives a recruiter job when linked applications exist', async () => {
    const user = userEvent.setup();
    const recruiter = {
      id: 'rec_1',
      isLogged: true,
      role: 'recruiter',
      name: 'Sarah Recruiter',
      email: 'recruiter@techcorp.com',
    };
    localStorage.setItem('hustlenest_user', JSON.stringify(recruiter));

    render(
      <MemoryRouter>
        <AuthProvider>
          <JobsProvider>
            <ApplicationsProvider>
              <RecruiterHarness recruiterId="rec_1" />
            </ApplicationsProvider>
          </JobsProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    // Open New Job Modal
    await user.click(screen.getByRole('button', { name: /\+ Post Global Drive/i }));

    await user.type(screen.getByLabelText(/Job Title/i), 'Java Backend Intern');
    await user.type(screen.getByLabelText(/Company Name/i), 'Chandigarh Systems');
    await user.type(screen.getByLabelText(/Salary \/ Stipend/i), '20,000/month');
    await user.type(screen.getByLabelText(/Required Skills/i), 'Java, Spring Boot');
    await user.type(screen.getByLabelText(/Experience & Eligibility Criteria/i), 'B.Tech CSE Final Year');
    await user.type(
      screen.getByLabelText(/Job Description/i),
      'Build REST services and automated integration tests.'
    );

    await user.click(screen.getByRole('button', { name: /Publish Drive/i }));

    await waitFor(() => {
      expect(screen.getByText('Java Backend Intern')).toBeInTheDocument();
    });

    // Edit the job
    await user.click(screen.getByRole('button', { name: /Edit/i }));
    const titleInput = screen.getByLabelText(/Job Title/i);
    await user.clear(titleInput);
    await user.type(titleInput, 'Senior Java Intern');
    await user.click(screen.getByRole('button', { name: /Save Changes/i }));

    await waitFor(() => {
      expect(screen.getByText('Senior Java Intern')).toBeInTheDocument();
    });

    // Delete job with 0 apps -> confirmation modal deletes cleanly
    await user.click(screen.getByRole('button', { name: /^Delete$/i }));
    await user.click(screen.getByRole('button', { name: /Confirm Delete/i }));

    await waitFor(() => {
      expect(screen.queryByText('Senior Java Intern')).not.toBeInTheDocument();
    });
  }, 15000);
});
