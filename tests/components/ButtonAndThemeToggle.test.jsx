import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import userEvent from '@testing-library/user-event';
import Button from '../../src/components/Button.jsx';
import ThemeToggle from '../../src/components/ThemeToggle.jsx';
import { ThemeProvider } from '../../src/context/ThemeContext.jsx';
import { useTheme } from '../../src/hooks/useContextHooks.js';

describe('Button & ThemeToggle', () => {
  it('handles clicks, disabled, loading, and semantic Link rendering without nested interactive controls', async () => {
    const user = userEvent.setup();
    const handleClick = jest.fn();

    render(
      <MemoryRouter>
        <div>
          <Button onClick={handleClick}>Apply Now</Button>
          <Button disabled onClick={handleClick}>Disabled Action</Button>
          <Button isLoading loadingLabel="Submitting...">Submit</Button>
          <Button to="/jobs">Browse Jobs</Button>
        </div>
      </MemoryRouter>
    );

    const activeBtn = screen.getByRole('button', { name: 'Apply Now' });
    await user.click(activeBtn);
    expect(handleClick).toHaveBeenCalledTimes(1);

    const disabledBtn = screen.getByRole('button', { name: 'Disabled Action' });
    expect(disabledBtn).toBeDisabled();
    await user.click(disabledBtn);
    expect(handleClick).toHaveBeenCalledTimes(1);

    const loadingBtn = screen.getByRole('button', { name: 'Submitting...' });
    expect(loadingBtn).toBeDisabled();
    expect(loadingBtn).toHaveAttribute('aria-busy', 'true');

    const link = screen.getByRole('link', { name: 'Browse Jobs' });
    expect(link).toHaveAttribute('href', '/jobs');
    expect(link.querySelector('button')).toBeNull();
  });

  it('toggles dark and light themes via ThemeContext and persists to localStorage', async () => {
    const user = userEvent.setup();

    const ThemeHarness = () => {
      const { theme, toggleTheme } = useTheme();
      return <ThemeToggle theme={theme} onToggleTheme={toggleTheme} />;
    };

    render(
      <ThemeProvider>
        <ThemeHarness />
      </ThemeProvider>
    );

    const initialTheme = document.documentElement.getAttribute('data-theme');
    const toggleBtn = screen.getByRole('button', { name: /switch to/i });
    await user.click(toggleBtn);

    const toggledTheme = document.documentElement.getAttribute('data-theme');
    expect(toggledTheme).not.toBe(initialTheme);
    expect(localStorage.getItem('hustlenest_theme')).toBe(toggledTheme);
  });
});
