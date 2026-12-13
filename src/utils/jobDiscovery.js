import { isJobAcceptingApplications } from './storage.js';

export const JOBS_PER_PAGE = 12;

export const VALID_JOB_SOURCES = [
  { value: 'all', label: 'All Sources (Local + External)' },
  { value: 'himalayas', label: 'Himalayas (Remote Jobs & Internships)' },
  { value: 'jooble', label: 'Jooble (Regional & Local Markets)' },
  { value: 'local', label: 'Local & Recruiter Listings Only' },
];

export const VALID_WORK_MODES = ['All', 'Remote', 'Office', 'Hybrid'];
export const VALID_JOB_TYPES = ['All', 'Full-time', 'Internship', 'Part-time', 'Contract'];
export const BASE_CATEGORIES = [
  'Engineering',
  'Design',
  'Data & Analytics',
  'Product',
  'Business',
];

export const JOB_SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'title-asc', label: 'Job Title: A–Z' },
  { value: 'company-asc', label: 'Company Name: A–Z' },
];

export const DEFAULT_JOB_FILTERS = {
  workMode: 'All',
  type: 'All',
  country: 'All',
  category: 'All',
  location: '',
};

const VALID_SORT_VALUES = new Set(JOB_SORT_OPTIONS.map((opt) => opt.value));

const normalizeOptionMatch = (rawValue, allowedValues, fallback = 'All') => {
  if (typeof rawValue !== 'string' || !rawValue.trim()) return fallback;
  const trimmed = rawValue.trim();
  const matched = allowedValues.find(
    (option) => option.toLowerCase() === trimmed.toLowerCase()
  );
  return matched || fallback;
};

export const getAvailableCategories = (jobs = []) => {
  const seen = new Set(BASE_CATEGORIES.map((cat) => cat.toLowerCase()));
  const extra = [];

  if (Array.isArray(jobs)) {
    jobs.forEach((job) => {
      const cat = typeof job?.category === 'string' ? job.category.trim() : '';
      if (cat && !seen.has(cat.toLowerCase())) {
        seen.add(cat.toLowerCase());
        extra.push(cat);
      }
    });
  }

  extra.sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
  return [...BASE_CATEGORIES, ...extra];
};

const VALID_SOURCE_VALUES = new Set(VALID_JOB_SOURCES.map((item) => item.value));

export const parseJobsQueryParams = (
  searchParams,
  { countries = [], categories = BASE_CATEGORIES, includeProviderParams = false } = {}
) => {
  const rawSearch = searchParams.get('search') || '';
  const rawLocation = searchParams.get('location') || '';
  const rawWorkMode = searchParams.get('workMode');
  const rawType = searchParams.get('type');
  const rawCountry = searchParams.get('country');
  const rawCategory = searchParams.get('category');
  const rawSort = searchParams.get('sort');
  const rawPage = searchParams.get('page');

  const workMode = normalizeOptionMatch(rawWorkMode, VALID_WORK_MODES, 'All');
  const type = normalizeOptionMatch(rawType, VALID_JOB_TYPES, 'All');
  const country =
    countries.length > 0
      ? normalizeOptionMatch(rawCountry, ['All', ...countries], 'All')
      : (typeof rawCountry === 'string' && rawCountry.trim()) || 'All';
  const category = normalizeOptionMatch(rawCategory, ['All', ...categories], 'All');
  const sortBy =
    typeof rawSort === 'string' && VALID_SORT_VALUES.has(rawSort.trim())
      ? rawSort.trim()
      : 'newest';

  const parsedPage = Number.parseInt(rawPage || '1', 10);
  const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;

  const baseResult = {
    search: rawSearch,
    location: rawLocation,
    workMode,
    type,
    country,
    category,
    sortBy,
    page,
  };

  if (!includeProviderParams) {
    return baseResult;
  }

  const rawProvider = String(searchParams.get('provider') || '').trim().toLowerCase();
  const provider = VALID_SOURCE_VALUES.has(rawProvider) ? rawProvider : 'all';
  const rawEntryLevel = String(searchParams.get('entryLevel') || '').trim().toLowerCase();
  const entryLevelOnly = rawEntryLevel === 'true' || rawEntryLevel === '1';

  return {
    ...baseResult,
    provider,
    entryLevelOnly,
  };
};

