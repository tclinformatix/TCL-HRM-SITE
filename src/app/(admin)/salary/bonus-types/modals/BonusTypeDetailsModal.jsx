'use client';

import React from 'react';
import { AppModal, StatusBadge, DetailsGrid } from '@/core';
import { buildBonusTypeDetailsSections } from '../hooks/useBonusTypeDetailsConfig';

export default function BonusTypeDetailsModal({
  show,
  onHide,
  record = null,
}) {
  if (!record) return null;

  const sections = buildBonusTypeDetailsSections(record);

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title={
        <div className="d-flex align-items-center gap-2">
          <span>{`Bonus Type: ${record.bonus_name || 'Details'}`}</span>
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
