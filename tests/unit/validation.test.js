import {
  EMAIL_REGEX,
  isValidEmail,
  isSafeHttpUrl,
  isValidPhone,
  getPasswordStrength,
  validateLoginForm,
  validateSignupForm,
  validateProfileForm,
  validateCVForm,
  validateJobForm,
  validateApplicationForm,
} from '../../src/utils/validation.js';

describe('validation.js', () => {
  describe('isValidEmail & EMAIL_REGEX', () => {
    it('accepts properly formatted emails including whitespace-padded valid input', () => {
      expect(EMAIL_REGEX.test('alex@hustlenest.io')).toBe(true);
      expect(isValidEmail('candidate.name+2026@university.edu.in')).toBe(true);
      expect(isValidEmail('  alex@example.com  ')).toBe(true);
    });

    it('rejects missing, malformed, or non-string emails', () => {
      expect(isValidEmail('')).toBe(false);
      expect(isValidEmail('invalid-email')).toBe(false);
      expect(isValidEmail('missing@domain')).toBe(false);
      expect(isValidEmail('user name@example.com')).toBe(false);
      expect(isValidEmail(null)).toBe(false);
      expect(isValidEmail(12345)).toBe(false);
    });
  });

  describe('isValidPhone', () => {
    it('allows empty optional phone values and valid 7–15 digit phone numbers', () => {
      expect(isValidPhone('')).toBe(true);
      expect(isValidPhone('   ')).toBe(true);
      expect(isValidPhone('+91 98765-43210')).toBe(true);
      expect(isValidPhone('(415) 555-0199')).toBe(true);
    });

    it('rejects too-short, too-long, or alphabetic phone numbers', () => {
      expect(isValidPhone('12345')).toBe(false);
      expect(isValidPhone('+1234567890123456')).toBe(false);
      expect(isValidPhone('98765abc12')).toBe(false);
    });
  });

  describe('isSafeHttpUrl', () => {
    it('accepts http and https URLs', () => {
      expect(isSafeHttpUrl('https://github.com/hustlenest')).toBe(true);
      expect(isSafeHttpUrl('http://localhost:3000/portfolio')).toBe(true);
    });

    it('rejects javascript:, data:, ftp:, malformed, or blank URLs', () => {
      expect(isSafeHttpUrl('javascript:alert(1)')).toBe(false);
      expect(isSafeHttpUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
      expect(isSafeHttpUrl('ftp://files.example.com/cv.pdf')).toBe(false);
      expect(isSafeHttpUrl('not-a-url')).toBe(false);
      expect(isSafeHttpUrl('')).toBe(false);
    });
  });

  describe('getPasswordStrength', () => {
    it('classifies empty, too-short, weak, fair, good, and strong passwords', () => {
      expect(getPasswordStrength('')).toEqual({ score: 0, label: '', tone: 'muted', feedback: '' });
      expect(getPasswordStrength('abc')).toMatchObject({ score: 1, label: 'Too short', tone: 'error' });
      expect(getPasswordStrength('lowercase')).toMatchObject({ score: 1, label: 'Weak', tone: 'error' });
      expect(getPasswordStrength('Abcdabcd')).toMatchObject({ score: 2, label: 'Fair', tone: 'warning' });
      expect(getPasswordStrength('Abcd1234')).toMatchObject({ score: 3, label: 'Good', tone: 'primary' });
      expect(getPasswordStrength('Abcd1234!')).toMatchObject({ score: 4, label: 'Strong', tone: 'success' });
    });
  });

  describe('validateLoginForm', () => {
    it('requires valid email and non-empty password', () => {
      const emptyResult = validateLoginForm({ email: '', password: '' });
      expect(emptyResult.isValid).toBe(false);
      expect(emptyResult.errors.email).toMatch(/required/i);
      expect(emptyResult.errors.password).toMatch(/required/i);

      const badEmail = validateLoginForm({ email: 'bad@email', password: 'secret' });
      expect(badEmail.isValid).toBe(false);
      expect(badEmail.errors.email).toMatch(/valid email/i);

      const ok = validateLoginForm({ email: 'alex@hustlenest.io', password: 'secret' });
      expect(ok).toEqual({ isValid: true, errors: {} });
    });
  });

  describe('validateSignupForm', () => {
    it('validates required fields, password match, and specific country rules', () => {
      const invalid = validateSignupForm({
        name: 'A',
        email: 'bad',
        password: '123',
        confirmPassword: '456',
        country: '',
        searchLocation: 'Specific country',
        specificCountry: '',
      });
      expect(invalid.isValid).toBe(false);
      expect(invalid.errors.name).toMatch(/at least 2/i);
      expect(invalid.errors.email).toMatch(/valid email/i);
      expect(invalid.errors.password).toMatch(/at least 6/i);
      expect(invalid.errors.confirmPassword).toMatch(/do not match/i);
      expect(invalid.errors.country).toMatch(/required/i);
      expect(invalid.errors.specificCountry).toMatch(/target country/i);

      const valid = validateSignupForm({
        name: 'Alex Johnson',
        email: 'alex@hustlenest.io',
        password: 'Password1!',
        confirmPassword: 'Password1!',
        country: 'India',
        searchLocation: 'Worldwide',
      });
      expect(valid).toEqual({ isValid: true, errors: {} });
    });
  });

  describe('validateProfileForm', () => {
    it('validates profile fields and parses comma-separated skills safely', () => {
      const invalid = validateProfileForm({
        name: '',
        email: 'wrong',
        country: '',
        searchLocation: 'Specific country',
        specificCountry: '',
        location: 'A',
        college: 'B',
        skillsInput: 'React, , ' + 'x'.repeat(45),
      });
      expect(invalid.isValid).toBe(false);
      expect(invalid.errors.name).toBeDefined();
      expect(invalid.errors.email).toBeDefined();
      expect(invalid.errors.country).toBeDefined();
      expect(invalid.errors.specificCountry).toBeDefined();
      expect(invalid.errors.location).toBeDefined();
      expect(invalid.errors.college).toBeDefined();
      expect(invalid.errors.skillsInput).toMatch(/40 characters/i);

      const valid = validateProfileForm({
        name: 'Priya Sharma',
        email: 'priya@example.com',
        country: 'India',
        searchLocation: 'My country',
        location: 'Chandigarh',
        college: 'PEC Chandigarh',
        skillsInput: 'Java, Spring Boot, React',
      });
      expect(valid.isValid).toBe(true);
      expect(valid.skills).toEqual(['Java', 'Spring Boot', 'React']);
    });
  });

  describe('validateCVForm', () => {
    it('validates personal fields, safe URLs, education, skills, and partially filled optional sections', () => {
      const invalid = validateCVForm({
        fullName: '',
        email: 'not-email',
        phone: '123',
        linkedin: 'javascript:alert(1)',
        github: 'ftp://github.com/u',
        portfolio: 'invalid',
        summary: 'a'.repeat(1001),
        education: [{ id: 'e1', college: '', degree: '', gradYear: '1899' }],
        skills: [],
        projects: [{ id: 'p1', title: '', description: '', link: 'javascript:void(0)' }],
        certifications: [{ id: 'c1', name: '', issuer: 'AWS', date: '2026' }],
        experience: [{ id: 'x1', title: '', company: '', duration: '6m', responsibilities: 'b'.repeat(601) }],
      });
      expect(invalid.isValid).toBe(false);
      expect(invalid.errors.fullName).toBeDefined();
      expect(invalid.errors.email).toBeDefined();
      expect(invalid.errors.phone).toBeDefined();
      expect(invalid.errors.linkedin).toBeDefined();
      expect(invalid.errors.github).toBeDefined();
      expect(invalid.errors.portfolio).toBeDefined();
      expect(invalid.errors.summary).toBeDefined();
      expect(invalid.errors.edu_e1_college).toBeDefined();
      expect(invalid.errors.edu_e1_degree).toBeDefined();
      expect(invalid.errors.edu_e1_gradYear).toBeDefined();
      expect(invalid.errors.skills).toBeDefined();
      expect(invalid.errors.proj_p1_title).toBeDefined();
      expect(invalid.errors.proj_p1_description).toBeDefined();
      expect(invalid.errors.proj_p1_link).toBeDefined();
      expect(invalid.errors.cert_c1_name).toBeDefined();
      expect(invalid.errors.exp_x1_title).toBeDefined();
      expect(invalid.errors.exp_x1_company).toBeDefined();
      expect(invalid.errors.exp_x1_responsibilities).toBeDefined();

      const valid = validateCVForm({
        fullName: 'Alex Johnson',
        email: 'alex@example.com',
        phone: '+91 9876543210',
        linkedin: 'https://linkedin.com/in/alex',
        github: 'https://github.com/alex',
        portfolio: 'https://alex.dev',
        summary: 'Final year CS undergraduate.',
        education: [{ id: 'e1', college: 'NIT', degree: 'B.Tech CSE', gradYear: '2026' }],
        skills: ['JavaScript', 'React'],
        projects: [{ id: 'p1', title: '', description: '' }],
        certifications: [],
        experience: [],
      });
      expect(valid).toEqual({ isValid: true, errors: {} });
    });
  });

  describe('validateJobForm & validateApplicationForm', () => {
    it('validates recruiter job creation/edit fields including status and deadline format', () => {
      const invalidJob = validateJobForm({
        title: 'A',
        company: '',
        location: '',
        country: '',
        workMode: '',
        type: '',
        category: '',
        status: 'InvalidStatus',
        salary: '',
        skillsInput: '',
        eligibility: 'BTech',
        description: 'Too short',
        deadline: '13/12/2026',
      });
      expect(invalidJob.isValid).toBe(false);
      expect(invalidJob.errors.status).toBeDefined();
      expect(invalidJob.errors.deadline).toMatch(/YYYY-MM-DD/);

      const validJob = validateJobForm({
        title: 'Software Engineer Intern',
        company: 'TechCorp',
        location: 'Chandigarh, India',
        country: 'India',
        workMode: 'Remote',
        type: 'Internship',
        category: 'Engineering',
        status: 'Active',
        salary: '25,000 INR/month',
        skillsInput: 'Java, Spring Boot',
        eligibility: 'B.Tech CSE 2026 batch',
        description: 'Build reliable backend REST APIs and automated tests with our engineering team.',
        deadline: '2026-12-31',
      });
      expect(validJob.isValid).toBe(true);
      expect(validJob.skills).toEqual(['Java', 'Spring Boot']);
    });

    it('validates application form CGPA bounds and safe external resume URL', () => {
      const badApp = validateApplicationForm({
        studentName: '',
        studentEmail: 'bad',
        college: '',
        cgpa: '150',
        resumeUrl: 'javascript:alert(1)',
        coverLetter: 'x'.repeat(1001),
      });
      expect(badApp.isValid).toBe(false);
      expect(badApp.errors.cgpa).toBeDefined();
      expect(badApp.errors.resumeUrl).toBeDefined();
      expect(badApp.errors.coverLetter).toBeDefined();

      const okApp = validateApplicationForm({
        studentName: 'Alex Johnson',
        studentEmail: 'alex@hustlenest.io',
        college: 'NIT',
        cgpa: '8.7',
        resumeUrl: 'https://example.com/cv.pdf',
        coverLetter: 'Excited to apply.',
      });
      expect(okApp).toEqual({ isValid: true, errors: {} });
    });
  });
});