export const matchesJobSearch = (job, searchTerm) => {
  const query = typeof searchTerm === 'string' ? searchTerm.toLowerCase().trim() : '';
  if (!query) return true;
  if (!job || typeof job !== 'object') return false;

  const title = String(job.title || '').toLowerCase();
  const company = String(job.company || '').toLowerCase();
  const category = String(job.category || '').toLowerCase();
  const location = String(job.location || '').toLowerCase();
  const country = String(job.country || '').toLowerCase();
  const skillsMatch =
    Array.isArray(job.skills) &&
    job.skills.some((skill) => String(skill || '').toLowerCase().includes(query));

  return (
    title.includes(query) ||
    company.includes(query) ||
    category.includes(query) ||
    location.includes(query) ||
    country.includes(query) ||
    skillsMatch
  );
};

const CATEGORY_SYNONYMS = {
  engineering: [
    'engineering',
    'engineer',
    'developer',
    'software',
    'software engineering',
    'software development',
    'web development',
    'frontend',
    'backend',
    'full stack',
    'fullstack',
    'mobile',
    'devops',
    'sre',
    'cloud',
    'qa',
    'security',
    'it',
    'tech',
  ],
  'data & analytics': [
    'data & analytics',
    'data science',
    'data analyst',
    'data engineer',
    'analytics',
    'machine learning',
    'data',
  ],
  design: ['design', 'designer', 'ui/ux', 'ui', 'ux', 'graphic', 'creative'],
  product: ['product', 'product management', 'product manager'],
  business: ['business', 'sales', 'finance', 'accounting', 'consulting'],
  marketing: ['marketing', 'growth', 'seo', 'digital marketing', 'content'],
  operations: ['operations', 'hr', 'human resources', 'recruiting', 'support', 'customer service'],
};

const isRemoteJob = (job) => {
  const wm = String(job?.workMode || '').toLowerCase();
  const loc = String(job?.location || '').toLowerCase();
  return job?.provider === 'himalayas' || wm.includes('remote') || loc.startsWith('remote');
};

const normalizeUiJobType = (rawType) => {
  const lower = String(rawType || '').toLowerCase().trim();
  if (!lower || lower === 'not specified') return '';
  if (lower.includes('intern')) return 'internship';
  if (lower.includes('part')) return 'part-time';
  if (lower.includes('contract') || lower.includes('temporary')) return 'contract';
  if (lower.includes('full')) return 'full-time';
  return lower;
};

const matchesCountryFilter = (job, targetCountry) => {
  if (!targetCountry || targetCountry === 'all') return true;

  const restrictions = Array.isArray(job?.locationRestrictions) ? job.locationRestrictions : [];
  const jobCountry = String(job?.country || '').toLowerCase().trim();
  const jobLocation = String(job?.location || '').toLowerCase().trim();

  const isWorldwideHimalayas =
    job?.provider === 'himalayas' && (jobCountry === 'worldwide' || restrictions.length === 0);
  const isWorldwideRemote =
    isRemoteJob(job) &&
    (jobCountry === 'worldwide' ||
      jobLocation === 'worldwide' ||
      jobLocation === 'remote — worldwide' ||
      jobLocation === 'remote (worldwide)') &&
    restrictions.length === 0;

  const restrictionsMatch = restrictions.some((c) =>
    String(c || '').toLowerCase().includes(targetCountry)
  );

  return (
    isWorldwideHimalayas ||
    isWorldwideRemote ||
    restrictionsMatch ||
    jobCountry.includes(targetCountry) ||
    jobLocation.includes(targetCountry) ||
    (targetCountry === 'worldwide' && isRemoteJob(job))
  );
};

const isCountryWideOrGlobalRemoteLocation = (job, selectedCountry) => {
  if (!isRemoteJob(job)) return false;

  const jobLocation = String(job?.location || '').toLowerCase().trim();
  const jobCountry = String(job?.country || '').toLowerCase().trim();
  const restrictions = Array.isArray(job?.locationRestrictions) ? job.locationRestrictions : [];
  const targetCountry =
    selectedCountry && selectedCountry !== 'All' ? selectedCountry.toLowerCase().trim() : '';

  if (job?.provider === 'himalayas') {
    return !targetCountry || matchesCountryFilter(job, targetCountry);
  }

  const genericGlobalLabels = new Set([
    '',
    'remote',
    'worldwide',
    'global',
    'anywhere',
    'remote — worldwide',
    'remote (worldwide)',
    'remote - worldwide',
    'location not specified',
  ]);
  if (genericGlobalLabels.has(jobLocation)) {
    return !targetCountry || matchesCountryFilter(job, targetCountry);
  }

  if (
    jobLocation.startsWith('open to ') ||
    jobLocation === jobCountry ||
    jobLocation === `remote (${jobCountry})` ||
    jobLocation === `remote — ${jobCountry}` ||
    jobLocation === `remote, ${jobCountry}` ||
    jobLocation === `remote - ${jobCountry}`
  ) {
    if (targetCountry) {
      return matchesCountryFilter(job, targetCountry);
    }
    return restrictions.length === 0 || Boolean(jobCountry);
  }

  return false;
};

