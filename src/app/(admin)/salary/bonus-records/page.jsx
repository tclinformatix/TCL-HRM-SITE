'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Col, Row } from 'react-bootstrap';

import PageAccessGuard from '@/components/guards/PageAccessGuard';
import ModuleStateGuard from '@/components/guards/ModuleStateGuard';
import PageTitle from '@/components/ui/PageTitle';
import { useModal } from '@/hooks/useModalView';
import { useFeaturePermissions } from '@/context/PermissionsStore';
import useCrudList from '@/hooks/useCrudList';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import SmartTableSection from '@/components/table/SmartTableSection';
import CrudFilterBar from '@/components/crud/CrudFilterBar';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import BulkActionsDropdown from '@/components/bulk/BulkActionsDropdown';
import BulkUploadModal from '@/components/bulk/BulkUploadModal';
import BulkJobHistoryModal from '@/components/bulk/BulkJobHistoryModal';
import AppButton from '@/components/ui/AppButton';
import useRowSelection from '@/hooks/useRowSelection';
import makeSelectionColumn from '@/components/table/SelectionColumn';
import { showToast } from '@/utils/toast';

import { BONUS_RECORD_CONFIG } from './config/module.config';
import { bonusRecordsApi, bonusRecordsBulkApi } from './utils/bonusRecordsApi';
import { useBonusRecordsTableConfig } from './hooks/useBonusRecordsTableConfig';
import CreateBonusRecordModal from './modals/CreateBonusRecordModal';
import BulkBonusActionModal from './modals/BulkBonusActionModal';

export default function BonusRecordsPage() {
  const router = useRouter();

  // 1. Declarative RBAC Permissions (Single Source of Truth)
  const { loading: permissionsLoading, can } = useFeaturePermissions(BONUS_RECORD_CONFIG);

  // 2. Standardized CRUD Listing Hook
  const {
    company,
    companies,
    companyLoading,
    records,
    pagination,
    tableLoading,
    apiError,
    refetch,
    filterValues,
    handleFilterChange,
    filterProps,
    tableProps,
  } = useCrudList(BONUS_RECORD_CONFIG, bonusRecordsApi, {
    extraFilterKeys: ['bonus_date_from', 'bonus_date_to'],
  });

  // 3. Modals
  const createModal = useModal();
  const bulkUploadModal = useModal();
  const bulkHistoryModal = useModal();
  const bulkActionModal = useModal();
  const [bulkActionType, setBulkActionType] = useState('approve'); // 'approve' | 'reject'

  // 4. Record Actions Orchestrator (Details Navigation, History)
  const recordActions = useRecordActions({
    modelName: BONUS_RECORD_CONFIG.modelName,
    basePath: BONUS_RECORD_CONFIG.basePath,
    selectedCompany: company,
    urlCompanyKey: 'company_id',
    deleteApiFn: bonusRecordsApi.delete,
    historyApiFn: bonusRecordsApi.getHistory,
    modelHistoryApiFn: bonusRecordsApi.getModelHistory,
    recordLabel: (row) =>
      row?.employee_details?.employee_full_name ||
      row?.employee_full_name ||
      row?.employee ||
      'Bonus Record',
    onDeleteSuccess: refetch,
  });

  // 5. Table Columns & Row Actions
  const { columns, actions } = useBonusRecordsTableConfig({
    can,
    onView: recordActions.handleView,
    onHistory: recordActions.recordHistoryModal.show,
  });

  // 6. Multi-Select for Pending Records (Bulk Approve / Reject)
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
    <PageAccessGuard featureName={BONUS_RECORD_CONFIG.featureName} requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        initLoading={permissionsLoading || companyLoading}
        title={BONUS_RECORD_CONFIG.title}
        subName={BONUS_RECORD_CONFIG.category}
      >
        <PageTitle title={BONUS_RECORD_CONFIG.title} subName={BONUS_RECORD_CONFIG.category} />

        <Row>
          <Col xl={12}>
            {/* Standardized Declarative Filter Bar */}
            <CrudFilterBar
              {...filterProps}
              canCreate={can.create}
              canAuditViewModel={can.auditViewModel}
              onCreateClick={createModal.show}
              onOpenHistory={recordActions.modelHistoryModal.show}
              extraFilters={
                <>
                  <Col xs={12} sm={6} md={3} lg={2}>
                    <UniversalDatePicker
                      label="Bonus Date From"
                      value={filterValues.bonus_date_from || ''}
                      onChange={(e) => handleFilterChange('bonus_date_from', e.target.value)}
                      disabled={!company}
                    />
                  </Col>
                  <Col xs={12} sm={6} md={3} lg={2}>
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
            />

            {/* Standardized Smart Table Section */}
            <SmartTableSection
              {...tableProps}
              columns={selectionColumns}
              actions={actions}
              can={can}
              onRowClick={recordActions.handleView}
              isNavigation={true}
              searchActions={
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
                ) : null
              }
              bulkActionsSection={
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
                ) : null
              }
            />
          </Col>
        </Row>

        {/* Create Modal */}
        <CreateBonusRecordModal
          show={createModal.open}
          onHide={createModal.hide}
          companies={companies}
          preselectedCompany={company}
          onSuccess={refetch}
        />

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

        {/* Global Model and Row History Modals */}
        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  );
}