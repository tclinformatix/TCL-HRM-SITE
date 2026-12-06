'use client';

import { useMemo } from 'react';
import { CrudTabs, FEATURE_KEYS, useFeaturePermissions } from '@/core';
import AccessDeniedView from '@/components/guards/AccessDeniedView';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { QC_INSPECTION_CONFIG } from '../config/module.config';
import { DEBIT_NOTE_CONFIG } from '../../debit-note/config/module.config';
import QcTab from './QcTab';
import DebitNoteTab from './DebitNoteTab';

export function QcInspectionManagement() {
  const { loading: qcLoading, can: qcCan } = useFeaturePermissions(QC_INSPECTION_CONFIG, ['view']);
  const { loading: dnLoading, can: dnCan } = useFeaturePermissions(DEBIT_NOTE_CONFIG, ['view']);

  const tabs = useMemo(
    () => [
      {
        key: 'qc',
        label: 'QC Inspection',
        icon: 'solar:checklist-broken',
        permission: 'view',
        feature: FEATURE_KEYS.QC_INSPECTION,
        component: QcTab,
      },
      {
        key: 'debit-note',
        label: 'Debit Note',
        icon: 'solar:document-text-broken',
        permission: 'view',
        feature: FEATURE_KEYS.DEBIT_NOTE,
        component: DebitNoteTab,
      },
    ],
    []
  );

  if (qcLoading || dnLoading) {
    return (
      <LoadingComponent
        subName="Inventory Management"
        title="Quality Control Inspection"
        message="Checking permissions…"
      />
    );
  }

  if (!qcCan?.view && !dnCan?.view) {
    return <AccessDeniedView featureName="Quality Control Inspection" card />;
  }

  return (
    <CrudTabs
      tabs={tabs}
      tabKey="tab"
      defaultTab="qc"
      preserveParams={['company_id', 'company']}
      can={{ view: Boolean(qcCan?.view || dnCan?.view) }}
    />
  );
}

export default QcInspectionManagement;
