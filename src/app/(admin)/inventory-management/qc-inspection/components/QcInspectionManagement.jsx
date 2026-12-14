'use client';

import React from 'react';
import { CrudWorkspaceHub, FEATURE_KEYS } from '@/core';
import QcTab from './QcTab';
import DebitNoteTab from './DebitNoteTab';

const QC_HUB_TABS = [
  {
    key: 'qc',
    label: 'QC Inspection',
    icon: 'solar:checklist-broken',
    feature: FEATURE_KEYS.QC_INSPECTION,
    permission: 'view',
    component: QcTab,
  },
  {
    key: 'debit-note',
    label: 'Debit Note',
    icon: 'solar:document-text-broken',
    feature: FEATURE_KEYS.DEBIT_NOTE,
    permission: 'view',
    component: DebitNoteTab,
  },
];

export function QcInspectionManagement() {
  return (
    <CrudWorkspaceHub
      title={false}
      subName="Inventory Management"
      accessDeniedTitle="Quality Control Inspection"
      guideId="qc-inspection"
      tabs={QC_HUB_TABS}
      tabKey="tab"
      defaultTab="qc"
      preserveParams={['company_id', 'company']}
      bodyClassName="p-0"
    />
  );
}

export default QcInspectionManagement;
