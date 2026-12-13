import React, { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  TextInput,
  EmailInput,
  SelectInput,
  TextArea,
  SubmitButton,
} from '../../src/components/forms/FormComponents.jsx';

describe('FormComponents', () => {
  it('renders accessible TextInput with error state, hint, and password visibility toggle', async () => {
    const user = userEvent.setup();
    render(
      <TextInput
        label="Password"
        name="password"
        type="password"
        value="secret123"
        onChange={() => {}}
        showPasswordToggle
        required
        hint="At least 6 characters"
        error="Password is weak"
      />
    );

    const input = screen.getByLabelText(/password/i, { selector: 'input' });
    expect(input).toHaveAttribute('type', 'password');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('aria-describedby', 'password-hint password-error');
    expect(screen.getByRole('alert')).toHaveTextContent('Password is weak');

    const toggleBtn = screen.getByRole('button', { name: /show password/i });
    await user.click(toggleBtn);
    expect(input).toHaveAttribute('type', 'text');
    expect(screen.getByRole('button', { name: /hide password/i })).toHaveAttribute('aria-pressed', 'true');
  });

  it('renders EmailInput, SelectInput, TextArea character counter, and SubmitButton loading state', async () => {
    const user = userEvent.setup();

    const ControlledBio = () => {
      const [bio, setBio] = useState('Hello');
      return (
        <form>
          <EmailInput name="email" value="alex@example.com" onChange={() => {}} required />
          <SelectInput
            label="Country"
            name="country"
            value="India"
            onChange={() => {}}
            options={['India', 'Germany']}
            required
          />
          <TextArea
            label="Summary"
            name="summary"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            maxLength={50}
            showCount
          />
          <SubmitButton label="Save Profile" loadingLabel="Saving..." isLoading />
        </form>
      );
    };

    render(<ControlledBio />);

    expect(screen.getByLabelText(/email address/i)).toHaveValue('alex@example.com');
    expect(screen.getByLabelText(/country/i)).toHaveValue('India');
    expect(screen.getByText('5 / 50')).toBeInTheDocument();

    const textarea = screen.getByLabelText(/summary/i);
    await user.type(textarea, ' World');
    expect(screen.getByText('11 / 50')).toBeInTheDocument();

    const submitBtn = screen.getByRole('button', { name: /saving/i });
    expect(submitBtn).toBeDisabled();
    expect(submitBtn).toHaveAttribute('aria-busy', 'true');
  });
});
