'use client';

import { useCallback, useMemo } from 'react';
import {
  AppButton,
  CrudListPage,
  makeSelectionColumn,
  openPdfPreview,
  showToast,
  useCrudList,
  useRowSelection,
} from '@/core';
import { QC_BULK_SPEC, qcApi, qcBulkApi } from '../utils/qcApi';
import { QC_INSPECTION_CONFIG } from '../config/module.config';
import { useQcTableConfig } from '../hooks/useQcTableConfig';
import CreateQcModal from '../modals/CreateQcModal';

export function QcTab() {
  const crud = useCrudList(QC_INSPECTION_CONFIG, qcApi);
  const { columns: baseColumns } = useQcTableConfig();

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
    }),
    []
  );

  const bulkSubmitConfig = useMemo(
    () => ({
      spec: QC_BULK_SPEC,
      ids: selection.validIds,
      active: selection.active,
      documentLabel: 'QC inspection',
      title: 'Submit QC Inspections for Approval',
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
      title={false}
      config={QC_INSPECTION_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      CreateModal={CreateQcModal}
      createModalProps={{
        initialGrnId: crud.filterValues?.grn || '',
      }}
      createLabel="Create Inspection"
      bulkUpload={bulkConfig}
      bulkSubmit={bulkSubmitConfig}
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
      }}
    />
  );
}

export default QcTab;
