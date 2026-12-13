const decodeEntities = (text) =>
  text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");

export const sanitizePlainText = (rawHtml) => {
  if (typeof rawHtml !== 'string' || !rawHtml.trim()) return '';
  return decodeEntities(rawHtml.replace(/<[^>]*>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
};

export const isSafeHttpUrl = (value) => {
  if (typeof value !== 'string' || !value.trim()) return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

export const formatIsoDate = (rawDate) => {
  if (typeof rawDate === 'number' && Number.isFinite(rawDate)) {
    const ms = rawDate > 1e12 ? rawDate : rawDate * 1000;
    const date = new Date(ms);
    return Number.isFinite(date.getTime()) ? date.toISOString().split('T')[0] : '';
  }
  if (typeof rawDate === 'string' && rawDate.trim()) {
    const parsed = new Date(rawDate.trim());
    return Number.isFinite(parsed.getTime()) ? parsed.toISOString().split('T')[0] : '';
  }
  return '';
};

const normalizeText = (value, fallback = '') =>
  typeof value === 'string' && value.trim() ? value.trim() : fallback;

const mapEmploymentTypeToUi = (rawType) => {
  const lower = String(rawType || '').trim().toLowerCase();
  if (!lower) return 'Not specified';
  if (lower.includes('intern')) return 'Internship';
  if (lower.includes('part')) return 'Part-time';
  if (lower.includes('contract') || lower.includes('temporary')) return 'Contract';
  if (lower.includes('full')) return 'Full-time';
  return normalizeText(rawType, 'Not specified');
};

const inferJoobleWorkMode = (title, location, snippet) => {
  const combined = `${title} ${location} ${snippet}`.toLowerCase();
  if (
    combined.includes('remote') ||
    combined.includes('work from home') ||
    /\bwfh\b/.test(combined)
  ) {
    return 'Remote';
  }
  if (combined.includes('hybrid')) {
    return 'Hybrid';
  }
  return 'Office';
};

/**
 * Normalizes a verified Jooble API job record:
 * Expected upstream fields: { id, title, location, snippet, salary, source, type, link, company, updated }
 */
export const normalizeJoobleJob = (item, countryConfig, index = 0) => {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
  const title = normalizeText(item.title);
  if (!title) return null;

  const company = normalizeText(item.company, 'Company not specified');
  const location = normalizeText(item.location, countryConfig?.name || 'Location not specified');
  const snippet = sanitizePlainText(item.snippet);
  const workMode = inferJoobleWorkMode(title, location, snippet);
  const type = mapEmploymentTypeToUi(item.type);
  const salary = normalizeText(item.salary, 'Salary not disclosed');
  const externalUrl = isSafeHttpUrl(item.link) ? item.link.trim() : '';
  const postedDate = formatIsoDate(item.updated);
  const countryName = countryConfig?.name && countryConfig.name !== 'All'
    ? countryConfig.name
    : 'Not specified';

  const stableKey =
    (typeof item.id === 'number' || typeof item.id === 'string') && String(item.id).trim()
      ? String(item.id).trim()
      : `${company}-${title}-${location}`
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') || `item-${index}`;

  return {
    id: `api-jooble-${countryConfig?.code?.toLowerCase() || 'global'}-${stableKey}`,
    title,
    company,
    logo: workMode === 'Remote' ? '🌐' : '💼',
    location,
    country: countryName,
    type,
    workMode,
    workModeLabel:
      workMode === 'Remote'
        ? `Remote — ${location}`
        : workMode === 'Hybrid'
          ? `Hybrid — ${location}`
          : `On-site — ${location}`,
    salary,
    category: 'General',
    skills: [],
    description: snippet ? snippet.slice(0, 1500) : 'Refer to the external listing for the full job description.',
    eligibility: 'Refer to the external listing on Jooble for complete qualification requirements.',
    postedDate,
    deadline: '',
    externalUrl,
    sourceUrl: countryConfig?.joobleHost ? `https://${countryConfig.joobleHost}` : 'https://jooble.org',
    sourceAttribution: normalizeText(item.source),
    provider: 'jooble',
    providerLabel: 'Jooble',
    applicantsCount: 0,
    status: 'Active',
    isApiJob: true,
  };
};

const formatHimalayasSalary = (minSalary, maxSalary, currency, salaryPeriod) => {
  const min = Number(minSalary);
  const max = Number(maxSalary);
  const hasMin = Number.isFinite(min) && min > 0;
  const hasMax = Number.isFinite(max) && max > 0;
  if (!hasMin && !hasMax) return 'Salary not disclosed';

  const curr = normalizeText(currency);
  const period = normalizeText(salaryPeriod);
  let rangeText = '';
  if (hasMin && hasMax && min !== max) {
    rangeText = `${min.toLocaleString('en-US')} - ${max.toLocaleString('en-US')}`;
  } else {
    rangeText = (hasMax ? max : min).toLocaleString('en-US');
  }
  const parts = [curr, rangeText, period ? `/ ${period}` : ''].filter(Boolean);
  return parts.join(' ');
};

const mapHimalayasCategory = (parentCategories, skills) => {
  const candidates = [...parentCategories, ...skills]
    .map((entry) => String(entry || '').trim())
    .filter(Boolean);
  const combined = candidates.join(' ').toLowerCase();

  if (
    combined.includes('developer') ||
    combined.includes('engineer') ||
    combined.includes('software') ||
    combined.includes('devops') ||
    combined.includes('frontend') ||
    combined.includes('backend')
  ) {
    return 'Engineering';
  }
  if (combined.includes('data science') || combined.includes('data analyst') || combined.includes('analytics')) {
    return 'Data & Analytics';
  }
  if (combined.includes('design') || combined.includes('ui/ux')) {
    return 'Design';
  }
  if (combined.includes('product')) {
    return 'Product';
  }
  if (combined.includes('marketing')) {
    return 'Marketing';
  }
  if (combined.includes('sales') || combined.includes('business') || combined.includes('finance')) {
    return 'Business';
  }
  return candidates[0] || '';
};

const formatCategoryTag = (tag) =>
  String(tag || '')
    .replace(/-/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Normalizes a verified Himalayas API job record:
 * Upstream fields: title, excerpt, companyName, companySlug, companyLogo, employmentType,
 * minSalary, maxSalary, salaryPeriod, currency, seniority, locationRestrictions,
 * timezoneRestrictions, categories, parentCategories, description, pubDate, expiryDate,
 * applicationLink, guid
 */
export const normalizeHimalayasJob = (item, requestedCountryName = '', index = 0) => {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return null;

  // Himalayas API terms: remove expired jobs once expiryDate has passed
  const nowEpochSec = Math.floor(Date.now() / 1000);
  if (Number.isFinite(Number(item.expiryDate)) && Number(item.expiryDate) > 0 && Number(item.expiryDate) < nowEpochSec) {
    return null;
  }

  const title = normalizeText(item.title);
  if (!title) return null;

  const company = normalizeText(item.companyName, 'Company not specified');
  const restrictions = Array.isArray(item.locationRestrictions)
    ? item.locationRestrictions.filter((c) => typeof c === 'string' && c.trim()).map((c) => c.trim())
    : [];

  let country = 'Worldwide';
  if (restrictions.length === 1) {
    country = restrictions[0];
  } else if (restrictions.length > 1) {
    const matchedRequested =
      requestedCountryName &&
      requestedCountryName !== 'All' &&
      restrictions.find((c) => c.toLowerCase() === requestedCountryName.toLowerCase());
    country = matchedRequested || restrictions.slice(0, 2).join(', ');
  }

  const location =
    restrictions.length === 0
      ? 'Remote — Worldwide'
      : restrictions.length <= 3
        ? `Remote (${restrictions.join(', ')})`
        : `Remote (${restrictions.slice(0, 2).join(', ')} +${restrictions.length - 2} more)`;

  const rawCategories = Array.isArray(item.categories) ? item.categories : [];
  const rawParents = Array.isArray(item.parentCategories) ? item.parentCategories : [];
  const skills = [
    ...new Set(
      rawCategories
        .filter((c) => typeof c === 'string' && c.trim())
        .map(formatCategoryTag)
        .filter(Boolean)
    ),
  ].slice(0, 8);

  const category = mapHimalayasCategory(rawParents, skills);
  const seniorityList = Array.isArray(item.seniority)
    ? item.seniority.filter((s) => typeof s === 'string' && s.trim())
    : [];

  const descriptionText =
    sanitizePlainText(item.description) || normalizeText(item.excerpt);

  const externalUrl = isSafeHttpUrl(item.applicationLink) ? item.applicationLink.trim() : '';
  const sourceUrl = isSafeHttpUrl(item.guid) ? item.guid.trim() : 'https://himalayas.app';

  const guidSuffix = normalizeText(item.guid)
    .replace(/^https?:\/\//i, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const stableId = guidSuffix || `${normalizeText(item.companySlug, 'company')}-${index}`;

  return {
    id: `api-himalayas-${stableId}`,
    title,
    company,
    logo: '🌐',
    location,
    country,
    locationRestrictions: restrictions,
    timezoneRestrictions: Array.isArray(item.timezoneRestrictions) ? item.timezoneRestrictions : [],
    seniority: seniorityList,
    type: mapEmploymentTypeToUi(item.employmentType),
    workMode: 'Remote',
    workModeLabel:
      restrictions.length === 0
        ? 'Remote — Worldwide'
        : `Remote — ${restrictions.slice(0, 2).join(', ')}${restrictions.length > 2 ? '...' : ''}`,
    salary: formatHimalayasSalary(item.minSalary, item.maxSalary, item.currency, item.salaryPeriod),
    category,
    parentCategories: rawParents.filter((c) => typeof c === 'string' && c.trim()),
    skills,
    description: descriptionText
      ? descriptionText.slice(0, 1500)
      : 'Refer to the external listing on Himalayas for complete role details.',
    eligibility:
      seniorityList.length > 0
        ? `Experience level: ${seniorityList.join(', ')}. Refer to Himalayas listing for full requirements.`
        : 'Refer to the external listing on Himalayas for complete eligibility criteria.',
    postedDate: formatIsoDate(item.pubDate),
    deadline: formatIsoDate(item.expiryDate),
    externalUrl,
    sourceUrl,
    provider: 'himalayas',
    providerLabel: 'Himalayas',
    applicantsCount: 0,
    status: 'Active',
    isApiJob: true,
  };
};
