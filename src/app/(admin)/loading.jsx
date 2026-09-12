'use client';

import React from 'react';
import { Spinner } from 'react-bootstrap';

export default function Loading() {
  return (
    <div
      className="d-flex flex-column align-items-center justify-content-center w-100"
      style={{ minHeight: '65vh', padding: '3rem 1rem' }}
    >
      <div className="mb-3 position-relative">
        <Spinner
          animation="border"
          variant="primary"
          style={{ width: '3rem', height: '3rem', borderWidth: '3.5px' }}
        />
      </div>
      <h6 className="fw-semibold text-body mb-1">Loading page...</h6>
      <p className="text-muted fs-13 mb-0">Please wait while the content is being loaded</p>
    </div>
  );
}
