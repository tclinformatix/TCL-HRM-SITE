'use client';

import React, { useState, useMemo, useCallback } from 'react';
import dynamic from 'next/dynamic';
import {
  useCrudList,
  CrudListPage,
  useModal,
  useRowSelection,
  makeSelectionColumn,
  AppButton,
  showToast,
} from '@/core';
import { guideAnchor } from '@/guidance/anchor';

import { EMPLOYEE_LEAVE_MANAGEMENT_CONFIG } from './config/module.config';
import { leaveManagementApi } from './utils/leaveManagementApi';
import { useLeaveManagementTableConfig } from './hooks/useLeaveManagementTableConfig';
import { buildLeaveBulkActionConfig } from './config/bulkAction.config';

const CreateLeaveModal = dynamic(() => import('./modals/CreateLeaveModal'), { ssr: false });
const ExportLeaveSummaryModal = dynamic(
  () => import('./modals/ExportLeaveSummaryModal'),
  { ssr: false }
);
const BulkActionModal = dynamic(
  () => import('@/components/modals/BulkActionModal'),
  { ssr: false }
);

export default function LeaveManagementPage() {
  const crud = useCrudList(EMPLOYEE_LEAVE_MANAGEMENT_CONFIG, leaveManagementApi, {
    defaultPageSize: 20,
  });

  const { columns } = useLeaveManagementTableConfig({
    basePath: EMPLOYEE_LEAVE_MANAGEMENT_CONFIG.basePath,
    companyId: crud.company,
  });

  // Bulk Action Selection
  const isActionable = useCallback((row) => {
    if (typeof row?.can_approve === 'boolean' || typeof row?.can_reject === 'boolean') {
      return Boolean(row.can_approve || row.can_reject);
    }
    const s = String(row?.status || '').toUpperCase();
    return s !== 'CANCELLED';
  }, []);

  const selection = useRowSelection(crud.records, isActionable);
  const bulkActionModal = useModal();
  const exportSummaryModal = useModal();
  const [bulkActionType, setBulkActionType] = useState('approve');

  // Strict fail-closed RBAC (supports backend 'bulk' token as well as explicit approve/reject)
  const canBulk = Boolean(crud.can?.bulk);
  const canApprove = canBulk || Boolean(crud.can?.approve);
  const canReject = canBulk || Boolean(crud.can?.reject);
  const canBulkAction = canApprove || canReject;
  const canExportSummary = Boolean(crud.can?.export);

  const handleOpenBulkAction = (action) => {
    const isAllowed = action === 'approve' ? canApprove : canReject;
    if (!isAllowed) {
      showToast(`You do not have permission to ${action} leave requests.`, 'warning');
      return;
    }
    if (!selection.validIds.length) {
      showToast('Please select at least one leave request.', 'warning');
      return;
    }
    setBulkActionType(action);
    bulkActionModal.show();
  };

  const selectionColumns = useMemo(
    () =>
      selection.filterColumns([
        makeSelectionColumn(selection, {
          ineligibleTitle: 'Cancelled leave requests cannot be acted on.',
        }),
        ...columns,
      ]),
    [columns, selection]
  );

  return (
    <CrudListPage
      crud={crud}
      columns={selectionColumns}
      tableTitle="Leave Requests"
      titleIcon="solar:calendar-date-broken"
      CreateModal={CreateLeaveModal}
      canExport={false}
      extraActions={
        canExportSummary ? (
          <AppButton
            {...guideAnchor('employee-leave-management.filters.export_summary')}
            pill
            variant="soft-success"
            size="sm"
            onClick={exportSummaryModal.show}
            icon="solar:download-minimalistic-broken"
            disabled={!crud.company}
          >
            Export Summary
          </AppButton>
        ) : null
      }
      tableProps={{
        searchActions:
          crud.company && canBulkAction ? (
            <AppButton
              {...guideAnchor('employee-leave-management.multi_select')}
              variant={selection.active ? 'danger' : 'outline-primary'}
              icon={
                selection.active
                  ? 'solar:close-circle-broken'
                  : 'solar:checklist-minimalistic-broken'
              }
              onClick={selection.toggle}
            >
              {selection.active ? 'Cancel Selection' : 'Multi-Select'}
            </AppButton>
          ) : null,
        bulkActionsSection:
          selection.active && canBulkAction ? (
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <span className="fs-13 text-muted">
                {selection.validIds.length} request
                {selection.validIds.length === 1 ? '' : 's'} selected
              </span>
              {canApprove && (
                <AppButton
                  {...guideAnchor('employee-leave-management.bulk_approve')}
                  variant="success"
                  size="sm"
                  icon="solar:check-circle-broken"
                  onClick={() => handleOpenBulkAction('approve')}
                  disabled={!selection.validIds.length}
                >
                  Bulk Approve
                </AppButton>
              )}
              {canReject && (
                <AppButton
                  {...guideAnchor('employee-leave-management.bulk_reject')}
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
    >
      {exportSummaryModal.open && (
        <ExportLeaveSummaryModal
          show={exportSummaryModal.open}
          onHide={exportSummaryModal.hide}
          companies={crud.companies}
          selectedCompany={crud.company}
        />
      )}

      {bulkActionModal.open && (
        <BulkActionModal
          show={bulkActionModal.open}
          onHide={bulkActionModal.hide}
          action={bulkActionType}
          selectedRows={selection.validRows}
          guideId="employee-leave-management.bulk"
          {...buildLeaveBulkActionConfig({ action: bulkActionType, rows: selection.validRows })}
          onSuccess={() => {
            selection.clear();
            crud.refetch();
          }}
        />
      )}
    </CrudListPage>
  );
}
