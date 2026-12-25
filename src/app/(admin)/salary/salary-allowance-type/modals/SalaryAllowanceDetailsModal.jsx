'use client';

import React from 'react';
import { AppModal, StatusBadge, DetailsGrid } from '@/core';
import { buildSalaryAllowanceDetailsSections } from '../config/detail.config';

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
          <span>
            {record?.allowance_name
              ? `Salary Allowance: ${record.allowance_name}`
              : 'Salary Allowance Details'}
          </span>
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
