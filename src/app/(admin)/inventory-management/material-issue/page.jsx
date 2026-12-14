'use client';

import { useCallback, useMemo } from 'react';
import {
  AppButton,
  CrudListPage,
  makeSelectionColumn,
  openPdfPreview,
  showToast,
  useCrudList,
  useModal,
  useRowSelection,
} from '@/core';
import {
  MATERIAL_ISSUE_BULK_SPECS,
  materialIssueApi,
  materialIssueBulkApi,
} from './utils/materialIssueApi';
import { MATERIAL_ISSUE_CONFIG } from './config/module.config';
import { useMaterialIssueTable } from './hooks/useMaterialIssueTable';
import {
  CreateFreeFormModal,
  CreateFromRequisitionModal,
} from './components/MaterialIssueCreateModal';
import CreateFromGrnModal from './components/CreateFromGrnModal';

export default function MaterialIssuePage() {
  const crud = useCrudList(MATERIAL_ISSUE_CONFIG, materialIssueApi);
  const { columns: baseColumns } = useMaterialIssueTable();

  const createFreeFormModal = useModal();
  const createFromReqModal = useModal();
  const createFromGrnModal = useModal();

  // Clear dependent child filters when project filter changes
  const wrappedCrud = useMemo(
    () => ({
      ...crud,
      filterProps: {
        ...crud.filterProps,
        onFilterChange: (key, val) => {
          if (key === 'project') {
            crud.patchUrl({
              project: val || undefined,
              warehouse: undefined,
              requisition: undefined,
              page: '1',
            });
            return;
          }
          crud.filterProps?.onFilterChange?.(key, val);
        },
      },
    }),
    [crud]
  );

  const isDraft = useCallback(
    (row) => String(row?.status || '').toUpperCase() === 'DRAFT',
    []
  );
  const selection = useRowSelection(crud.records, isDraft);

  const columns = useMemo(() => {
    if (!selection.active) return baseColumns;
    return [makeSelectionColumn(selection, isDraft), ...baseColumns];
  }, [baseColumns, selection, isDraft]);

  const handleExportPdf = useCallback((row) => {
    if (!row?.id) return;
    try {
      openPdfPreview({ source: materialIssueApi.pdfPreviewSource, id: row.id });
      showToast('Material Issue receipt opened in a new tab.', 'success');
    } catch (err) {
      showToast(err?.message || 'Failed to export material issue receipt to PDF.', 'danger');
    }
  }, []);

  const actions = useMemo(
    () => [
      { key: 'view' },
      {
        key: 'delete',
        visibleWhen: (row) => String(row?.status || '').toUpperCase() === 'DRAFT',
      },
      {
        key: 'exportPdf',
        label: 'Receipt PDF',
        title: 'Download Receipt PDF',
        icon: 'solar:file-download-broken',
        variant: 'soft-success',
        visible: Boolean(crud.can?.export),
        onClick: handleExportPdf,
      },
      { key: 'history' },
    ],
    [crud.can?.export, handleExportPdf]
  );

  const createOptions = useMemo(
    () => [
      {
        label: 'Free-form',
        subtitle: 'Add Inventory items manually from stock balances.',
        icon: 'solar:document-broken',
        iconVariant: 'primary',
        onClick: createFreeFormModal.show,
      },
      {
        label: 'From Requisition',
        subtitle: 'Pre-fill Budgeted items from an approved requisition.',
        icon: 'solar:clipboard-list-broken',
        iconVariant: 'primary',
        onClick: createFromReqModal.show,
      },
      {
        label: 'From GRN',
        subtitle: 'Issue QC-released stock from a specific receipt.',
        icon: 'solar:box-broken',
        iconVariant: 'primary',
        onClick: createFromGrnModal.show,
      },
    ],
    [createFreeFormModal.show, createFromReqModal.show, createFromGrnModal.show]
  );

  const bulkConfig = useMemo(
    () => ({
      api: materialIssueBulkApi,
      title: 'Bulk Upload Material Issues',
      historyTitle: 'Material Issue Bulk Upload History',
    }),
    []
  );

  const bulkSubmitConfig = useMemo(
    () => ({
      spec: MATERIAL_ISSUE_BULK_SPECS.freeform,
      ids: selection.validIds,
      active: selection.active,
      documentLabel: 'material issue',
      title: 'Submit Material Issues for Approval',
      canSubmit: Boolean(crud.can?.bulkSubmit),
      onCompleted: () => {
        selection.clear();
        if (selection.active) selection.toggle();
      },
    }),
    [crud.can?.bulkSubmit, selection]
  );

  return (
    <CrudListPage
      config={MATERIAL_ISSUE_CONFIG}
      crud={wrappedCrud}
      columns={columns}
      actions={actions}
      createLabel="Create Material Issue"
      createOptions={createOptions}
      bulkUpload={bulkConfig}
      bulkSubmit={bulkSubmitConfig}
      titleIcon="solar:export-broken"
      tableTitle="All Material Issues"
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select a company to load material issues.',
        searchActions:
          crud.company && crud.can?.bulkSubmit ? (
            <AppButton
              variant={selection.active ? 'danger' : 'outline-primary'}
              size="sm"
              onClick={selection.toggle}
              icon={
                selection.active
                  ? 'solar:close-circle-broken'
                  : 'solar:checklist-minimalistic-broken'
              }
              style={{ height: 32 }}
            >
              {selection.active ? 'Cancel Selection' : 'Select Drafts'}
            </AppButton>
          ) : null,
      }}
    >
      <CreateFreeFormModal
        show={createFreeFormModal.open}
        onHide={createFreeFormModal.hide}
        onCreated={crud.refetch}
      />

      <CreateFromRequisitionModal
        show={createFromReqModal.open}
        onHide={createFromReqModal.hide}
        onCreated={crud.refetch}
      />

      <CreateFromGrnModal
        show={createFromGrnModal.open}
        onHide={createFromGrnModal.hide}
        onCreated={crud.refetch}
      />
    </CrudListPage>
  );
}
