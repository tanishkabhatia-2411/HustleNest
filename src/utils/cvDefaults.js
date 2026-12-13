export const createDefaultCVData = (initialData) => ({
  fullName: '',
  email: '',
  phone: '',
  country: 'India',
  city: '',
  title: '',
  linkedin: '',
  github: '',
  portfolio: '',
  targetRole: 'Software Developer',
  workMode: 'Any',
  searchLocation: 'Worldwide',
  employmentType: 'Full-time',
  summary: '',
  education: [
    {
      id: 'edu-1',
      college: '',
      degree: '',
      gradYear: '',
      cgpa: '',
    },
  ],
  skills: [],
  newSkillInput: '',
  projects: [
    {
      id: 'proj-1',
      title: '',
      description: '',
      technologies: '',
      link: '',
    },
  ],
  certifications: [
    {
      id: 'cert-1',
      name: '',
      issuer: '',
      date: '',
    },
  ],
  experience: [
    {
      id: 'exp-1',
      title: '',
      company: '',
      duration: '',
      responsibilities: '',
    },
  ],
  ...(initialData || {}),
});
