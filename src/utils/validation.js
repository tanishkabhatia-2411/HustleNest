export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const isValidEmail = (value) =>
  typeof value === 'string' && EMAIL_REGEX.test(value.trim());

export const isSafeHttpUrl = (value) => {
  if (typeof value !== 'string' || !value.trim()) return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

export const isValidPhone = (value) => {
  if (typeof value !== 'string' || !value.trim()) return true;
  const trimmed = value.trim();
  if (!/^[+\d\s().-]+$/.test(trimmed)) return false;
  const digits = trimmed.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
};

export const getPasswordStrength = (password = '') => {
  const value = typeof password === 'string' ? password : '';
  if (!value) {
    return { score: 0, label: '', tone: 'muted', feedback: '' };
  }

  let score = 0;
  if (value.length >= 8) score += 1;
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score += 1;
  if (/\d/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value)) score += 1;

  if (value.length < 6) {
    return {
      score: 1,
      label: 'Too short',
      tone: 'error',
      feedback: 'Use at least 6 characters (8+ with uppercase, numbers, and symbols recommended).',
    };
  }
  if (score <= 1) {
    return {
      score: 1,
      label: 'Weak',
      tone: 'error',
      feedback: 'Add uppercase letters, numbers, or symbols to strengthen your password.',
    };
  }
  if (score === 2) {
    return {
      score: 2,
      label: 'Fair',
      tone: 'warning',
      feedback: 'Good start — adding numbers or special characters makes it stronger.',
    };
  }
  if (score === 3) {
    return {
      score: 3,
      label: 'Good',
      tone: 'primary',
      feedback: 'Solid password strength.',
    };
  }
  return {
    score: 4,
    label: 'Strong',
    tone: 'success',
    feedback: 'Strong password.',
  };
};

