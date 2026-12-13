import { INITIAL_JOBS } from '../../src/data/jobs.js';
import {
  JOBS_PER_PAGE,
  getAvailableCategories,
  parseJobsQueryParams,
  matchesJobSearch,
  filterJobs,
  sortJobs,
  paginateJobs,
  processJobs,
} from '../../src/utils/jobDiscovery.js';

describe('jobDiscovery.js', () => {
  describe('matchesJobSearch', () => {
    const sampleJob = {
      title: 'React Frontend Intern',
      company: 'CloudTech',
      category: 'Engineering',
      location: 'Bengaluru, Karnataka',
      country: 'India',
      skills: ['React', 'TypeScript', 'CSS3'],
    };

    it('matches across title, company, category, location, country, and skills', () => {
      expect(matchesJobSearch(sampleJob, '')).toBe(true);
      expect(matchesJobSearch(sampleJob, 'react')).toBe(true);
      expect(matchesJobSearch(sampleJob, 'cloudtech')).toBe(true);
      expect(matchesJobSearch(sampleJob, 'engineering')).toBe(true);
      expect(matchesJobSearch(sampleJob, 'bengaluru')).toBe(true);
      expect(matchesJobSearch(sampleJob, 'india')).toBe(true);
      expect(matchesJobSearch(sampleJob, 'typescript')).toBe(true);
      expect(matchesJobSearch(sampleJob, 'rust')).toBe(false);
    });
  });

  describe('filterJobs', () => {
    const mixedJobs = [
      {
        id: 'local-1',
        title: 'Java Developer Intern',
        company: 'Tricity Labs',
        location: 'Chandigarh, India',
        country: 'India',
        workMode: 'Office',
        type: 'Internship',
        category: 'Engineering',
        skills: ['Java'],
        status: 'Active',
      },
      {
        id: 'api-himalayas-1',
        title: 'Remote React Engineer',
        company: 'RemoteCo',
        location: 'Remote — Worldwide',
        country: 'Worldwide',
        locationRestrictions: [],
        workMode: 'Remote',
        type: 'Full-time',
        category: 'Engineering',
        seniority: ['Entry-level'],
        skills: ['React'],
        provider: 'himalayas',
        status: 'Active',
        isApiJob: true,
      },
      {
        id: 'rec-draft-1',
        title: 'Draft Secret Role',
        company: 'HiddenCo',
        location: 'Pune, India',
        country: 'India',
        workMode: 'Remote',
        type: 'Full-time',
        status: 'Draft',
      },
    ];

    it('excludes inactive (Draft/Closed/Archived) jobs by default for student discovery', () => {
      const visible = filterJobs(mixedJobs, {});
      expect(visible.map((j) => j.id)).toEqual(['local-1', 'api-himalayas-1']);
    });

    it('filters by combined workMode, type, location, country, provider, and entryLevelOnly', () => {
      const chandigarhIntern = filterJobs(mixedJobs, {
        search: 'Java',
        location: 'Chandigarh',
        country: 'India',
        workMode: 'Office',
        type: 'Internship',
      });
      expect(chandigarhIntern).toHaveLength(1);
      expect(chandigarhIntern[0].id).toBe('local-1');

      // Worldwide Himalayas remote role remains eligible when filtering country: 'India'
      const indiaRemote = filterJobs(mixedJobs, {
        country: 'India',
        provider: 'himalayas',
        entryLevelOnly: true,
      });
      expect(indiaRemote).toHaveLength(1);
      expect(indiaRemote[0].id).toBe('api-himalayas-1');
    });
  });

  describe('sortJobs', () => {
    it('sorts without mutating the source array and handles missing values safely', () => {
      const original = [
        { id: '1', title: 'Zebra Role', company: 'Beta', postedDate: '2026-09-01' },
        { id: '2', title: '', company: '', postedDate: '' },
        { id: '3', title: 'Alpha Role', company: 'Acme', postedDate: '2026-12-01' },
      ];
      const beforeJson = JSON.stringify(original);

      expect(sortJobs(original, 'newest').map((j) => j.id)).toEqual(['3', '1', '2']);
      expect(sortJobs(original, 'oldest').map((j) => j.id)).toEqual(['1', '3', '2']);
      expect(sortJobs(original, 'title-asc').map((j) => j.id)).toEqual(['3', '1', '2']);
      expect(sortJobs(original, 'company-asc').map((j) => j.id)).toEqual(['3', '1', '2']);
      expect(JSON.stringify(original)).toBe(beforeJson);
    });
  });

  describe('paginateJobs & processJobs', () => {
    it('uses 12 jobs per page by default, handles empty sets, and clamps out-of-range pages', () => {
      expect(JOBS_PER_PAGE).toBe(12);

      const empty = paginateJobs([], 3);
      expect(empty).toMatchObject({
        items: [],
        currentPage: 1,
        totalPages: 0,
        totalItems: 0,
        hasPrev: false,
        hasNext: false,
      });

      const items = Array.from({ length: 28 }, (_, idx) => ({
        id: `job-${idx + 1}`,
        title: `Role ${idx + 1}`,
        company: 'Comp',
        status: 'Active',
        postedDate: '2026-10-01',
      }));

      const page2 = processJobs(items, { page: 2 });
      expect(page2.totalPages).toBe(3);
      expect(page2.currentPage).toBe(2);
      expect(page2.startItem).toBe(13);
      expect(page2.endItem).toBe(24);
      expect(page2.items).toHaveLength(12);

      const clamped = processJobs(items, { page: 99 });
      expect(clamped.currentPage).toBe(3);
      expect(clamped.items).toHaveLength(4);
    });
  });

  describe('parseJobsQueryParams & getAvailableCategories', () => {
    it('validates query params with defaults and supports provider/entryLevel flags', () => {
      const cats = getAvailableCategories(INITIAL_JOBS);
      const validParams = new URLSearchParams(
        'search=React&location=Berlin&workMode=remote&type=Internship&country=India&category=Engineering&sort=title-asc&page=2&provider=himalayas&entryLevel=true'
      );

      expect(
        parseJobsQueryParams(validParams, {
          countries: ['India', 'Germany'],
          categories: cats,
          includeProviderParams: true,
        })
      ).toEqual({
        search: 'React',
        location: 'Berlin',
        workMode: 'Remote',
        type: 'Internship',
        country: 'India',
        category: 'Engineering',
        sortBy: 'title-asc',
        page: 2,
        provider: 'himalayas',
        entryLevelOnly: true,
      });

      const badParams = new URLSearchParams('workMode=Space&type=Invalid&sort=bad&page=-3');
      expect(parseJobsQueryParams(badParams, { categories: cats })).toEqual({
        search: '',
        location: '',
        workMode: 'All',
        type: 'All',
        country: 'All',
        category: 'All',
        sortBy: 'newest',
        page: 1,
      });
    });
  });

  describe('Delhi + Himalayas remote compatibility and missing-field safeguards', () => {
    const scenarioPool = [
      {
        id: 'him-ww-eng',
        title: 'Junior Frontend Developer',
        company: 'RemoteCloud',
        location: 'Worldwide',
        country: 'Worldwide',
        locationRestrictions: [],
        workMode: 'Remote',
        type: 'Full Time',
        category: 'Developer',
        parentCategories: ['Developer'],
        seniority: ['Entry-level'],
        provider: 'himalayas',
        status: 'Active',
        isApiJob: true,
      },
      {
        id: 'him-in-eng',
        title: 'Graduate Software Engineer',
        company: 'IndiaRemote',
        location: 'Open to India',
        country: 'India',
        locationRestrictions: ['India'],
        workMode: 'Remote',
        type: 'Full-time',
        category: '',
        seniority: [],
        description: 'Entry-level role with 0-1 years experience.',
        provider: 'himalayas',
        status: 'Active',
        isApiJob: true,
      },
      {
        id: 'api-missing-opt',
        title: 'Associate Backend Engineer',
        company: 'MinimalAPI Corp',
        location: 'Remote',
        country: 'India',
        workMode: '',
        type: 'Not specified',
        category: '',
        seniority: [],
        provider: 'himalayas',
        status: 'Active',
        isApiJob: true,
      },
      {
        id: 'him-intern-eng',
        title: 'Backend Developer Intern',
        company: 'RemoteInternCo',
        location: 'India',
        country: 'India',
        workMode: 'Remote',
        type: 'Intern',
        category: 'Developer',
        provider: 'himalayas',
        status: 'Active',
        isApiJob: true,
      },
      {
        id: 'him-us-only',
        title: 'Junior US Engineer',
        company: 'USOnlyCo',
        location: 'Remote (United States)',
        country: 'United States',
        locationRestrictions: ['United States'],
        workMode: 'Remote',
        type: 'Full-time',
        category: 'Engineering',
        seniority: ['Entry-level'],
        provider: 'himalayas',
        status: 'Active',
        isApiJob: true,
      },
      {
        id: 'him-senior-blocked',
        title: 'Senior Staff Architect',
        company: 'ScaleCo',
        location: 'Remote — Worldwide',
        country: 'Worldwide',
        workMode: 'Remote',
        type: 'Full-time',
        category: 'Engineering',
        seniority: ['Senior'],
        provider: 'himalayas',
        status: 'Active',
        isApiJob: true,
      },
      {
        id: 'local-mumbai-office',
        title: 'Junior Java Engineer',
        company: 'MumbaiTech',
        location: 'Mumbai, India',
        country: 'India',
        workMode: 'Office',
        type: 'Full-time',
        category: 'Engineering',
        status: 'Active',
      },
      {
        id: 'jooble-delhi-office',
        title: 'Junior Java Developer',
        company: 'DelhiTech',
        location: 'Delhi, India',
        country: 'India',
        workMode: 'Office',
        type: 'Full-time',
        category: 'Engineering',
        provider: 'jooble',
        status: 'Active',
        isApiJob: true,
      },
    ];

    it('Scenario A & F & G: keeps India/Worldwide/Open to India/Remote Himalayas & missing-field engineering roles when City=Delhi, while excluding US-only, Mumbai office, and Senior roles', () => {
      const results = filterJobs(scenarioPool, {
        country: 'India',
        location: 'Delhi',
        type: 'Full-time',
        category: 'Engineering',
        provider: 'himalayas',
        entryLevelOnly: true,
      });

      expect(results.map((j) => j.id)).toEqual(['him-ww-eng', 'him-in-eng', 'api-missing-opt']);
    });

    it('Scenario B: keeps remote India full-time roles when no city is entered', () => {
      const results = filterJobs(scenarioPool, {
        country: 'India',
        workMode: 'Remote',
        type: 'Full-time',
        provider: 'himalayas',
      });
      expect(results.map((j) => j.id)).toEqual([
        'him-ww-eng',
        'him-in-eng',
        'api-missing-opt',
        'him-senior-blocked',
      ]);
    });

    it('Scenario E: matches Internship + Engineering + Entry-level cleanly without mislabeling Full-time roles as Internships', () => {
      const results = filterJobs(scenarioPool, {
        country: 'India',
        location: 'Delhi',
        type: 'Internship',
        category: 'Engineering',
        entryLevelOnly: true,
      });
      expect(results.map((j) => j.id)).toEqual(['him-intern-eng']);
    });

    it('Scenario C: matches city-specific Jooble Delhi roles and rejects Mumbai office roles when City=Delhi', () => {
      const results = filterJobs(scenarioPool, {
        country: 'India',
        location: 'Delhi',
        workMode: 'Office',
        type: 'Full-time',
        category: 'Engineering',
      });
      expect(results.map((j) => j.id)).toEqual(['jooble-delhi-office']);
    });
  });
});
