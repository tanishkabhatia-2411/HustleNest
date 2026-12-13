import React from 'react';

/**
 * Visual badge for tracking application and job publication statuses.
 * Application statuses: 'Applied', 'Under Review', 'Shortlisted', 'Interview', 'Offer', 'Rejected'
 * Job statuses: 'Active', 'Draft', 'Closed', 'Archived'
 */
export const StatusBadge = ({ status = 'Applied' }) => {
  const safeStatus = typeof status === 'string' && status.trim() ? status.trim() : 'Applied';
  const normalizedStatus = safeStatus.toLowerCase().replace(/\s+/g, '-');

  return (
    <span className={`status-badge ${normalizedStatus}`}>
      <span className="dot" aria-hidden="true"></span>
      {safeStatus}
    </span>
  );
};

export default StatusBadge;
