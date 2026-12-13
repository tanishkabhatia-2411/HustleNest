import React from 'react';
import Button from './Button';
import { COUNTRIES } from '../pages/Login';
import {
  BASE_CATEGORIES,
  JOB_SORT_OPTIONS,
  VALID_JOB_SOURCES,
  VALID_JOB_TYPES,
  VALID_WORK_MODES,
} from '../utils/jobDiscovery';

export const FilterPanel = ({
  filters,
  setFilters,
  onFilterChange,
  sortBy = 'newest',
  onSortChange,
  provider = 'all',
  onProviderChange,
  entryLevelOnly = false,
  onEntryLevelToggle,
  categories = BASE_CATEGORIES,
  onResetFilters,
  totalResults = 0,
  rangeStart = 0,
  rangeEnd = 0,
}) => {
  const updateField = (key, value) => {
    if (onFilterChange) {
      onFilterChange(key, value);
    } else if (setFilters) {
      setFilters((prev) => ({ ...prev, [key]: value }));
    }
  };

  const isFiltered =
    filters.workMode !== 'All' ||
    filters.type !== 'All' ||
    filters.country !== 'All' ||
    filters.category !== 'All' ||
    Boolean(filters.location && filters.location.trim()) ||
    Boolean(filters.search && filters.search.trim()) ||
    provider !== 'all' ||
    Boolean(entryLevelOnly) ||
    sortBy !== 'newest';

  const resultLabel =
    totalResults === 0
      ? 'Showing 0 matching jobs'
      : rangeStart > 0 && rangeEnd > 0 && totalResults > rangeEnd - rangeStart + 1
        ? `Showing ${rangeStart}–${rangeEnd} of ${totalResults} matching jobs`
        : `Showing ${totalResults} matching ${totalResults === 1 ? 'job' : 'jobs'}`;

  return (
    <div className="filter-panel">
      {/* Quick Category Work Mode Tabs */}
      <div className="work-mode-tabs" role="group" aria-label="Filter by work mode">
        <span
          style={{
            fontSize: '0.88rem',
            fontWeight: 700,
            color: 'var(--text-main)',
            alignSelf: 'center',
            marginRight: '0.5rem',
          }}
        >
          Work Mode:
        </span>
        {VALID_WORK_MODES.map((mode) => (
          <Button
            key={mode}
            variant={filters.workMode === mode ? 'primary' : 'outline'}
            size="sm"
            type="button"
            aria-pressed={filters.workMode === mode}
            onClick={() => updateField('workMode', mode)}
          >
            {mode === 'Remote'
              ? '🌐 Remote Jobs'
              : mode === 'Office'
                ? '🏛️ Office Jobs'
                : mode === 'Hybrid'
                  ? '🏢 Hybrid Jobs'
                  : 'All Jobs'}
          </Button>
        ))}
      </div>

      <div className="filter-grid">
        <div className="filter-group">
          <label className="filter-label" htmlFor="filter-country">
            Country
          </label>
          <select
            id="filter-country"
            className="filter-select"
            value={filters.country}
            onChange={(e) => updateField('country', e.target.value)}
          >
            <option value="All">All Countries</option>
            {COUNTRIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label" htmlFor="filter-location">
            City / Location
          </label>
          <div className="filter-input-wrapper">
            <input
              id="filter-location"
              type="text"
              className="filter-select filter-text-input"
              value={filters.location || ''}
              onChange={(e) => updateField('location', e.target.value)}
              placeholder="e.g. Bengaluru, London"
            />
            {filters.location && (
              <button
                type="button"
                className="filter-input-clear"
                aria-label="Clear location filter"
                onClick={() => updateField('location', '')}
              >
                ✕
              </button>
            )}
          </div>
        </div>

        <div className="filter-group">
          <label className="filter-label" htmlFor="filter-type">
            Job Type
          </label>
          <select
            id="filter-type"
            className="filter-select"
            value={filters.type}
            onChange={(e) => updateField('type', e.target.value)}
          >
            <option value="All">All Types</option>
            {VALID_JOB_TYPES.filter((t) => t !== 'All').map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label" htmlFor="filter-category">
            Category
          </label>
          <select
            id="filter-category"
            className="filter-select"
            value={filters.category}
            onChange={(e) => updateField('category', e.target.value)}
          >
            <option value="All">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

          <div className="filter-group">
            <label className="filter-label" htmlFor="filter-sort">
              Sort By
            </label>
            <select
              id="filter-sort"
              className="filter-select"
              value={sortBy}
              onChange={(e) => onSortChange?.(e.target.value)}
            >
              {JOB_SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {onProviderChange && (
            <div className="filter-group">
              <label className="filter-label" htmlFor="filter-provider">
                Provider Source
              </label>
              <select
                id="filter-provider"
                className="filter-select"
                value={provider}
                onChange={(e) => onProviderChange(e.target.value)}
              >
                {VALID_JOB_SOURCES.map((sourceOpt) => (
                  <option key={sourceOpt.value} value={sourceOpt.value}>
                    {sourceOpt.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {onEntryLevelToggle && (
            <div className="filter-group">
              <span className="filter-label">Experience Focus</span>
              <Button
                type="button"
                variant={entryLevelOnly ? 'secondary' : 'outline'}
                size="sm"
                aria-pressed={Boolean(entryLevelOnly)}
                onClick={() => onEntryLevelToggle(!entryLevelOnly)}
              >
                {entryLevelOnly ? '✓ Entry-Level & Internships' : '🎓 Entry-Level & Internships'}
              </Button>
            </div>
          )}
      </div>

      <div className="filter-results-bar">
        <span className="filter-results-count" role="status" aria-live="polite">
          {resultLabel}
        </span>
        {isFiltered && (
          <Button type="button" variant="ghost" size="sm" onClick={onResetFilters}>
            Clear All Filters ↺
          </Button>
        )}
      </div>
    </div>
  );
};

export default FilterPanel;
