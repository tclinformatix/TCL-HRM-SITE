'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { Col } from 'react-bootstrap';
import {
  useCrudList,
  CrudListPage,
  useModal,
  useRowSelection,
  makeSelectionColumn,
  UniversalDatePicker,
  AppButton,
  showToast,
} from '@/core';
import { guideAnchor } from '@/guidance/anchor';

import { EMPLOYEE_LEAVE_MANAGEMENT_CONFIG } from './config/module.config';
import { leaveManagementApi } from './utils/leaveManagementApi';
import { useLeaveManagementTableConfig } from './hooks/useLeaveManagementTableConfig';
import CreateLeaveModal from './modals/CreateLeaveModal';
import EditLeaveModal from './modals/EditLeaveModal';
import ExportLeaveSummaryModal from './modals/ExportLeaveSummaryModal';
import BulkLeaveActionModal from './modals/BulkLeaveActionModal';

export default function LeaveManagementPage() {
  const crud = useCrudList(EMPLOYEE_LEAVE_MANAGEMENT_CONFIG, leaveManagementApi, {
    defaultPageSize: 20,
    extraFilterKeys: ['start_date', 'end_date'],
  });

  const { columns } = useLeaveManagementTableConfig({
    basePath: EMPLOYEE_LEAVE_MANAGEMENT_CONFIG.basePath,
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

  const canApprove = crud.can?.approve !== false;
  const canReject = crud.can?.reject !== false;
  const canBulkAction = canApprove || canReject;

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
      EditModal={EditLeaveModal}
      canExport={false}
      extraActions={
        crud.can?.export !== false ? (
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
      extraFilters={
        <>
          <Col xs={12} xl={3} lg={3} md={6}>
            <UniversalDatePicker
              label="Start Date"
              value={crud.filterValues?.start_date || ''}
              onChange={(e) => crud.handleFilterChange('start_date', e.target.value)}
              disabled={!crud.company}
            />
          </Col>
          <Col xs={12} xl={3} lg={3} md={6}>
            <UniversalDatePicker
              label="End Date"
              value={crud.filterValues?.end_date || ''}
              min={crud.filterValues?.start_date || undefined}
              onChange={(e) => crud.handleFilterChange('end_date', e.target.value)}
              disabled={!crud.company}
            />
          </Col>
        </>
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
      <ExportLeaveSummaryModal
        show={exportSummaryModal.open}
        onHide={exportSummaryModal.hide}
        companies={crud.companies}
        selectedCompany={crud.company}
      />

      <BulkLeaveActionModal
        show={bulkActionModal.open}
        onHide={bulkActionModal.hide}
        action={bulkActionType}
        selectedRows={selection.validRows}
        onSuccess={() => {
          selection.clear();
          crud.refetch();
        }}
      />
    </CrudListPage>
  );
}
