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

export const filterJobs = (jobs = [], { search = '', includeInactive = false, ...filters } = {}) => {
  if (!Array.isArray(jobs)) return [];

  const mergedFilters = { ...DEFAULT_JOB_FILTERS, ...filters };
  const locationQuery = String(mergedFilters.location || '').toLowerCase().trim();

  return jobs.filter((job) => {
    if (!job || typeof job !== 'object') return false;

    if (!includeInactive && !isJobAcceptingApplications(job)) return false;

    if (!matchesJobSearch(job, search)) return false;

    if (locationQuery) {
      const jobLocation = String(job.location || '').toLowerCase();
      const jobCountry = String(job.country || '').toLowerCase();
      if (!jobLocation.includes(locationQuery) && !jobCountry.includes(locationQuery)) {
        return false;
      }
    }

    if (mergedFilters.workMode !== 'All') {
      const jobWm = String(job.workMode || '').toLowerCase();
      const targetWm = mergedFilters.workMode.toLowerCase();
      if (!jobWm.includes(targetWm)) return false;
    }

    if (mergedFilters.type !== 'All') {
      const jobType = String(job.type || '').toLowerCase().trim();
      if (jobType !== mergedFilters.type.toLowerCase()) return false;
    }

    if (mergedFilters.country !== 'All') {
      const targetCountry = mergedFilters.country.toLowerCase();
      const isWorldwideHimalayas =
        job.provider === 'himalayas' &&
        (String(job.country || '').toLowerCase() === 'worldwide' ||
          (Array.isArray(job.locationRestrictions) && job.locationRestrictions.length === 0));
      const restrictionsMatch =
        Array.isArray(job.locationRestrictions) &&
        job.locationRestrictions.some((c) => String(c || '').toLowerCase().includes(targetCountry));
      const jobCountry = String(job.country || job.location || '').toLowerCase();
      const matchesCountry =
        isWorldwideHimalayas ||
        restrictionsMatch ||
        jobCountry.includes(targetCountry) ||
        (targetCountry === 'worldwide' && jobCountry.includes('remote'));
      if (!matchesCountry) return false;
    }

    if (mergedFilters.category !== 'All') {
      const jobCategory = String(job.category || '').toLowerCase().trim();
      if (jobCategory !== mergedFilters.category.toLowerCase()) return false;
    }

    if (mergedFilters.provider && mergedFilters.provider !== 'all') {
      const isExternal = Boolean(job.isApiJob || String(job.id || '').startsWith('api-'));
      if (mergedFilters.provider === 'local' && isExternal) return false;
      if (mergedFilters.provider === 'jooble' && job.provider !== 'jooble') return false;
      if (mergedFilters.provider === 'himalayas' && job.provider !== 'himalayas') return false;
    }

    if (mergedFilters.entryLevelOnly) {
      const lowerTitle = String(job.title || '').toLowerCase();
      const hasEntrySeniority =
        Array.isArray(job.seniority) &&
        job.seniority.some((s) => String(s || '').toLowerCase().includes('entry'));
      const isEntryLike =
        hasEntrySeniority ||
        String(job.type || '').toLowerCase() === 'internship' ||
        lowerTitle.includes('intern') ||
        lowerTitle.includes('junior') ||
        lowerTitle.includes('entry') ||
        lowerTitle.includes('fresher') ||
        lowerTitle.includes('graduate') ||
        lowerTitle.includes('trainee');
      if (!isEntryLike) return false;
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
