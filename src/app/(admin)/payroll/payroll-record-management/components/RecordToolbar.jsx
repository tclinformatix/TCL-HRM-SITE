'use client';

import React from 'react';

/** Whose records a tab shows, on its own row above the full-width filters. */
export default function RecordToolbar({ label, picker = null, pickerMaxWidth = 300, children = null }) {
  return (
    <div>
      {picker && (
        <div
          role="group"
          aria-label={label}
          className="d-flex flex-column flex-sm-row align-items-stretch align-items-sm-center gap-2 mb-3"
        >
          {label && (
            <span className="text-muted fs-13 fw-semibold text-nowrap flex-shrink-0">
              {label}:
            </span>
          )}
          <div className="flex-grow-1" style={{ maxWidth: pickerMaxWidth, minWidth: 0 }}>
            {picker}
          </div>
        </div>
      )}
      {children && <div className="w-100">{children}</div>}
    </div>
  );
}
