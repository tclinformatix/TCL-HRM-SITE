'use client';

import React, { useCallback, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  AppButton,
  CrudListPage,
  guideAnchor,
  makeSelectionColumn,
  useCrudList,
  useModal,
  useRowSelection,
} from '@/core';

import { ONBOARDING_REQUESTS_CONFIG } from './config/module.config';
import { buildOnboardingBulkActionConfig } from './config/bulkAction.config';
import { onboardingRequestApi } from './utils/onboardingRequestApi';
import { useOnboardingRequestTableConfig } from './hooks/useOnboardingRequestTableConfig';

const BulkActionModal = dynamic(() => import('@/components/modals/BulkActionModal'), { ssr: false });

const isAwaitingMe = (row) => Boolean(row?.awaiting_me);

/**
 * Onboarding Requests List Page
 */
export default function OnboardingRequestsPage() {
  const crud = useCrudList(ONBOARDING_REQUESTS_CONFIG, onboardingRequestApi);
  const { columns } = useOnboardingRequestTableConfig();
  const selection = useRowSelection(crud.records, isAwaitingMe);
  const bulkModal = useModal();
  const [action, setAction] = useState('approve');
  const [progress, setProgress] = useState(null);

  const hasDecisions = selection.selectableRows.length > 0;
  const tableColumns = useMemo(
    () =>
      hasDecisions
        ? [
            makeSelectionColumn(selection, {
              ineligibleTitle: 'This request is not waiting for your decision.',
            }),
            ...columns,
          ]
        : columns,
    [columns, hasDecisions, selection]
  );

  const openBulk = (nextAction) => {
    setAction(nextAction);
    setProgress(null);
    bulkModal.show();
  };

  const handleProgress = useCallback((done, total) => setProgress({ done, total }), []);

  return (
    <CrudListPage
      config={ONBOARDING_REQUESTS_CONFIG}
      crud={crud}
      columns={tableColumns}
      tableTitle="Onboarding Requests"
      titleIcon="solar:clipboard-check-broken"
      emptyText={ONBOARDING_REQUESTS_CONFIG.emptyText}
      tableProps={{
        bulkActionsSection: hasDecisions ? (
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <span className="fs-13 text-muted">{selection.validIds.length} selected</span>
            <AppButton
              {...guideAnchor('onboarding-requests.bulk_approve')}
              variant="success"
              size="sm"
              icon="solar:check-circle-broken"
              onClick={() => openBulk('approve')}
              disabled={!selection.validIds.length}
            >
              Bulk Approve
            </AppButton>
            <AppButton
              {...guideAnchor('onboarding-requests.bulk_reject')}
              variant="danger"
              size="sm"
              icon="solar:close-circle-broken"
              onClick={() => openBulk('reject')}
              disabled={!selection.validIds.length}
            >
              Bulk Reject
            </AppButton>
          </div>
        ) : null,
      }}
    >
      {bulkModal.open && (
        <BulkActionModal
          show={bulkModal.open}
          onHide={bulkModal.hide}
          action={action}
          selectedRows={selection.validRows}
          guideId="onboarding-requests.bulk"
          {...buildOnboardingBulkActionConfig({
            action,
            rows: selection.validRows,
            progress,
            onProgress: handleProgress,
          })}
          onSuccess={() => {
            setProgress(null);
            selection.clear();
            crud.refetch();
          }}
        />
      )}
    </CrudListPage>
  );
}
