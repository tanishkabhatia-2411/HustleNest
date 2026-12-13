export const VALID_PROVIDERS = ['all', 'jooble', 'himalayas'];
export const VALID_JOB_TYPES = ['All', 'Full-time', 'Internship', 'Part-time', 'Contract'];
export const VALID_WORK_MODES = ['All', 'Remote', 'Office', 'Hybrid'];
export const VALID_SORT_OPTIONS = ['newest', 'oldest', 'title-asc', 'company-asc'];

export const COUNTRY_CONFIG = {
  ALL: {
    code: 'ALL',
    name: 'All',
    joobleHost: null,
    joobleEnvKey: null,
    himalayasCountry: '',
    aliases: ['all', 'worldwide', 'global', 'international'],
  },
  IN: {
    code: 'IN',
    name: 'India',
    joobleHost: 'in.jooble.org',
    joobleEnvKey: 'JOOBLE_API_KEY_IN',
    himalayasCountry: 'India',
    aliases: ['india', 'in', 'ind'],
  },
  US: {
    code: 'US',
    name: 'United States',
    joobleHost: 'jooble.org',
    joobleEnvKey: 'JOOBLE_API_KEY_US',
    himalayasCountry: 'United States',
    aliases: ['united states', 'usa', 'us', 'united states of america'],
  },
  GB: {
    code: 'GB',
    name: 'United Kingdom',
    joobleHost: 'uk.jooble.org',
    joobleEnvKey: 'JOOBLE_API_KEY_UK',
    himalayasCountry: 'United Kingdom',
    aliases: ['united kingdom', 'uk', 'gb', 'great britain'],
  },
  DE: {
    code: 'DE',
    name: 'Germany',
    joobleHost: 'de.jooble.org',
    joobleEnvKey: 'JOOBLE_API_KEY_DE',
    himalayasCountry: 'Germany',
    aliases: ['germany', 'de', 'deutschland'],
  },
  CA: {
    code: 'CA',
    name: 'Canada',
    joobleHost: 'ca.jooble.org',
    joobleEnvKey: 'JOOBLE_API_KEY_CA',
    himalayasCountry: 'Canada',
    aliases: ['canada', 'ca'],
  },
  AU: {
    code: 'AU',
    name: 'Australia',
    joobleHost: 'au.jooble.org',
    joobleEnvKey: 'JOOBLE_API_KEY_AU',
    himalayasCountry: 'Australia',
    aliases: ['australia', 'au'],
  },
  SG: {
    code: 'SG',
    name: 'Singapore',
    joobleHost: 'sg.jooble.org',
    joobleEnvKey: 'JOOBLE_API_KEY_SG',
    himalayasCountry: 'Singapore',
    aliases: ['singapore', 'sg'],
  },
  FR: {
    code: 'FR',
    name: 'France',
    joobleHost: 'fr.jooble.org',
    joobleEnvKey: 'JOOBLE_API_KEY_FR',
    himalayasCountry: 'France',
    aliases: ['france', 'fr'],
  },
  NL: {
    code: 'NL',
    name: 'Netherlands',
    joobleHost: 'nl.jooble.org',
    joobleEnvKey: 'JOOBLE_API_KEY_NL',
    himalayasCountry: 'Netherlands',
    aliases: ['netherlands', 'nl'],
  },
};

export const HIMALAYAS_EMPLOYMENT_TYPE_MAP = {
  'Full-time': 'Full Time',
  'Part-time': 'Part Time',
  Contract: 'Contractor',
  Internship: 'Intern',
};

export const resolveCountryConfig = (rawCountry) => {
  if (rawCountry === undefined || rawCountry === null || String(rawCountry).trim() === '') {
    return { valid: true, config: COUNTRY_CONFIG.IN };
  }
  const normalized = String(rawCountry).trim().toLowerCase();
  const match = Object.values(COUNTRY_CONFIG).find(
    (entry) =>
      entry.code.toLowerCase() === normalized ||
      entry.name.toLowerCase() === normalized ||
      entry.aliases.includes(normalized)
  );
  if (!match) {
    return { valid: false, config: null };
  }
  return { valid: true, config: match };
};

const matchAllowedValue = (rawValue, allowedList, fallbackValue) => {
  if (rawValue === undefined || rawValue === null || String(rawValue).trim() === '') {
    return { valid: true, value: fallbackValue };
  }
  const normalized = String(rawValue).trim().toLowerCase();
  const matched = allowedList.find((item) => item.toLowerCase() === normalized);
  if (!matched) return { valid: false, value: null };
  return { valid: true, value: matched };
};

