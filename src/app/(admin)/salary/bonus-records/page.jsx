'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { Col } from 'react-bootstrap';
import { useCrudList, CrudListPage, useModal, AppButton, showToast } from '@/core';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import BulkActionsDropdown from '@/components/bulk/BulkActionsDropdown';
import BulkUploadModal from '@/components/bulk/BulkUploadModal';
import BulkJobHistoryModal from '@/components/bulk/BulkJobHistoryModal';
import useRowSelection from '@/hooks/useRowSelection';
import makeSelectionColumn from '@/components/table/SelectionColumn';

import { BONUS_RECORD_CONFIG } from './config/module.config';
import { bonusRecordsApi, bonusRecordsBulkApi } from './utils/bonusRecordsApi';
import { useBonusRecordsTableConfig } from './hooks/useBonusRecordsTableConfig';
import CreateBonusRecordModal from './modals/CreateBonusRecordModal';
import BulkBonusActionModal from './modals/BulkBonusActionModal';

/**
 * Bonus Records List Page
 *
 * Implemented with universal CrudListPage:
 * - Declarative RBAC permission guard & TanStack Query lifecycle
 * - Decoupled action toolbar with Create & Model History
 * - Multi-select and bulk approval/rejection for pending records
 * - Dedicated collapsible CrudFilterPanel with employee, bonus_type, pay_period, status, and date range filters
 * - Integrated BulkUploadModal, BulkJobHistoryModal, and BulkBonusActionModal
 */
export default function BonusRecordsPage() {
  const crud = useCrudList(BONUS_RECORD_CONFIG, bonusRecordsApi, {
    extraFilterKeys: ['bonus_date_from', 'bonus_date_to'],
    recordLabel: (row) =>
      row?.employee_details?.employee_full_name ||
      row?.employee_full_name ||
      row?.employee ||
      'Bonus Record',
  });

  const {
    company,
    companies,
    records,
    refetch,
    filterValues,
    handleFilterChange,
    can,
  } = crud;

  // Modals
  const bulkUploadModal = useModal();
  const bulkHistoryModal = useModal();
  const bulkActionModal = useModal();
  const [bulkActionType, setBulkActionType] = useState('approve'); // 'approve' | 'reject'

  // Table Columns & Row Actions
  const { columns, actions } = useBonusRecordsTableConfig();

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
      config={BONUS_RECORD_CONFIG}
      crud={crud}
      columns={selectionColumns}
      actions={actions}
      titleIcon="solar:gift-broken"
      emptyText="No bonus records found."
      extraFilters={
        <>
          <Col xs={12} xl={3} lg={3} md={6}>
            <UniversalDatePicker
              label="Bonus Date From"
              value={filterValues.bonus_date_from || ''}
              onChange={(e) => handleFilterChange('bonus_date_from', e.target.value)}
              disabled={!company}
            />
          </Col>
          <Col xs={12} xl={3} lg={3} md={6}>
            <UniversalDatePicker
              label="Bonus Date To"
              value={filterValues.bonus_date_to || ''}
              onChange={(e) => handleFilterChange('bonus_date_to', e.target.value)}
              disabled={!company}
            />
          </Col>
        </>
      }
      extraActions={
        <BulkActionsDropdown
          can={can}
          onUpload={bulkUploadModal.show}
          onHistory={bulkHistoryModal.show}
          disabled={!company}
        />
      }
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
      CreateModal={(modalProps) => (
        <CreateBonusRecordModal
          {...modalProps}
          companies={companies}
          preselectedCompany={company}
          onSuccess={refetch}
        />
      )}
    >
      {/* Bulk Upload Modal */}
      <BulkUploadModal
        show={bulkUploadModal.open}
        onHide={bulkUploadModal.hide}
        api={bonusRecordsBulkApi}
        company={company}
        can={can}
        title="Bulk Upload Bonus Records"
        onCompleted={refetch}
      />

      {/* Bulk Job History Modal */}
      <BulkJobHistoryModal
        show={bulkHistoryModal.open}
        onHide={bulkHistoryModal.hide}
        api={bonusRecordsBulkApi}
        company={company}
        title="Bonus Records Bulk Upload History"
        onCompleted={refetch}
      />

      {/* Bulk Approve / Reject Modal */}
      <BulkBonusActionModal
        show={bulkActionModal.open}
        onHide={bulkActionModal.hide}
        action={bulkActionType}
        selectedRows={selection.validRows}
        onSuccess={() => {
          selection.clear();
          refetch();
        }}
      />
    </CrudListPage>
  );
}