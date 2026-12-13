import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import userEvent from '@testing-library/user-event';
import { App } from '../../src/App.jsx';
import { ThemeProvider } from '../../src/context/ThemeContext.jsx';
import { AuthProvider } from '../../src/context/AuthContext.jsx';
import { JobsProvider } from '../../src/context/JobsContext.jsx';
import { ApplicationsProvider } from '../../src/context/ApplicationsContext.jsx';

const renderAppAtRoute = (initialPath) =>
  render(
    <MemoryRouter initialEntries={[initialPath]}>
      <ThemeProvider>
        <AuthProvider>
          <JobsProvider>
            <ApplicationsProvider>
              <App />
            </ApplicationsProvider>
          </JobsProvider>
        </AuthProvider>
      </ThemeProvider>
    </MemoryRouter>
  );

describe('Protected Routes & Toast Notifications', () => {
  afterEach(() => {
    delete globalThis.fetch;
  });

  it('redirects unauthenticated visitors on /applications or /recruiter to /login', () => {
    renderAppAtRoute('/recruiter');
    expect(screen.getByRole('button', { name: /Sign In to HustleNest/i })).toBeInTheDocument();
  });

  it('redirects a student away from /recruiter to /jobs', async () => {
    globalThis.fetch = jest.fn(async () => ({
      ok: false,
      status: 503,
      headers: { get: () => 'application/json' },
      json: async () => ({ success: false, jobs: [], error: 'Offline mock' }),
    }));

    localStorage.setItem(
      'hustlenest_user',
      JSON.stringify({
        id: 'stu_guard',
        isLogged: true,
        role: 'student',
        name: 'Student User',
        email: 'stu@hustlenest.io',
      })
    );

    renderAppAtRoute('/recruiter');
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Global & Country Job Discovery/i })).toBeInTheDocument();
    });
  });

  it('displays and updates toast notifications when saving a job', async () => {
    const user = userEvent.setup();
    globalThis.fetch = jest.fn(async () => ({
      ok: false,
      status: 503,
      headers: { get: () => 'application/json' },
      json: async () => ({ success: false, jobs: [], error: 'Offline mock' }),
    }));

    renderAppAtRoute('/jobs');

    await waitFor(() => {
      expect(screen.getByText('Frontend Engineer Intern')).toBeInTheDocument();
    });

    const saveBtn = screen.getByRole('button', { name: /Save Frontend Engineer Intern to bookmarks/i });
    await user.click(saveBtn);

    expect(screen.getByText(/Job saved to your bookmarks!/i)).toBeInTheDocument();
  });
});
