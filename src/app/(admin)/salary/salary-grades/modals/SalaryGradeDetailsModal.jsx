'use client';

import React from 'react';
import { AppModal, StatusBadge, DetailsGrid } from '@/core';
import { buildSalaryGradeDetailsSections } from '../config/detail.config';

export default function SalaryGradeDetailsModal({
  show,
  onHide,
  record = null,
}) {
  if (!record) return null;

  const sections = buildSalaryGradeDetailsSections(record);

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title={
        <div className="d-flex align-items-center gap-2">
          <span>{record?.grade_name ? `Salary Grade: ${record.grade_name}` : 'Salary Grade Details'}</span>
          <StatusBadge value={record.is_active ? 'active' : 'inactive'} />
        </div>
      }
      size="lg"
      showSubmit={false}
      cancelLabel="Close"
      cancelVariant="outline-secondary"
    >
      <DetailsGrid sections={sections} />
    </AppModal>
  );
}