export const validateLoginForm = ({ email = '', password = '' } = {}) => {
  const errors = {};
  const trimmedEmail = String(email || '').trim();
  const trimmedPassword = String(password || '');

  if (!trimmedEmail) {
    errors.email = 'Email address is required.';
  } else if (!isValidEmail(trimmedEmail)) {
    errors.email = 'Enter a valid email address (e.g. name@example.com).';
  }

  if (!trimmedPassword.trim()) {
    errors.password = 'Password is required.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};

export const validateSignupForm = (signupData = {}) => {
  const errors = {};
  const name = String(signupData.name || '').trim();
  const email = String(signupData.email || '').trim();
  const password = String(signupData.password || '');
  const confirmPassword = String(signupData.confirmPassword || '');
  const country = String(signupData.country || '').trim();
  const searchLocation = String(signupData.searchLocation || '').trim();
  const specificCountry = String(signupData.specificCountry || '').trim();

  if (!name) {
    errors.name = 'Full Name is required.';
  } else if (name.length < 2) {
    errors.name = 'Full Name must be at least 2 characters.';
  }

  if (!email) {
    errors.email = 'Email address is required.';
  } else if (!isValidEmail(email)) {
    errors.email = 'Enter a valid email address.';
  }

  if (!password) {
    errors.password = 'Password is required.';
  } else if (password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }

  if (!confirmPassword) {
    errors.confirmPassword = 'Please confirm your password.';
  } else if (password !== confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  if (!country) {
    errors.country = 'Country selection is required.';
  }

  if (searchLocation === 'Specific country' && !specificCountry) {
    errors.specificCountry = 'Select a target country.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};

export const parseSkillsInput = (skillsInput) => {
  if (Array.isArray(skillsInput)) {
    return skillsInput.map((s) => String(s || '').trim()).filter(Boolean);
  }
  return String(skillsInput || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
};

export const validateProfileForm = (profileData = {}) => {
  const errors = {};
  const name = String(profileData.name || '').trim();
  const email = String(profileData.email || '').trim();
  const country = String(profileData.country || '').trim();
  const searchLocation = String(profileData.searchLocation || '').trim();
  const specificCountry = String(profileData.specificCountry || '').trim();
  const location = String(profileData.location || '').trim();
  const college = String(profileData.college || '').trim();
  const rawSkillsInput = String(profileData.skillsInput || '').trim();
  const parsedSkills = parseSkillsInput(rawSkillsInput);

  if (!name) {
    errors.name = 'Full Name is required.';
  } else if (name.length < 2) {
    errors.name = 'Full Name must be at least 2 characters.';
  }

  if (!email) {
    errors.email = 'Email address is required.';
  } else if (!isValidEmail(email)) {
    errors.email = 'Enter a valid email address.';
  }

  if (!country) {
    errors.country = 'Country of residence is required.';
  }

  if (!searchLocation) {
    errors.searchLocation = 'Preferred job search location is required.';
  } else if (searchLocation === 'Specific country' && !specificCountry) {
    errors.specificCountry = 'Please select a target country.';
  }

  if (location && location.length < 2) {
    errors.location = 'City / location must be at least 2 characters.';
  }

  if (college && college.length < 2) {
    errors.college = 'College / University name must be at least 2 characters.';
  }

  if (rawSkillsInput && parsedSkills.length === 0) {
    errors.skillsInput = 'Enter valid comma-separated skills (e.g. React, Python, SQL).';
  } else if (parsedSkills.some((skill) => skill.length > 40)) {
    errors.skillsInput = 'Each skill must be 40 characters or fewer.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    skills: parsedSkills,
  };
};

export const validateCVForm = (cvData = {}) => {
  const errors = {};

  const fullName = String(cvData.fullName || '').trim();
  const email = String(cvData.email || '').trim();
  const phone = String(cvData.phone || '').trim();
  const linkedin = String(cvData.linkedin || '').trim();
  const github = String(cvData.github || '').trim();
  const portfolio = String(cvData.portfolio || '').trim();
  const summary = String(cvData.summary || '').trim();

  if (!fullName) {
    errors.fullName = 'Full Name is required.';
  } else if (fullName.length < 2) {
    errors.fullName = 'Full Name must be at least 2 characters.';
  }

  if (!email) {
    errors.email = 'Email address is required.';
  } else if (!isValidEmail(email)) {
    errors.email = 'Enter a valid email address.';
  }

  if (phone && !isValidPhone(phone)) {
    errors.phone = 'Enter a valid phone number (7–15 digits).';
  }

  if (linkedin && !isSafeHttpUrl(linkedin)) {
    errors.linkedin = 'Enter a valid LinkedIn URL starting with http:// or https://.';
  }

  if (github && !isSafeHttpUrl(github)) {
    errors.github = 'Enter a valid GitHub URL starting with http:// or https://.';
  }

  if (portfolio && !isSafeHttpUrl(portfolio)) {
    errors.portfolio = 'Enter a valid Portfolio URL starting with http:// or https://.';
  }

  if (summary.length > 1000) {
    errors.summary = 'Professional summary must be 1000 characters or fewer.';
  }

  // Education validation: first entry is required; additional entries validated if partially filled
  const education = Array.isArray(cvData.education) ? cvData.education : [];
  if (education.length === 0) {
    errors.education = 'Add at least one education entry.';
  } else {
    education.forEach((edu, index) => {
      const college = String(edu?.college || '').trim();
      const degree = String(edu?.degree || '').trim();
      const gradYear = String(edu?.gradYear || '').trim();
      const cgpa = String(edu?.cgpa || '').trim();
      const hasAnyValue = Boolean(college || degree || gradYear || cgpa);
      const isPrimary = index === 0;

      if (isPrimary || hasAnyValue) {
        if (!college) {
          errors[`edu_${edu.id}_college`] = 'College / University is required.';
        }
        if (!degree) {
          errors[`edu_${edu.id}_degree`] = 'Degree & Major is required.';
        }
      }
      if (gradYear && !/^(19\d{2}|20[0-4]\d)$/.test(gradYear)) {
        errors[`edu_${edu.id}_gradYear`] = 'Enter a valid 4-digit year (e.g. 2026).';
      }
    });
  }

  // Skills validation
  const skills = Array.isArray(cvData.skills) ? cvData.skills.filter((s) => String(s || '').trim()) : [];
  if (skills.length === 0) {
    errors.skills = 'Add at least one technical or soft skill.';
  }

  // Projects validation (required fields if any project details are entered)
  const projects = Array.isArray(cvData.projects) ? cvData.projects : [];
  projects.forEach((proj) => {
    const title = String(proj?.title || '').trim();
    const description = String(proj?.description || '').trim();
    const technologies = String(proj?.technologies || '').trim();
    const link = String(proj?.link || '').trim();
    const hasAnyValue = Boolean(title || description || technologies || link);

    if (hasAnyValue) {
      if (!title) {
        errors[`proj_${proj.id}_title`] = 'Project title is required when adding a project.';
      }
      if (!description) {
        errors[`proj_${proj.id}_description`] = 'Project description is required when adding a project.';
      } else if (description.length > 600) {
        errors[`proj_${proj.id}_description`] = 'Project description must be 600 characters or fewer.';
      }
      if (link && !isSafeHttpUrl(link)) {
        errors[`proj_${proj.id}_link`] = 'Project link must start with http:// or https://.';
      }
    }
  });

  // Certifications validation (optional; if issuer/date filled, name is required)
  const certifications = Array.isArray(cvData.certifications) ? cvData.certifications : [];
  certifications.forEach((cert) => {
    const name = String(cert?.name || '').trim();
    const issuer = String(cert?.issuer || '').trim();
    const date = String(cert?.date || '').trim();
    if ((issuer || date) && !name) {
      errors[`cert_${cert.id}_name`] = 'Certification name is required.';
    }
  });

  // Experience validation (optional for freshers; if any field is filled, require title & company)
  const experience = Array.isArray(cvData.experience) ? cvData.experience : [];
  experience.forEach((exp) => {
    const title = String(exp?.title || '').trim();
    const company = String(exp?.company || '').trim();
    const duration = String(exp?.duration || '').trim();
    const responsibilities = String(exp?.responsibilities || '').trim();
    const hasAnyValue = Boolean(title || company || duration || responsibilities);

    if (hasAnyValue) {
      if (!title) {
        errors[`exp_${exp.id}_title`] = 'Role title is required when adding experience.';
      }
      if (!company) {
        errors[`exp_${exp.id}_company`] = 'Company name is required when adding experience.';
      }
      if (responsibilities.length > 600) {
        errors[`exp_${exp.id}_responsibilities`] = 'Responsibilities must be 600 characters or fewer.';
      }
    }
  });

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};

export const validateJobForm = (jobForm = {}) => {
  const errors = {};

  const title = String(jobForm.title || '').trim();
  const company = String(jobForm.company || '').trim();
  const location = String(jobForm.location || '').trim();
  const country = String(jobForm.country || '').trim();
  const workMode = String(jobForm.workMode || '').trim();
  const type = String(jobForm.type || '').trim();
  const category = String(jobForm.category || '').trim();
  const status = String(jobForm.status || 'Active').trim();
  const salary = String(jobForm.salary || '').trim();
  const eligibility = String(jobForm.eligibility || '').trim();
  const description = String(jobForm.description || '').trim();
  const deadline = String(jobForm.deadline || '').trim();

  const skillsList = parseSkillsInput(
    Array.isArray(jobForm.skills) ? jobForm.skills : jobForm.skillsInput
  );

  if (!title) {
    errors.title = 'Job title is required.';
  } else if (title.length < 2) {
    errors.title = 'Job title must be at least 2 characters.';
  }

  if (!company) {
    errors.company = 'Company name is required.';
  } else if (company.length < 2) {
    errors.company = 'Company name must be at least 2 characters.';
  }

  if (!location) {
    errors.location = 'Location / city is required.';
  } else if (location.length < 2) {
    errors.location = 'Location / city must be at least 2 characters.';
  }

  if (!country) {
    errors.country = 'Country is required.';
  }

  if (!workMode) {
    errors.workMode = 'Work mode is required.';
  }

  if (!type) {
    errors.type = 'Job type is required.';
  }

  if (!category) {
    errors.category = 'Category is required.';
  }

  if (!['Active', 'Draft', 'Closed', 'Archived'].includes(status)) {
    errors.status = 'Select a valid job status.';
  }

  if (!salary) {
    errors.salary = 'Salary or stipend is required.';
  }

  if (skillsList.length === 0) {
    errors.skillsInput = 'Enter at least one required skill (comma-separated).';
  }

  if (!eligibility) {
    errors.eligibility = 'Eligibility or experience requirement is required.';
  } else if (eligibility.length < 5) {
    errors.eligibility = 'Eligibility details must be at least 5 characters.';
  }

  if (!description) {
    errors.description = 'Job description is required.';
  } else if (description.length < 15) {
    errors.description = 'Job description must be at least 15 characters.';
  } else if (description.length > 1500) {
    errors.description = 'Job description must be 1500 characters or fewer.';
  }

  if (deadline && !/^\d{4}-\d{2}-\d{2}$/.test(deadline)) {
    errors.deadline = 'Deadline must be in YYYY-MM-DD format.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    skills: skillsList,
  };
};

export const validateApplicationForm = (appForm = {}) => {
  const errors = {};
  const studentName = String(appForm.studentName || '').trim();
  const studentEmail = String(appForm.studentEmail || '').trim();
  const college = String(appForm.college || '').trim();
  const cgpa = String(appForm.cgpa || '').trim();
  const resumeUrl = String(appForm.resumeUrl || '').trim();
  const coverLetter = String(appForm.coverLetter || '').trim();

  if (!studentName) {
    errors.studentName = 'Full Name is required.';
  } else if (studentName.length < 2) {
    errors.studentName = 'Full Name must be at least 2 characters.';
  }

  if (!studentEmail) {
    errors.studentEmail = 'Email address is required.';
  } else if (!isValidEmail(studentEmail)) {
    errors.studentEmail = 'Enter a valid email address.';
  }

  if (!college) {
    errors.college = 'College / University is required.';
  } else if (college.length < 2) {
    errors.college = 'College / University must be at least 2 characters.';
  }

  if (cgpa) {
    const numericCgpa = Number(cgpa.replace('%', '').trim());
    if (!Number.isFinite(numericCgpa) || numericCgpa < 0 || numericCgpa > 100) {
      errors.cgpa = 'Enter a valid CGPA (0–10) or percentage (0–100).';
    }
  }

  if (resumeUrl && !isSafeHttpUrl(resumeUrl)) {
    errors.resumeUrl = 'Enter a valid link starting with http:// or https://.';
  }

  if (coverLetter.length > 1000) {
    errors.coverLetter = 'Cover letter must be 1000 characters or fewer.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};

export const focusFirstInvalidField = (formEl, errors = {}) => {
  if (!formEl || typeof formEl.querySelector !== 'function') return;
  const errorKeys = Object.keys(errors).filter((key) => Boolean(errors[key]));
  for (const key of errorKeys) {
    const byName = formEl.querySelector(`[name="${key}"]`);
    if (byName && typeof byName.focus === 'function') {
      byName.focus();
      return;
    }
    const byId = formEl.querySelector(`#${CSS?.escape ? CSS.escape(key) : key}`);
    if (byId && typeof byId.focus === 'function') {
      byId.focus();
      return;
    }
  }
  const firstInvalid = formEl.querySelector('[aria-invalid="true"]');
  if (firstInvalid && typeof firstInvalid.focus === 'function') {
    firstInvalid.focus();
  }
};
