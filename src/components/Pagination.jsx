import React from 'react';
import Button from './Button';

const buildPageNumbers = (currentPage, totalPages) => {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const pages = [1];
  const left = Math.max(2, currentPage - 1);
  const right = Math.min(totalPages - 1, currentPage + 1);

  if (left > 2) pages.push('ellipsis-left');
  for (let p = left; p <= right; p += 1) {
    pages.push(p);
  }
  if (right < totalPages - 1) pages.push('ellipsis-right');
  pages.push(totalPages);

  return pages;
};

export const Pagination = ({
  currentPage,
  totalPages,
  totalItems,
  startItem,
  endItem,
  onPageChange,
}) => {
  if (!totalItems || totalPages <= 1) return null;

  const pageEntries = buildPageNumbers(currentPage, totalPages);

  return (
    <nav className="pagination-bar" aria-label="Job results pagination">
      <div className="pagination-summary">
        Showing <strong>{startItem}–{endItem}</strong> of <strong>{totalItems}</strong>{' '}
        {totalItems === 1 ? 'job' : 'jobs'} (Page <strong>{currentPage}</strong> of{' '}
        <strong>{totalPages}</strong>)
      </div>

      <div className="pagination-controls">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          aria-label="Go to previous page"
        >
          ← Previous
        </Button>

        <div className="pagination-pages" role="group" aria-label="Page numbers">
          {pageEntries.map((entry) => {
            if (typeof entry !== 'number') {
              return (
                <span key={entry} className="pagination-ellipsis" aria-hidden="true">
                  …
                </span>
              );
            }

            const isActive = entry === currentPage;
            return (
              <button
                key={entry}
                type="button"
                className={`pagination-page-btn ${isActive ? 'active' : ''}`}
                onClick={() => onPageChange(entry)}
                aria-label={`Page ${entry}`}
                aria-current={isActive ? 'page' : undefined}
              >
                {entry}
              </button>
            );
          })}
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          aria-label="Go to next page"
        >
          Next →
        </Button>
      </div>
    </nav>
  );
};

export default Pagination;