const matchesCategoryFilter = (job, rawTargetCategory) => {
  if (!rawTargetCategory || rawTargetCategory === 'All') return true;
  const targetCat = rawTargetCategory.toLowerCase().trim();
  const synonyms = CATEGORY_SYNONYMS[targetCat] || [targetCat];

  const primaryCat = String(job?.category || '').toLowerCase().trim();
  const parentCats = Array.isArray(job?.parentCategories)
    ? job.parentCategories.map((c) => String(c || '').toLowerCase().trim())
    : [];
  const skills = Array.isArray(job?.skills)
    ? job.skills.map((s) => String(s || '').toLowerCase().trim())
    : [];
  const titleLower = String(job?.title || '').toLowerCase().trim();

  if (primaryCat === targetCat || parentCats.includes(targetCat)) return true;

  // Match category or parentCategories against known synonyms (e.g., "Developer" -> "Engineering")
  const catText = [primaryCat, ...parentCats].filter(Boolean).join(' ');
  if (synonyms.some((syn) => catText.includes(syn))) {
    return true;
  }

  // Fallback for API items whose category/parentCategories are omitted or too granular
  const isCategoryMissingOrGeneric = !primaryCat || primaryCat === 'general' || primaryCat === 'other';
  const combinedSignals = [...skills, titleLower].join(' ');
  if (isCategoryMissingOrGeneric || targetCat === 'engineering') {
    const titleOrSkillMatch = synonyms.some((syn) => {
      if (syn.length <= 2) {
        return new RegExp(`\\b${syn}\\b`, 'i').test(combinedSignals);
      }
      return combinedSignals.includes(syn);
    });
    if (titleOrSkillMatch) return true;
  }

  return false;
};

const matchesEntryLevelFilter = (job) => {
  const lowerTitle = String(job?.title || '').toLowerCase();
  const lowerDesc = `${String(job?.description || '')} ${String(job?.eligibility || '')}`.toLowerCase();
  const seniorityList = Array.isArray(job?.seniority) ? job.seniority : [];

  const hasEntrySeniority = seniorityList.some((s) => {
    const lower = String(s || '').toLowerCase();
    return lower.includes('entry') || lower.includes('junior') || lower.includes('intern');
  });
  if (hasEntrySeniority) return true;

  if (normalizeUiJobType(job?.type) === 'internship') return true;

  const entryTitleTerms = ['intern', 'junior', 'jr.', 'jr ', 'entry', 'fresher', 'graduate', 'trainee', 'apprentice', 'associate'];
  if (entryTitleTerms.some((term) => lowerTitle.includes(term))) {
    return true;
  }

  const seniorTitleTerms = ['senior', 'sr.', 'staff', 'principal', 'lead', 'director', 'vp', 'manager', 'architect'];
  if (seniorTitleTerms.some((term) => lowerTitle.includes(term))) {
    return false;
  }

  const entryDescTerms = [
    'entry-level',
    'entry level',
    '0-1 year',
    '0–1 year',
    '0-2 year',
    '0–2 year',
    'fresh graduate',
    'recent graduate',
    'no prior experience',
  ];
  return entryDescTerms.some((term) => lowerDesc.includes(term));
};

