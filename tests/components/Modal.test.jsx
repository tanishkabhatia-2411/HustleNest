import React, { useState } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Modal } from '../../src/components/Modal.jsx';

describe('Modal', () => {
  it('opens with accessible dialog attributes, blocks closing on inside clicks, closes on Escape/backdrop, and restores focus', async () => {
    const user = userEvent.setup();

    const ModalHarness = () => {
      const [open, setOpen] = useState(false);
      return (
        <div id="root">
          <button type="button" onClick={() => setOpen(true)}>
            Open Dialog
          </button>
          <Modal
            isOpen={open}
            onClose={() => setOpen(false)}
            ariaLabelledBy="modal-title"
          >
            <h2 id="modal-title">Confirm Action</h2>
            <button type="button" onClick={() => setOpen(false)}>
              Confirm
            </button>
          </Modal>
        </div>
      );
    };

    render(<ModalHarness />);

    const trigger = screen.getByRole('button', { name: 'Open Dialog' });
    await user.click(trigger);

    const dialog = screen.getByRole('dialog', { name: 'Confirm Action' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');

    // Clicking inside dialog title should NOT close the modal
    await user.click(screen.getByText('Confirm Action'));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    // Escape closes modal and restores focus to trigger
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(trigger).toHaveFocus();
    });

    // Re-open and close via backdrop click
    await user.click(trigger);
    const overlay = screen.getByRole('dialog').parentElement;
    await user.click(overlay);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
