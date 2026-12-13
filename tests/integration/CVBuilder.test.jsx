import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GenerateCV } from '../../src/pages/GenerateCV.jsx';
import { AuthProvider } from '../../src/context/AuthContext.jsx';

const mockSavePdf = jest.fn();

jest.mock('jspdf', () => ({
  jsPDF: jest.fn(() => ({
    internal: { pageSize: { getWidth: () => 210, getHeight: () => 297 } },
    setFont: jest.fn(),
    setFontSize: jest.fn(),
    setTextColor: jest.fn(),
    text: jest.fn(),
    setDrawColor: jest.fn(),
    setLineWidth: jest.fn(),
    line: jest.fn(),
    splitTextToSize: jest.fn((txt) => [String(txt || '')]),
    addPage: jest.fn(),
    save: mockSavePdf,
  })),
}));

describe('CV Builder Integration', () => {
  beforeEach(() => {
    mockSavePdf.mockClear();
  });

  it('updates live CVPreview while typing, preserves draft on validation errors, saves, and triggers mocked PDF download', async () => {
    const user = userEvent.setup();
    localStorage.setItem(
      'hustlenest_user',
      JSON.stringify({
        id: 'stu_cv',
        isLogged: true,
        role: 'student',
        name: '',
        email: '',
      })
    );

    render(
      <AuthProvider>
        <GenerateCV />
      </AuthProvider>
    );

    // Open form editor
    await user.click(screen.getByRole('button', { name: /Start Creating My CV/i }));

    const fullNameInput = screen.getByLabelText(/Full Name/i);
    await user.type(fullNameInput, 'Aarav Mehta');

    // Live preview updates immediately as user types
    expect(screen.getByRole('heading', { level: 1, name: 'Aarav Mehta' })).toBeInTheDocument();

    // Fill invalid email & unsafe URL -> validation error preserves typed draft
    await user.type(screen.getByLabelText(/Email Address/i), 'bad-email');
    await user.type(screen.getByLabelText(/LinkedIn/i), 'javascript:alert(1)');
    await user.click(screen.getByRole('button', { name: /Save My Candidate CV/i }));

    expect(screen.getByText(/Enter a valid email address/i)).toBeInTheDocument();
    expect(screen.getByText(/Enter a valid LinkedIn URL/i)).toBeInTheDocument();
    expect(fullNameInput).toHaveValue('Aarav Mehta');

    // Fix required fields & save
    const emailInput = screen.getByLabelText(/Email Address/i);
    await user.clear(emailInput);
    await user.type(emailInput, 'aarav@example.com');

    const linkedinInput = screen.getByLabelText(/LinkedIn/i);
    await user.clear(linkedinInput);
    await user.type(linkedinInput, 'https://linkedin.com/in/aarav');

    await user.type(screen.getByLabelText(/College \/ University/i), 'PEC Chandigarh');
    await user.type(screen.getByLabelText(/Degree & Major/i), 'B.Tech CSE');
    await user.type(screen.getByLabelText(/Add a technical or soft skill/i), 'React');
    await user.click(screen.getByRole('button', { name: /^Add Skill$/i }));

    await user.click(screen.getByRole('button', { name: /Save My Candidate CV/i }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Download CV as PDF/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Download CV as PDF/i }));
    await waitFor(() => {
      expect(mockSavePdf).toHaveBeenCalledTimes(1);
    });
  }, 15000);
});
