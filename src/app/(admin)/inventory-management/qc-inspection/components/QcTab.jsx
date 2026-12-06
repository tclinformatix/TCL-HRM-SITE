'use client';

import { useCallback, useMemo } from 'react';
import { Form } from 'react-bootstrap';
import { AppButton, CrudListPage, showToast, useCrudList, useModal } from '@/core';
import BulkSubmitModal from '@/components/bulk/BulkSubmitModal';
import useRowSelection from '@/hooks/useRowSelection';
import { openPdfPreview } from '@/utils/openPdfPreview';
import { QC_BULK_SPEC, qcApi, qcBulkApi } from '../utils/qcApi';
import { QC_INSPECTION_CONFIG } from '../config/module.config';
import { useQcTableConfig } from '../hooks/useQcTableConfig';
import CreateQcModal from '../modals/CreateQcModal';

export function QcTab() {
  const crud = useCrudList(QC_INSPECTION_CONFIG, qcApi);
  const { columns: baseColumns } = useQcTableConfig();
  const bulkSubmitModal = useModal();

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
      openPdfPreview({ source: qcApi.pdfPreviewSource, id: row.id });
      showToast('QC Inspection report opened in a new tab.', 'success');
    } catch (err) {
      showToast(err?.message || 'Failed to export QC Inspection report to PDF.', 'danger');
    }
  }, []);

  const actions = useMemo(
    () => [
      { key: 'view' },
      {
        key: 'exportPdf',
        label: 'Inspection Report PDF',
        title: 'View QC Inspection Report PDF',
        icon: 'solar:file-download-broken',
        variant: 'soft-success',
        visible: Boolean(crud.can?.export),
        onClick: handleExportPdf,
      },
      { key: 'history' },
    ],
    [crud.can?.export, handleExportPdf]
  );

  const bulkConfig = useMemo(
    () => ({
      api: qcBulkApi,
      title: 'Bulk Upload Inspection Results',
      historyTitle: 'QC Inspection Bulk Upload History',
      extraItems: crud.can?.bulkSubmit
        ? [
            {
              label: selection.validIds.length
                ? `Submit Selected (${selection.validIds.length})`
                : 'Bulk Submit Drafts',
              subtitle: selection.validIds.length
                ? `Submit ${selection.validIds.length} draft inspection${
                    selection.validIds.length === 1 ? '' : 's'
                  } for approval`
                : 'Select draft inspections from the table first',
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
      title={false}
      config={QC_INSPECTION_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      CreateModal={CreateQcModal}
      createModalProps={{
        companyId: crud.company,
        initialGrnId: crud.filterValues?.grn || '',
      }}
      createLabel="Create Inspection"
      bulkUpload={bulkConfig}
      titleIcon="solar:shield-check-broken"
      tableTitle="All QC Inspections"
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select A Company To Load Quality Control Inspection Records.',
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
      <BulkSubmitModal
        show={bulkSubmitModal.open}
        onHide={bulkSubmitModal.hide}
        api={qcBulkApi}
        company={crud.company}
        spec={QC_BULK_SPEC}
        ids={selection.validIds}
        documentLabel="QC inspection"
        title="Submit QC Inspections for Approval"
        onCompleted={() => {
          selection.clear();
          if (selection.active) selection.toggle();
          crud.refetch();
        }}
      />
    </CrudListPage>
  );
}

export default QcTab;