export const filterJobs = (jobs = [], { search = '', includeInactive = false, ...filters } = {}) => {
  if (!Array.isArray(jobs)) return [];

  const mergedFilters = { ...DEFAULT_JOB_FILTERS, ...filters };
  const locationQuery = String(mergedFilters.location || '').toLowerCase().trim();
  const countryQuery =
    mergedFilters.country && mergedFilters.country !== 'All'
      ? String(mergedFilters.country).toLowerCase().trim()
      : 'all';

  return jobs.filter((job) => {
    if (!job || typeof job !== 'object') return false;

    if (!includeInactive && !isJobAcceptingApplications(job)) return false;

    if (!matchesJobSearch(job, search)) return false;

    if (countryQuery !== 'all' && !matchesCountryFilter(job, countryQuery)) {
      return false;
    }

    if (locationQuery) {
      const jobLocation = String(job.location || '').toLowerCase();
      const jobCountry = String(job.country || '').toLowerCase();
      const literalMatch = jobLocation.includes(locationQuery) || jobCountry.includes(locationQuery);
      const remoteEligible = isCountryWideOrGlobalRemoteLocation(job, mergedFilters.country);
      if (!literalMatch && !remoteEligible) {
        return false;
      }
    }

    if (mergedFilters.workMode !== 'All') {
      const jobWm = String(job.workMode || '').toLowerCase();
      const targetWm = mergedFilters.workMode.toLowerCase();
      const isImplicitRemote = !jobWm && isRemoteJob(job);
      if (!jobWm.includes(targetWm) && !(targetWm === 'remote' && isImplicitRemote)) {
        return false;
      }
    }

    if (mergedFilters.type !== 'All') {
      const normalizedJobType = normalizeUiJobType(job.type);
      const targetType = mergedFilters.type.toLowerCase();
      const lowerTitle = String(job.title || '').toLowerCase();
      const isMissingApiType = Boolean(job.isApiJob) && !normalizedJobType;
      const titleIndicatesOtherType =
        lowerTitle.includes('intern') || lowerTitle.includes('part-time') || lowerTitle.includes('contract');

      if (normalizedJobType !== targetType) {
        if (!(targetType === 'full-time' && isMissingApiType && !titleIndicatesOtherType)) {
          return false;
        }
      }
    }

    if (!matchesCategoryFilter(job, mergedFilters.category)) {
      return false;
    }

    if (mergedFilters.provider && mergedFilters.provider !== 'all') {
      const isExternal = Boolean(job.isApiJob || String(job.id || '').startsWith('api-'));
      if (mergedFilters.provider === 'local' && isExternal) return false;
      if (mergedFilters.provider === 'jooble' && job.provider !== 'jooble') return false;
      if (mergedFilters.provider === 'himalayas' && job.provider !== 'himalayas') return false;
    }

    if (mergedFilters.entryLevelOnly && !matchesEntryLevelFilter(job)) {
      return false;
    }

    return true;
  });
};

const parsePostedTimestamp = (postedDate) => {
  if (typeof postedDate !== 'string' || !postedDate.trim()) return null;
  const parsed = Date.parse(postedDate.trim());
  return Number.isFinite(parsed) ? parsed : null;
};

const compareOptionalText = (aText, bText) => {
  const a = typeof aText === 'string' ? aText.trim() : '';
  const b = typeof bText === 'string' ? bText.trim() : '';
  if (a && !b) return -1;
  if (!a && b) return 1;
  if (!a && !b) return 0;
  return a.localeCompare(b, undefined, { sensitivity: 'base' });
};

export const sortJobs = (jobs = [], sortBy = 'newest') => {
  if (!Array.isArray(jobs)) return [];
  const copy = [...jobs];

  copy.sort((a, b) => {
    if (sortBy === 'title-asc') {
      return compareOptionalText(a?.title, b?.title);
    }

    if (sortBy === 'company-asc') {
      return compareOptionalText(a?.company, b?.company);
    }

    const tsA = parsePostedTimestamp(a?.postedDate);
    const tsB = parsePostedTimestamp(b?.postedDate);

    if (tsA !== null && tsB === null) return -1;
    if (tsA === null && tsB !== null) return 1;
    if (tsA === null && tsB === null) return 0;

    return sortBy === 'oldest' ? tsA - tsB : tsB - tsA;
  });

  return copy;
};

export const paginateJobs = (jobs = [], requestedPage = 1, pageSize = JOBS_PER_PAGE) => {
  const safeList = Array.isArray(jobs) ? jobs : [];
  const safePageSize = Number.isFinite(pageSize) && pageSize >= 1 ? Math.floor(pageSize) : JOBS_PER_PAGE;
  const totalItems = safeList.length;
  const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / safePageSize);
  const parsedPage = Number.isFinite(requestedPage) && requestedPage >= 1 ? Math.floor(requestedPage) : 1;
  const currentPage = totalPages === 0 ? 1 : Math.min(parsedPage, totalPages);
  const startIndex = totalItems === 0 ? 0 : (currentPage - 1) * safePageSize;
  const endIndex = Math.min(startIndex + safePageSize, totalItems);

  return {
    items: safeList.slice(startIndex, endIndex),
    currentPage,
    totalPages,
    totalItems,
    pageSize: safePageSize,
    startItem: totalItems === 0 ? 0 : startIndex + 1,
    endItem: endIndex,
    hasPrev: currentPage > 1,
    hasNext: totalPages > 0 && currentPage < totalPages,
  };
};

export const processJobs = (
  jobs = [],
  {
    search = '',
    filters = DEFAULT_JOB_FILTERS,
    sortBy = 'newest',
    page = 1,
    pageSize = JOBS_PER_PAGE,
    includeInactive = false,
  } = {}
) => {
  const filtered = filterJobs(jobs, { ...filters, search, includeInactive });
  const sorted = sortJobs(filtered, sortBy);
  const pagination = paginateJobs(sorted, page, pageSize);

  return {
    filteredJobs: sorted,
    ...pagination,
  };
};