const parseBoundedInteger = (rawValue, defaultValue, minValue, maxValue) => {
  if (rawValue === undefined || rawValue === null || String(rawValue).trim() === '') {
    return { valid: true, value: defaultValue };
  }
  const parsed = Number(rawValue);
  if (!Number.isInteger(parsed) || parsed < minValue || parsed > maxValue) {
    return { valid: false, value: null };
  }
  return { valid: true, value: parsed };
};

export const validateSearchParams = (rawQuery = {}, { defaultCountry = 'India', defaultProvider = 'all' } = {}) => {
  const providerCheck = matchAllowedValue(rawQuery.provider, VALID_PROVIDERS, defaultProvider);
  if (!providerCheck.valid) {
    return {
      valid: false,
      status: 400,
      error: `Invalid provider "${rawQuery.provider}". Allowed providers: ${VALID_PROVIDERS.join(', ')}.`,
    };
  }

  const countryInput =
    rawQuery.country === undefined || rawQuery.country === null || String(rawQuery.country).trim() === ''
      ? defaultCountry
      : rawQuery.country;
  const countryCheck = resolveCountryConfig(countryInput);
  if (!countryCheck.valid) {
    const supportedNames = Object.values(COUNTRY_CONFIG).map((c) => c.name).join(', ');
    return {
      valid: false,
      status: 400,
      error: `Unsupported country "${countryInput}". Supported countries: ${supportedNames}.`,
    };
  }

  const jobTypeCheck = matchAllowedValue(rawQuery.jobType ?? rawQuery.type, VALID_JOB_TYPES, 'All');
  if (!jobTypeCheck.valid) {
    return {
      valid: false,
      status: 400,
      error: `Invalid jobType "${rawQuery.jobType ?? rawQuery.type}". Supported types: ${VALID_JOB_TYPES.join(', ')}.`,
    };
  }

  const workModeCheck = matchAllowedValue(rawQuery.workMode, VALID_WORK_MODES, 'All');
  if (!workModeCheck.valid) {
    return {
      valid: false,
      status: 400,
      error: `Invalid workMode "${rawQuery.workMode}". Supported modes: ${VALID_WORK_MODES.join(', ')}.`,
    };
  }

  const sortCheck = matchAllowedValue(rawQuery.sort, VALID_SORT_OPTIONS, 'newest');
  if (!sortCheck.valid) {
    return {
      valid: false,
      status: 400,
      error: `Invalid sort option "${rawQuery.sort}". Supported values: ${VALID_SORT_OPTIONS.join(', ')}.`,
    };
  }

  const pageCheck = parseBoundedInteger(rawQuery.page, 1, 1, 50);
  if (!pageCheck.valid) {
    return {
      valid: false,
      status: 400,
      error: 'Invalid page parameter. Must be an integer between 1 and 50.',
    };
  }

  const limitCheck = parseBoundedInteger(rawQuery.limit, 20, 1, 50);
  if (!limitCheck.valid) {
    return {
      valid: false,
      status: 400,
      error: 'Invalid limit parameter. Must be an integer between 1 and 50.',
    };
  }

  const keywords = String(rawQuery.keywords ?? rawQuery.search ?? rawQuery.q ?? '')
    .trim()
    .slice(0, 120);
  const location = String(rawQuery.location ?? '')
    .trim()
    .slice(0, 80);
  const category = String(rawQuery.category ?? 'All').trim().slice(0, 60) || 'All';
  const cursor = String(rawQuery.cursor ?? '').trim().slice(0, 120);

  const rawEntry = String(rawQuery.entryLevelOnly ?? '').trim().toLowerCase();
  const entryLevelOnly = rawEntry === 'true' || rawEntry === '1';

  return {
    valid: true,
    params: {
      provider: providerCheck.value,
      countryConfig: countryCheck.config,
      country: countryCheck.config.name,
      countryCode: countryCheck.config.code,
      keywords,
      location,
      category,
      jobType: jobTypeCheck.value,
      workMode: workModeCheck.value,
      sort: sortCheck.value,
      page: pageCheck.value,
      limit: limitCheck.value,
      cursor,
      entryLevelOnly,
    },
  };
};
