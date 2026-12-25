'use client';

import React, { useCallback, useMemo, useState } from 'react';
import {
  useCrudList,
  CrudListPage,
  useModal,
  AppButton,
  showToast,
  useRowSelection,
  makeSelectionColumn,
  guideAnchor,
} from '@/core';

import { BONUS_RECORD_CONFIG } from './config/module.config';
import { bonusRecordsApi } from './utils/bonusRecordsApi';
import { useBonusRecordsTableConfig } from './hooks/useBonusRecordsTableConfig';
import CreateBonusRecordModal from './modals/CreateBonusRecordModal';
import BulkActionModal from '@/components/modals/BulkActionModal';
import { buildBonusBulkActionConfig } from './config/bulkAction.config';

/**
 * Bonus Records List Page
 *
 * Implemented with universal CrudListPage:
 * - Declarative RBAC permission guard & TanStack Query lifecycle
 * - Decoupled action toolbar with Create, Bulk Upload, and Model History
 * - Multi-select and bulk approval/rejection for pending records
 * - Dedicated collapsible CrudFilterPanel with employee, bonus_type, pay_period, status, and date range filters
 */
export default function BonusRecordsPage() {
  const crud = useCrudList(BONUS_RECORD_CONFIG, bonusRecordsApi);

  const { company, records, refetch, can } = crud;

  // Bulk approve / reject modal
  const bulkActionModal = useModal();
  const [bulkActionType, setBulkActionType] = useState('approve'); // 'approve' | 'reject'

  // Table Columns & Row Actions
  const { columns } = useBonusRecordsTableConfig({ basePath: BONUS_RECORD_CONFIG.basePath });

  // Multi-Select for Pending Records (Bulk Approve / Reject)
  const canBulkDecide = Boolean(can.approve || can.reject);
  const isPending = useCallback((row) => row?.status === 'PENDING', []);
  const selection = useRowSelection(records, isPending);

  const handleOpenBulkAction = (action) => {
    if (!selection.validIds.length) {
      showToast('Please select at least one pending bonus record.', 'warning');
      return;
    }
    setBulkActionType(action);
    bulkActionModal.show();
  };

  const selectionColumns = useMemo(
    () =>
      selection.filterColumns([
        makeSelectionColumn(selection, {
          ineligibleTitle: 'Only pending bonus records can be approved or rejected.',
        }),
        ...columns,
      ]),
    [columns, selection]
  );

  return (
    <CrudListPage
      crud={crud}
      columns={selectionColumns}
      bulkUpload={{
        title: 'Bulk Upload Bonus Records',
        historyTitle: 'Bonus Records Bulk Upload History',
      }}
      tableProps={{
        searchActions:
          company && canBulkDecide ? (
            <AppButton
              variant={selection.active ? 'danger' : 'outline-primary'}
              icon={
                selection.active
                  ? 'solar:close-circle-broken'
                  : 'solar:checklist-minimalistic-broken'
              }
              onClick={selection.toggle}
              {...guideAnchor('bonus-records.list.multi_select')}
            >
              {selection.active ? 'Cancel Selection' : 'Multi-Select'}
            </AppButton>
          ) : null,
        bulkActionsSection:
          selection.active && canBulkDecide ? (
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <span className="fs-13 text-muted">
                {selection.validIds.length} record
                {selection.validIds.length === 1 ? '' : 's'} selected
              </span>
              {can.approve && (
                <AppButton
                  variant="success"
                  size="sm"
                  icon="solar:check-circle-broken"
                  onClick={() => handleOpenBulkAction('approve')}
                  disabled={!selection.validIds.length}
                >
                  Bulk Approve
                </AppButton>
              )}
              {can.reject && (
                <AppButton
                  variant="danger"
                  size="sm"
                  icon="solar:close-circle-broken"
                  onClick={() => handleOpenBulkAction('reject')}
                  disabled={!selection.validIds.length}
                >
                  Bulk Reject
                </AppButton>
              )}
            </div>
          ) : null,
      }}
      CreateModal={CreateBonusRecordModal}
    >
      {/* Bulk Approve / Reject Modal */}
      <BulkActionModal
        show={bulkActionModal.open}
        onHide={bulkActionModal.hide}
        action={bulkActionType}
        selectedRows={selection.validRows}
        {...buildBonusBulkActionConfig({ action: bulkActionType, rows: selection.validRows })}
        onSuccess={() => {
          selection.clear();
          refetch();
        }}
      />
    </CrudListPage>
  );
}