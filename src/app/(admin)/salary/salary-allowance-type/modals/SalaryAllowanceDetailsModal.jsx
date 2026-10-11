'use client';

import React from 'react';
import AppModal from '@/components/ui/AppModal';
import StatusBadge from '@/components/ui/StatusBadge';
import { DetailsGrid } from '@/components/details/DetailsCard';
import { buildSalaryAllowanceDetailsSections } from '../hooks/useSalaryAllowanceDetailsConfig';

export default function SalaryAllowanceDetailsModal({
  show,
  onHide,
  record = null,
}) {
  if (!record) return null;

  const sections = buildSalaryAllowanceDetailsSections(record);

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title={
        <div className="d-flex align-items-center gap-2">
          <span>{`Salary Allowance: ${record.allowance_name || 'Details'}`}</span>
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
