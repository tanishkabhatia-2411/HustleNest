import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import userEvent from '@testing-library/user-event';
import { UserMenu } from '../../src/components/UserMenu.jsx';
import { Pagination } from '../../src/components/Pagination.jsx';

describe('UserMenu & Pagination', () => {
  it('opens and closes UserMenu on click, Escape, and outside mousedown', async () => {
    const user = userEvent.setup();
    const onLogout = jest.fn();

    render(
      <MemoryRouter>
        <div>
          <UserMenu
            user={{ isLogged: true, role: 'student', name: 'Alex Johnson', email: 'alex@hustlenest.io' }}
            onLogout={onLogout}
          />
          <button type="button">Outside Element</button>
        </div>
      </MemoryRouter>
    );

    const trigger = screen.getByRole('button', { name: /alex johnson/i });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    await user.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('menu')).toBeInTheDocument();

    // Escape closes and returns focus to trigger
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();

    // Re-open and close on outside click
    await user.click(trigger);
    expect(screen.getByRole('menu')).toBeInTheDocument();
    fireEvent.mouseDown(screen.getByRole('button', { name: 'Outside Element' }));
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('hides Pagination when <= 1 page and renders boundary/active controls cleanly when > 1 page', async () => {
    const user = userEvent.setup();
    const onPageChange = jest.fn();

    const { rerender } = render(
      <Pagination
        currentPage={1}
        totalPages={1}
        totalItems={10}
        startItem={1}
        endItem={10}
        onPageChange={onPageChange}
      />
    );
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();

    rerender(
      <Pagination
        currentPage={1}
        totalPages={3}
        totalItems={30}
        startItem={1}
        endItem={12}
        onPageChange={onPageChange}
      />
    );

    expect(screen.getByRole('button', { name: /previous/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /next/i })).not.toBeDisabled();
    expect(screen.getByRole('button', { name: 'Page 1' })).toHaveAttribute('aria-current', 'page');

    await user.click(screen.getByRole('button', { name: 'Page 2' }));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });
});
