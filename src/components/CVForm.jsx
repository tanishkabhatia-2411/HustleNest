import React, { useState, useRef } from 'react';
import Button from './Button';
import {
  EmailInput,
  FormError,
  SelectInput,
  SubmitButton,
  TextArea,
  TextInput,
} from './forms/FormComponents';
import { COUNTRIES } from '../pages/Login';
import { createDefaultCVData } from '../utils/cvDefaults';
import { focusFirstInvalidField, validateCVForm } from '../utils/validation';

export const CVForm = ({ initialData, value, onChange, onSave, onCancel }) => {
  const [internalData, setInternalData] = useState(() => createDefaultCVData(initialData));
  const formData = value ?? internalData;
  const formRef = useRef(null);

  const [errors, setErrors] = useState({});
  const [skillInputError, setSkillInputError] = useState('');
  const [formBannerError, setFormBannerError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const clearError = (key) => {
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: '' }));
    }
    if (formBannerError) setFormBannerError('');
  };

  const updateFormData = (updater) => {
    const nextData = typeof updater === 'function' ? updater(formData) : updater;
    if (value === undefined) {
      setInternalData(nextData);
    }
    if (onChange) {
      onChange(nextData);
    }
  };

  const handleTextChange = (e) => {
    const { name, value: fieldValue } = e.target;
    updateFormData((prev) => ({ ...prev, [name]: fieldValue }));
    clearError(name);
  };

  // Education Handlers
  const handleAddEducation = () => {
    updateFormData((prev) => ({
      ...prev,
      education: [
        ...prev.education,
        { id: `edu-${Date.now()}`, college: '', degree: '', gradYear: '', cgpa: '' },
      ],
    }));
    clearError('education');
  };

  const handleRemoveEducation = (id) => {
    updateFormData((prev) => ({
      ...prev,
      education: prev.education.filter((item) => item.id !== id),
    }));
  };

  const handleEducationChange = (id, field, fieldValue) => {
    updateFormData((prev) => ({
      ...prev,
      education: prev.education.map((item) => (item.id === id ? { ...item, [field]: fieldValue } : item)),
    }));
    clearError(`edu_${id}_${field}`);
  };

  // Skill Chip Handlers
  const handleAddSkill = () => {
    const skillName = String(formData.newSkillInput || '').trim();
    if (!skillName) {
      setSkillInputError('Enter a skill name before clicking Add Skill.');
      return;
    }
    if (skillName.length > 40) {
      setSkillInputError('Skill name must be 40 characters or fewer.');
      return;
    }
    if (formData.skills.some((s) => s.toLowerCase() === skillName.toLowerCase())) {
      setSkillInputError(`"${skillName}" is already in your skills list.`);
      return;
    }

    setSkillInputError('');
    clearError('skills');
    updateFormData((prev) => ({
      ...prev,
      skills: [...prev.skills, skillName],
      newSkillInput: '',
    }));
  };

  const handleRemoveSkill = (skillToRemove) => {
    updateFormData((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s !== skillToRemove),
    }));
  };

  // Project Handlers
  const handleAddProject = () => {
    updateFormData((prev) => ({
      ...prev,
      projects: [
        ...prev.projects,
        { id: `proj-${Date.now()}`, title: '', description: '', technologies: '', link: '' },
      ],
    }));
  };

  const handleRemoveProject = (id) => {
    updateFormData((prev) => ({
      ...prev,
      projects: prev.projects.filter((item) => item.id !== id),
    }));
  };

  const handleProjectChange = (id, field, fieldValue) => {
    updateFormData((prev) => ({
      ...prev,
      projects: prev.projects.map((item) => (item.id === id ? { ...item, [field]: fieldValue } : item)),
    }));
    clearError(`proj_${id}_${field}`);
  };

  // Certification Handlers
  const handleAddCertification = () => {
    updateFormData((prev) => ({
      ...prev,
      certifications: [
        ...prev.certifications,
        { id: `cert-${Date.now()}`, name: '', issuer: '', date: '' },
      ],
    }));
  };

  const handleRemoveCertification = (id) => {
    updateFormData((prev) => ({
      ...prev,
      certifications: prev.certifications.filter((item) => item.id !== id),
    }));
  };

  const handleCertificationChange = (id, field, fieldValue) => {
    updateFormData((prev) => ({
      ...prev,
      certifications: prev.certifications.map((item) => (item.id === id ? { ...item, [field]: fieldValue } : item)),
    }));
    clearError(`cert_${id}_${field}`);
  };

  // Work Experience Handlers
  const handleAddExperience = () => {
    updateFormData((prev) => ({
      ...prev,
      experience: [
        ...prev.experience,
        { id: `exp-${Date.now()}`, title: '', company: '', duration: '', responsibilities: '' },
      ],
    }));
  };

  const handleRemoveExperience = (id) => {
    updateFormData((prev) => ({
      ...prev,
      experience: prev.experience.filter((item) => item.id !== id),
    }));
  };

  const handleExperienceChange = (id, field, fieldValue) => {
    updateFormData((prev) => ({
      ...prev,
      experience: prev.experience.map((item) => (item.id === id ? { ...item, [field]: fieldValue } : item)),
    }));
    clearError(`exp_${id}_${field}`);
  };

  // Frontend Summary Generator (uses entered data only)
  const handleGenerateSummary = () => {
    const role = formData.targetRole || 'Software Development';
    const skillsList = formData.skills.length > 0 ? formData.skills.slice(0, 5).join(', ') : '';
    const edu = formData.education[0]?.degree || '';

    let generated = '';
    if (edu && skillsList) {
      generated = `${edu} candidate with hands-on experience in ${skillsList}. Passionate about ${role} and eager to contribute to impactful projects in a collaborative environment.`;
    } else if (skillsList) {
      generated = `Motivated candidate with skills in ${skillsList}, seeking opportunities in ${role}. Committed to delivering quality work and continuous learning.`;
    } else if (edu) {
      generated = `${edu} graduate with a strong academic foundation, aspiring to build a career in ${role}. Quick learner with a passion for technology and problem solving.`;
    } else {
      generated = `Ambitious ${role} candidate eager to apply academic knowledge to real-world challenges. Passionate about building impactful software and contributing to global technology teams.`;
    }

    updateFormData((prev) => ({ ...prev, summary: generated }));
    clearError('summary');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isSaving) return;

    const validation = validateCVForm(formData);
    if (!validation.isValid) {
      setErrors(validation.errors);
      setFormBannerError('Please fix the highlighted fields below before saving your resume.');
      focusFirstInvalidField(formRef.current, validation.errors);
      return;
    }

    setErrors({});
    setFormBannerError('');
    setIsSaving(true);
    const result = onSave(formData);
    setIsSaving(false);
    if (result && result.success === false) {
      setFormBannerError(result.message || 'Could not save your resume. Please try again.');
    }
  };

  return (
    <form ref={formRef} noValidate onSubmit={handleSubmit} className="cv-form-wrapper">
      {formBannerError && (
        <div
          role="alert"
          style={{
            backgroundColor: 'var(--status-error-bg)',
            color: 'var(--status-error-text)',
            padding: '0.85rem 1.25rem',
            borderRadius: 'var(--radius-md)',
            marginBottom: '1.5rem',
            fontWeight: 600,
            border: '1px solid var(--status-error-text)',
          }}
        >
          {formBannerError}
        </div>
      )}

      {/* SECTION A — PERSONAL INFORMATION */}
      <div className="details-card">
        <h3>Section A — Personal Information</h3>

        <div className="cv-grid-2">
          <TextInput
            id="cv-fullName"
            name="fullName"
            label="Full Name"
            value={formData.fullName}
            onChange={handleTextChange}
            placeholder="e.g. Alex Johnson"
            error={errors.fullName}
            required
          />
          <EmailInput
            id="cv-email"
            name="email"
            label="Email Address"
            value={formData.email}
            onChange={handleTextChange}
            placeholder="alex.j@university.edu"
            error={errors.email}
            required
          />
        </div>

        <div className="cv-grid-3">
          <TextInput
            id="cv-phone"
            name="phone"
            label="Phone Number"
            value={formData.phone}
            onChange={handleTextChange}
            placeholder="+91 98765 43210"
            error={errors.phone}
          />
          <SelectInput
            id="cv-country"
            name="country"
            label="Country"
            value={formData.country}
            onChange={handleTextChange}
            options={COUNTRIES}
          />
          <TextInput
            id="cv-city"
            name="city"
            label="City / Location"
            value={formData.city}
            onChange={handleTextChange}
            placeholder="e.g. Bengaluru"
          />
        </div>

        <TextInput
          id="cv-title"
          name="title"
          label="Professional Title / Role Headline"
          value={formData.title}
          onChange={handleTextChange}
          placeholder="e.g. Frontend Developer or Computer Science Graduate"
        />

        <div className="cv-grid-3">
          <TextInput
            id="cv-linkedin"
            name="linkedin"
            type="url"
            label="LinkedIn URL"
            value={formData.linkedin}
            onChange={handleTextChange}
            placeholder="https://linkedin.com/in/alex"
            error={errors.linkedin}
          />
          <TextInput
            id="cv-github"
            name="github"
            type="url"
            label="GitHub URL"
            value={formData.github}
            onChange={handleTextChange}
            placeholder="https://github.com/alex"
            error={errors.github}
          />
          <TextInput
            id="cv-portfolio"
            name="portfolio"
            type="url"
            label="Portfolio URL"
            value={formData.portfolio}
            onChange={handleTextChange}
            placeholder="https://alexportfolio.dev"
            error={errors.portfolio}
          />
        </div>
      </div>

      {/* SECTION B — CAREER PREFERENCES */}
      <div className="details-card">
        <h3>Section B — Career Preferences</h3>
        <div className="cv-grid-2">
          <SelectInput
            id="cv-targetRole"
            name="targetRole"
            label="Target Job Category / Role"
            value={formData.targetRole}
            onChange={handleTextChange}
            options={[
              'Software Developer',
              'Frontend Developer',
              'Backend Developer',
              'Full Stack Developer',
              'Data Analyst',
              'Data Scientist',
              'UI/UX Designer',
              'Product Manager',
              'DevOps Engineer',
              'Mobile Developer',
              'Other',
            ]}
          />

          <SelectInput
            id="cv-workMode"
            name="workMode"
            label="Preferred Work Mode"
            value={formData.workMode}
            onChange={handleTextChange}
            options={[
              { value: 'Any', label: 'Any Work Mode' },
              { value: 'Remote / Work from Home', label: 'Remote / Work from Home' },
              { value: 'Office', label: 'Office / On-site' },
              { value: 'Hybrid', label: 'Hybrid' },
            ]}
          />
        </div>

        <div className="cv-grid-2">
          <SelectInput
            id="cv-searchLocation"
            name="searchLocation"
            label="Preferred Job Location"
            value={formData.searchLocation}
            onChange={handleTextChange}
            options={[
              { value: 'Worldwide', label: 'Worldwide / Global' },
              { value: 'My country', label: `My Country (${formData.country})` },
              { value: 'Specific country', label: 'Specific Country' },
            ]}
          />

          <SelectInput
            id="cv-employmentType"
            name="employmentType"
            label="Employment Type"
            value={formData.employmentType}
            onChange={handleTextChange}
            options={['Full-time', 'Internship', 'Part-time', 'Contract']}
          />
        </div>
      </div>

      {/* SECTION C — EDUCATION */}
      <div className="details-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <h3 style={{ margin: 0, borderBottom: 'none', paddingBottom: 0 }}>Section C — Education</h3>
          <Button variant="outline" size="sm" type="button" onClick={handleAddEducation}>
            + Add Education
          </Button>
        </div>
        {errors.education && <FormError message={errors.education} />}

        {formData.education.map((edu, idx) => (
          <div
            key={edu.id}
            style={{
              padding: '1.25rem',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-md)',
              marginBottom: '1rem',
              backgroundColor: 'var(--bg-surface-secondary)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--primary-color)' }}>
                Education Entry #{idx + 1}
              </span>
              {formData.education.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleRemoveEducation(edu.id)}
                  style={{ color: 'var(--status-error-text)', fontSize: '0.85rem', fontWeight: 600, background: 'none', border: 'none', cursor: 'pointer' }}
                >
                  Remove ✕
                </button>
              )}
            </div>

            <TextInput
              id={`edu_${edu.id}_college`}
              name={`edu_${edu.id}_college`}
              label="College / University"
              value={edu.college}
              onChange={(e) => handleEducationChange(edu.id, 'college', e.target.value)}
              placeholder="e.g. Stanford University or NIT Warangal"
              error={errors[`edu_${edu.id}_college`]}
              required={idx === 0}
            />

            <div className="cv-grid-2-1-1">
              <TextInput
                id={`edu_${edu.id}_degree`}
                name={`edu_${edu.id}_degree`}
                label="Degree & Major"
                value={edu.degree}
                onChange={(e) => handleEducationChange(edu.id, 'degree', e.target.value)}
                placeholder="e.g. B.Tech in Computer Science"
                error={errors[`edu_${edu.id}_degree`]}
                required={idx === 0}
              />

              <TextInput
                id={`edu_${edu.id}_gradYear`}
                name={`edu_${edu.id}_gradYear`}
                label="Graduation Year"
                value={edu.gradYear}
                onChange={(e) => handleEducationChange(edu.id, 'gradYear', e.target.value)}
                placeholder="e.g. 2026"
                error={errors[`edu_${edu.id}_gradYear`]}
              />

              <TextInput
                id={`edu_${edu.id}_cgpa`}
                name={`edu_${edu.id}_cgpa`}
                label="CGPA / %"
                value={edu.cgpa}
                onChange={(e) => handleEducationChange(edu.id, 'cgpa', e.target.value)}
                placeholder="e.g. 8.4"
              />
            </div>
          </div>
        ))}
      </div>

      {/* SECTION D — SKILLS */}
      <div className="details-card">
        <h3>
          Section D — Technical &amp; Soft Skills{' '}
          <span style={{ color: 'var(--status-error-text)' }} aria-hidden="true">*</span>
        </h3>
        <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
          Add your own languages, frameworks, tools, or soft skills. Press Enter or click Add Skill.
        </p>

        <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '0.6rem', flexWrap: 'wrap', alignItems: 'flex-start' }}>
          <input
            id="cv-newSkillInput"
            type="text"
            aria-label="Add a technical or soft skill"
            className={`form-input${skillInputError || errors.skills ? ' form-input-error' : ''}`}
            style={{ flex: 1, minWidth: '160px' }}
            value={formData.newSkillInput}
            onChange={(e) => {
              setSkillInputError('');
              updateFormData((prev) => ({ ...prev, newSkillInput: e.target.value }));
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddSkill();
              }
            }}
            placeholder="Type a skill (e.g. React, Python, SQL) and press Add or Enter"
          />
          <Button variant="primary" size="md" type="button" onClick={handleAddSkill}>
            Add Skill
          </Button>
        </div>

        {(skillInputError || errors.skills) && (
          <div style={{ marginBottom: '0.85rem' }}>
            <FormError message={skillInputError || errors.skills} />
          </div>
        )}

        {formData.skills.length === 0 && (
          <p style={{ fontSize: '0.85rem', color: 'var(--text-light)', fontStyle: 'italic' }}>
            No skills added yet. Add at least one skill above.
          </p>
        )}

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          {formData.skills.map((skill, i) => (
            <span
              key={i}
              className="skill-chip"
              style={{
                fontSize: '0.88rem',
                padding: '0.35rem 0.75rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
              }}
            >
              {skill}
              <button
                type="button"
                aria-label={`Remove skill ${skill}`}
                onClick={() => handleRemoveSkill(skill)}
                style={{ color: 'var(--status-error-text)', cursor: 'pointer', fontWeight: 700, background: 'none', border: 'none', lineHeight: 1 }}
              >
                ✕
              </button>
            </span>
          ))}
        </div>
      </div>

      {/* SECTION E — PROJECTS */}
      <div className="details-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <h3 style={{ margin: 0, borderBottom: 'none', paddingBottom: 0 }}>Section E — Projects</h3>
          <Button variant="outline" size="sm" type="button" onClick={handleAddProject}>
            + Add Project
          </Button>
        </div>

        {formData.projects.map((proj, idx) => (
          <div
            key={proj.id}
            style={{
              padding: '1.25rem',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-md)',
              marginBottom: '1rem',
              backgroundColor: 'var(--bg-surface-secondary)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--primary-color)' }}>
                Project #{idx + 1}
              </span>
              {formData.projects.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleRemoveProject(proj.id)}
                  style={{ color: 'var(--status-error-text)', fontSize: '0.85rem', fontWeight: 600, background: 'none', border: 'none', cursor: 'pointer' }}
                >
                  Remove ✕
                </button>
              )}
            </div>

            <div className="cv-grid-2-1">
              <TextInput
                id={`proj_${proj.id}_title`}
                name={`proj_${proj.id}_title`}
                label="Project Title"
                value={proj.title}
                onChange={(e) => handleProjectChange(proj.id, 'title', e.target.value)}
                placeholder="e.g. HustleNest Global Job Portal"
                error={errors[`proj_${proj.id}_title`]}
              />

              <TextInput
                id={`proj_${proj.id}_technologies`}
                name={`proj_${proj.id}_technologies`}
                label="Technologies Used"
                value={proj.technologies}
                onChange={(e) => handleProjectChange(proj.id, 'technologies', e.target.value)}
                placeholder="React, CSS3, Vite"
              />
            </div>

            <TextArea
              id={`proj_${proj.id}_description`}
              name={`proj_${proj.id}_description`}
              label="Project Description"
              rows={2}
              value={proj.description}
              onChange={(e) => handleProjectChange(proj.id, 'description', e.target.value)}
              placeholder="Describe what you built, your role, and key achievements..."
              error={errors[`proj_${proj.id}_description`]}
              maxLength={600}
              showCount
            />

            <TextInput
              id={`proj_${proj.id}_link`}
              name={`proj_${proj.id}_link`}
              type="url"
              label="Project / Demo Link"
              value={proj.link}
              onChange={(e) => handleProjectChange(proj.id, 'link', e.target.value)}
              placeholder="https://github.com/username/project"
              error={errors[`proj_${proj.id}_link`]}
            />
          </div>
        ))}
      </div>

      {/* SECTION F — CERTIFICATIONS */}
      <div className="details-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <h3 style={{ margin: 0, borderBottom: 'none', paddingBottom: 0 }}>Section F — Certifications</h3>
          <Button variant="outline" size="sm" type="button" onClick={handleAddCertification}>
            + Add Certification
          </Button>
        </div>

        {formData.certifications.map((cert, idx) => (
          <div
            key={cert.id}
            style={{
              padding: '1rem',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-md)',
              marginBottom: '0.75rem',
              backgroundColor: 'var(--bg-surface-secondary)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <span style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                Certification #{idx + 1}
              </span>
              <button
                type="button"
                onClick={() => handleRemoveCertification(cert.id)}
                style={{ color: 'var(--status-error-text)', fontSize: '0.8rem', fontWeight: 600, background: 'none', border: 'none', cursor: 'pointer' }}
              >
                Remove ✕
              </button>
            </div>

            <div className="cv-grid-cert">
              <TextInput
                id={`cert_${cert.id}_name`}
                name={`cert_${cert.id}_name`}
                label="Certification Name"
                value={cert.name}
                onChange={(e) => handleCertificationChange(cert.id, 'name', e.target.value)}
                placeholder="e.g. AWS Cloud Practitioner"
                error={errors[`cert_${cert.id}_name`]}
              />

              <TextInput
                id={`cert_${cert.id}_issuer`}
                name={`cert_${cert.id}_issuer`}
                label="Issuing Organization"
                value={cert.issuer}
                onChange={(e) => handleCertificationChange(cert.id, 'issuer', e.target.value)}
                placeholder="e.g. Amazon Web Services"
              />

              <TextInput
                id={`cert_${cert.id}_date`}
                name={`cert_${cert.id}_date`}
                label="Year"
                value={cert.date}
                onChange={(e) => handleCertificationChange(cert.id, 'date', e.target.value)}
                placeholder="e.g. 2024"
              />
            </div>
          </div>
        ))}
      </div>

      {/* SECTION G — WORK EXPERIENCE (OPTIONAL FOR FRESHERS) */}
      <div className="details-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div>
            <h3 style={{ margin: 0, borderBottom: 'none', paddingBottom: 0 }}>Section G — Work Experience</h3>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '0.25rem', display: 'block' }}>
              Optional — freshers and students can leave this section blank.
            </span>
          </div>
          <Button variant="outline" size="sm" type="button" onClick={handleAddExperience}>
            + Add Experience
          </Button>
        </div>

        {formData.experience.map((exp, idx) => (
          <div
            key={exp.id}
            style={{
              padding: '1.25rem',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-md)',
              marginBottom: '1rem',
              backgroundColor: 'var(--bg-surface-secondary)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--primary-color)' }}>
                Experience #{idx + 1}
              </span>
              <button
                type="button"
                onClick={() => handleRemoveExperience(exp.id)}
                style={{ color: 'var(--status-error-text)', fontSize: '0.85rem', fontWeight: 600, background: 'none', border: 'none', cursor: 'pointer' }}
              >
                Remove ✕
              </button>
            </div>

            <div className="cv-grid-exp">
              <TextInput
                id={`exp_${exp.id}_title`}
                name={`exp_${exp.id}_title`}
                label="Job / Role Title"
                value={exp.title}
                onChange={(e) => handleExperienceChange(exp.id, 'title', e.target.value)}
                placeholder="e.g. Software Intern"
                error={errors[`exp_${exp.id}_title`]}
              />

              <TextInput
                id={`exp_${exp.id}_company`}
                name={`exp_${exp.id}_company`}
                label="Company Name"
                value={exp.company}
                onChange={(e) => handleExperienceChange(exp.id, 'company', e.target.value)}
                placeholder="e.g. TechCorp"
                error={errors[`exp_${exp.id}_company`]}
              />

              <TextInput
                id={`exp_${exp.id}_duration`}
                name={`exp_${exp.id}_duration`}
                label="Duration"
                value={exp.duration}
                onChange={(e) => handleExperienceChange(exp.id, 'duration', e.target.value)}
                placeholder="e.g. 3 Months (Summer 2025)"
              />
            </div>

            <TextArea
              id={`exp_${exp.id}_responsibilities`}
              name={`exp_${exp.id}_responsibilities`}
              label="Responsibilities & Key Contributions"
              rows={2}
              value={exp.responsibilities}
              onChange={(e) => handleExperienceChange(exp.id, 'responsibilities', e.target.value)}
              placeholder="Describe your responsibilities, achievements, and impact..."
              error={errors[`exp_${exp.id}_responsibilities`]}
              maxLength={600}
              showCount
            />
          </div>
        ))}
      </div>

      {/* SECTION H — PROFESSIONAL SUMMARY */}
      <div className="details-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <h3 style={{ margin: 0, borderBottom: 'none', paddingBottom: 0 }}>Section H — Professional Summary</h3>
          <Button variant="outline" size="sm" type="button" onClick={handleGenerateSummary}>
            ✨ Auto-Generate Summary
          </Button>
        </div>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
          Write your own summary, or click Auto-Generate to create one based on your entered skills and education.
        </p>

        <TextArea
          id="cv-summary"
          name="summary"
          rows={4}
          value={formData.summary}
          onChange={handleTextChange}
          placeholder="Write a brief professional summary highlighting your background, skills, and career goals..."
          error={errors.summary}
          maxLength={1000}
          showCount
        />
      </div>

      {/* SUBMIT BUTTONS */}
      <div className="no-print" style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '2rem', flexWrap: 'wrap', alignItems: 'center' }}>
        {onCancel && (
          <Button variant="outline" size="lg" type="button" onClick={onCancel} disabled={isSaving}>
            Cancel
          </Button>
        )}
        <SubmitButton
          label="Save My Candidate CV 💾"
          loadingLabel="Saving CV..."
          isLoading={isSaving}
          size="lg"
          fullWidth={false}
          style={{ marginTop: 0 }}
        />
      </div>
    </form>
  );
};

export default CVForm;
