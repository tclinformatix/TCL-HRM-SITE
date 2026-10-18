'use client';

import React from 'react';
import { AppModal, DetailsGrid } from '@/core';
import { buildIndustryDetailsSections } from '../hooks/useIndustryDetailsConfig';

export default function IndustryDetailsModal({
  show,
  onHide,
  record = null,
}) {
  if (!record) return null;

  const sections = buildIndustryDetailsSections(record);

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title={
        <div className="d-flex align-items-center gap-2">
          <span>{`Industry: ${record.name || 'Details'}`}</span>
        </div>
      }
      size="md"
      showSubmit={false}
      cancelLabel="Close"
      cancelVariant="outline-secondary"
    >
      <DetailsGrid sections={sections} />
    </AppModal>
  );
}
