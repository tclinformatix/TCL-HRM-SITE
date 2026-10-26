'use client';

import React from 'react';
import { AppModal, StatusBadge, DetailsGrid } from '@/core';
import { buildSalaryDeductionDetailsSections } from '../config/detail.config';

export default function SalaryDeductionDetailsModal({
  show,
  onHide,
  record = null,
}) {
  if (!record) return null;

  const sections = buildSalaryDeductionDetailsSections(record);

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title={
        <div className="d-flex align-items-center gap-2">
          <span>
            {record?.deduction_name
              ? `Salary Deduction: ${record.deduction_name}`
              : 'Salary Deduction Details'}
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
