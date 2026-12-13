export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

  const skillsList = Array.isArray(jobForm.skills)
    ? jobForm.skills.map((s) => String(s || '').trim()).filter(Boolean)
    : String(jobForm.skillsInput || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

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
