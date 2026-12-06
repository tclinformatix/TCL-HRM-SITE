'use client';

import { Suspense, useCallback, useMemo } from 'react';
import { Form } from 'react-bootstrap';
import {
  AppButton,
  CrudListPage,
  RichActionDropdown,
  showToast,
  useCrudList,
  useModal,
} from '@/core';
import BulkSubmitModal from '@/components/bulk/BulkSubmitModal';
import LoadingComponent from '@/components/ui/LoadingComponent';
import useRowSelection from '@/hooks/useRowSelection';
import { openPdfPreview } from '@/utils/openPdfPreview';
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

function MaterialIssueListContent() {
  const crud = useCrudList(MATERIAL_ISSUE_CONFIG, materialIssueApi);
  const { columns: baseColumns } = useMaterialIssueTable();

  const createFreeFormModal = useModal();
  const createFromReqModal = useModal();
  const createFromGrnModal = useModal();
  const bulkSubmitModal = useModal();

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
    return [
      {
        key: 'checkbox',
        label: (
          <Form.Check
            type="checkbox"
            checked={selection.isAllSelected}
            onChange={(e) => selection.selectAll(e.target.checked)}
            className="mb-0"
          />
        ),
        width: 40,
        render: (_, record) =>
          isDraft(record) ? (
            <Form.Check
              type="checkbox"
              checked={selection.selectedIds.includes(record.id)}
              onChange={(e) => selection.selectRow(record.id, e.target.checked)}
              onClick={(e) => e.stopPropagation()}
              className="mb-0"
            />
          ) : (
            <span className="text-muted">—</span>
          ),
      },
      ...baseColumns,
    ];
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

  const extraCreateAction = useMemo(() => {
    if (!crud.can?.create) return null;
    return (
      <RichActionDropdown
        id="material-issue-create-dropdown"
        label="Create Material Issue"
        icon="solar:add-circle-broken"
        variant="primary"
        disabled={!crud.company}
        title={!crud.company ? 'Select a company first' : undefined}
        items={[
          {
            label: 'Free-form',
            subtitle: 'Add Inventory items manually from stock balances.',
            icon: 'solar:document-broken',
            iconVariant: 'primary',
            onClick: createFreeFormModal.show,
            visible: Boolean(crud.can?.create),
          },
          {
            label: 'From Requisition',
            subtitle: 'Pre-fill Budgeted items from an approved requisition.',
            icon: 'solar:clipboard-list-broken',
            iconVariant: 'primary',
            onClick: createFromReqModal.show,
            visible: Boolean(crud.can?.create),
          },
          {
            label: 'From GRN',
            subtitle: 'Issue QC-released stock from a specific receipt.',
            icon: 'solar:box-broken',
            iconVariant: 'primary',
            onClick: createFromGrnModal.show,
            visible: Boolean(crud.can?.create),
          },
        ]}
      />
    );
  }, [
    crud.can?.create,
    crud.company,
    createFreeFormModal.show,
    createFromReqModal.show,
    createFromGrnModal.show,
  ]);

  const bulkConfig = useMemo(
    () => ({
      api: materialIssueBulkApi,
      title: 'Bulk Upload Material Issues',
      historyTitle: 'Material Issue Bulk Upload History',
      extraItems: crud.can?.bulkSubmit
        ? [
            {
              label: selection.validIds.length
                ? `Submit Selected (${selection.validIds.length})`
                : 'Bulk Submit Drafts',
              subtitle: selection.validIds.length
                ? `Submit ${selection.validIds.length} draft issue${
                    selection.validIds.length === 1 ? '' : 's'
                  } for approval`
                : 'Select draft issues from the table first',
              icon: 'solar:file-send-broken',
              iconVariant: 'success',
              disabled: !selection.validIds.length,
              onClick: bulkSubmitModal.show,
            },
          ]
        : [],
    }),
    [crud.can?.bulkSubmit, selection.validIds.length, bulkSubmitModal.show]
  );

  return (
    <CrudListPage
      config={MATERIAL_ISSUE_CONFIG}
      crud={wrappedCrud}
      columns={columns}
      actions={actions}
      extraActions={extraCreateAction}
      bulkUpload={bulkConfig}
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
        bulkActionsSection: selection.active ? (
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <span className="fs-13 text-muted">
              {selection.validIds.length} draft{selection.validIds.length === 1 ? '' : 's'} selected
            </span>
            <AppButton
              variant="success"
              size="sm"
              onClick={bulkSubmitModal.show}
              disabled={!selection.validIds.length}
              icon="solar:file-send-broken"
              style={{ height: 32 }}
            >
              Submit for Approval
            </AppButton>
          </div>
        ) : null,
      }}
    >
      <CreateFreeFormModal
        show={createFreeFormModal.open}
        onHide={createFreeFormModal.hide}
        companyId={crud.company}
      />

      <CreateFromRequisitionModal
        show={createFromReqModal.open}
        onHide={createFromReqModal.hide}
        companyId={crud.company}
      />

      <CreateFromGrnModal
        show={createFromGrnModal.open}
        onHide={createFromGrnModal.hide}
        companyId={crud.company}
      />

      <BulkSubmitModal
        show={bulkSubmitModal.open}
        onHide={bulkSubmitModal.hide}
        api={materialIssueBulkApi}
        company={crud.company}
        spec={MATERIAL_ISSUE_BULK_SPECS.freeform}
        ids={selection.validIds}
        documentLabel="material issue"
        title="Submit Material Issues for Approval"
        onCompleted={() => {
          selection.clear();
          if (selection.active) selection.toggle();
          crud.refetch();
        }}
      />
    </CrudListPage>
  );
}

export default function MaterialIssuePage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Inventory Management"
          title="Material Issue Management"
          message="Loading material issues…"
        />
      }
    >
      <MaterialIssueListContent />
    </Suspense>
  );
}
