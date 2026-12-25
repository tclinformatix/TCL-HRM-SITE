'use client';

import React from 'react';

/** Whose records a tab shows, chosen on the left, with their filters beside it. */
export default function RecordToolbar({ label, picker = null, children = null }) {
  return (
    <div className="d-flex flex-column flex-lg-row align-items-stretch align-items-lg-start column-gap-3">
      {picker && (
        <div
          role="group"
          aria-label={label}
          className="flex-shrink-0 mb-3"
          style={{ width: 340, maxWidth: '100%' }}
        >
          {picker}
        </div>
      )}
      {children && (
        <div className="flex-grow-1" style={{ minWidth: 0 }}>
          {children}
        </div>
      )}
    </div>
  );
}
