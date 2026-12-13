import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import userEvent from '@testing-library/user-event';
import { Login } from '../../src/pages/Login.jsx';
import { Profile } from '../../src/pages/Profile.jsx';
import { AuthProvider } from '../../src/context/AuthContext.jsx';
import { JobsProvider } from '../../src/context/JobsContext.jsx';
import { useAuth } from '../../src/hooks/useContextHooks.js';

const AuthAndProfileHarness = ({ startPath = '/login' }) => {
  const { login, user } = useAuth();
  return (
    <MemoryRouter initialEntries={[startPath]}>
      <Routes>
        <Route path="/login" element={<Login onLoginUser={login} />} />
        <Route path="/jobs" element={<div>Signed in as {user.name}</div>} />
        <Route path="/profile" element={<Profile onUpdateUser={login} applicationsCount={2} />} />
      </Routes>
    </MemoryRouter>
  );
};

describe('Authentication and Profile Forms Integration', () => {
  it('validates login & signup forms, shows password strength, and stores profile-only session on valid login', async () => {
    const user = userEvent.setup();

    render(
      <AuthProvider>
        <JobsProvider>
          <AuthAndProfileHarness startPath="/login" />
        </JobsProvider>
      </AuthProvider>
    );

    // Clear default email and submit empty login -> validation errors & focus first invalid field
    const emailInput = screen.getByLabelText(/Email Address/i);
    await user.clear(emailInput);
    await user.click(screen.getByRole('button', { name: /Sign In to HustleNest/i }));

    expect(screen.getByText(/Email address is required/i)).toBeInTheDocument();
    expect(screen.getByText(/Password is required/i)).toBeInTheDocument();
    expect(emailInput).toHaveFocus();

    // Switch to Sign Up tab using accessible tab control
    await user.click(screen.getByRole('tab', { name: /Create Account/i }));

    const signupPassword = screen.getByLabelText(/^Password/i, { selector: 'input' });
    await user.type(signupPassword, 'StrongPass1!');
    expect(screen.getByText(/Password strength:/i)).toBeInTheDocument();
    expect(screen.getByText('Strong')).toBeInTheDocument();

    // Test confirm password mismatch
    await user.type(screen.getByLabelText(/Full Name/i), 'Priya Verma');
    await user.type(screen.getByLabelText(/Email Address/i), 'priya@example.com');
    await user.type(screen.getByLabelText(/Confirm Password/i), 'DifferentPass');
    await user.click(screen.getByRole('button', { name: /Create HustleNest Account/i }));

    expect(screen.getByText(/Passwords do not match/i)).toBeInTheDocument();

    // Fix confirm password and submit -> redirects to /jobs, zero plaintext password saved in storage
    const confirmInput = screen.getByLabelText(/Confirm Password/i);
    await user.clear(confirmInput);
    await user.type(confirmInput, 'StrongPass1!');
    await user.click(screen.getByRole('button', { name: /Create HustleNest Account/i }));

    expect(screen.getByText(/Signed in as Priya Verma/i)).toBeInTheDocument();
    const storedUser = JSON.parse(localStorage.getItem('hustlenest_user'));
    expect(storedUser.email).toBe('priya@example.com');
    expect(storedUser.password).toBeUndefined();
  });

  it('validates Profile updates and preserves input values with an error message on storage failure', async () => {
    const user = userEvent.setup();
    localStorage.setItem(
      'hustlenest_user',
      JSON.stringify({
        id: 'usr_alex',
        isLogged: true,
        role: 'student',
        name: 'Alex Johnson',
        email: 'alex@hustlenest.io',
        country: 'India',
        searchLocation: 'Worldwide',
      })
    );

    render(
      <AuthProvider>
        <JobsProvider>
          <AuthAndProfileHarness startPath="/profile" />
        </JobsProvider>
      </AuthProvider>
    );

    const locationInput = screen.getByLabelText(/City \/ Location/i);
    await user.type(locationInput, 'Chandigarh');

    const setItemSpy = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });

    await user.click(screen.getByRole('button', { name: /Save Preferences/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/Could not save user profile/i);
    expect(locationInput).toHaveValue('Chandigarh');

    setItemSpy.mockRestore();
  });
});
