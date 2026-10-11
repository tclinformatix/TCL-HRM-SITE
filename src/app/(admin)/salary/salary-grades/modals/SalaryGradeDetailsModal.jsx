'use client';

import React from 'react';
import AppModal from '@/components/ui/AppModal';
import StatusBadge from '@/components/ui/StatusBadge';
import { DetailsGrid } from '@/components/details/DetailsCard';
import { buildSalaryGradeDetailsSections } from '../hooks/useSalaryGradeDetailsConfig';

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
          <span>{`Salary Grade: ${record.grade_name || 'Details'}`}</span>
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
