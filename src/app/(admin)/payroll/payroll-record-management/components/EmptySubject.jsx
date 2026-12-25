'use client';

import React from 'react';
import { IconifyIcon } from '@/core';

export default function EmptySubject({ icon, title, message }) {
  return (
    <div className="text-center text-muted py-5">
      <IconifyIcon icon={icon} className="fs-42 opacity-50 d-block mx-auto mb-2" />
      <h6 className="fw-semibold text-body-emphasis mb-1">{title}</h6>
      <p className="fs-13 mb-0">{message}</p>
    </div>
  );
}
