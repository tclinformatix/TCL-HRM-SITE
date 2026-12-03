'use client';

import React, { useCallback, useRef, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import {
  CardTabs,
  ModuleGuard,
  PageTitle,
  useFeaturePermissions,
  useTabState,
} from '@/core';
import { PAYROLL_RUN_MANAGEMENT_CONFIG } from '../../config/module.config';
import PayrollRunSummaryTab from '../../components/PayrollRunSummaryTab';
import PayrollSpreadsheetTab from '../../components/PayrollSpreadsheetTab';

const TABS = [
  { eventKey: 'summary', label: 'Summary', icon: 'solar:document-text-broken' },
  { eventKey: 'spreadsheet', label: 'Payroll Spreadsheet View', icon: 'solar:widget-5-broken' },
];
const VALID_TABS = TABS.map((tab) => tab.eventKey);

/**
 * A payroll run's records: the export's Summary of Salary, and the editable sheet.
 *
 * The sheet, once opened, stays mounted (hidden) so its undo history and unsaved state
 * survive a visit to the summary; the summary mounts afresh each time.
 */
export default function PayrollRunRecordsPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestId = params?.id;
  const companyId = searchParams.get('company_id') || '';

  const { loading: permissionsLoading, can } = useFeaturePermissions(
    PAYROLL_RUN_MANAGEMENT_CONFIG,
    ['view']
  );

  const [activeTab, setActiveTab] = useTabState('tab', 'spreadsheet', { validTabs: VALID_TABS });
  const [spreadsheetOpened, setSpreadsheetOpened] = useState(activeTab === 'spreadsheet');
  if (activeTab === 'spreadsheet' && !spreadsheetOpened) setSpreadsheetOpened(true);

  const flushRef = useRef(null);
  const pendingSaveRef = useRef(null);

  const selectTab = useCallback(
    (tab) => {
      if (tab === activeTab) return;
      if (activeTab === 'spreadsheet' && flushRef.current) {
        pendingSaveRef.current = flushRef.current();
      }
      setActiveTab(tab);
    },
    [activeTab, setActiveTab]
  );

  const fallbackUrl = `/payroll/payroll-run-management/${requestId}?company_id=${companyId}`;
  const handleSummaryBack = () => {
    router.push(fallbackUrl);
    return Promise.resolve();
  };

  return (
    <ModuleGuard
      config={PAYROLL_RUN_MANAGEMENT_CONFIG}
      can={can}
      loading={permissionsLoading}
    >
      <PageTitle title="Payroll Run Records" />

      <div className="mb-3">
        <CardTabs tabs={TABS} activeKey={activeTab} onSelect={selectTab} />
      </div>

      {activeTab === 'summary' && (
        <PayrollRunSummaryTab
          runId={requestId}
          pendingSaveRef={pendingSaveRef}
          fallbackUrl={fallbackUrl}
          onBack={handleSummaryBack}
        />
      )}

      {spreadsheetOpened && (
        <div className={activeTab === 'spreadsheet' ? '' : 'd-none'}>
          <PayrollSpreadsheetTab isActive={activeTab === 'spreadsheet'} flushRef={flushRef} />
        </div>
      )}
    </ModuleGuard>
  );
}
