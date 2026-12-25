'use client';

import { useCallback, useMemo, useState } from 'react';
import { Form } from 'react-bootstrap';
import { useRouter } from 'next/navigation';
import {
  AppButton,
  BulkJobHistoryModal,
  CrudListPage,
  handleFormError,
  makeSelectionColumn,
  openPdfPreview,
  showToast,
  useCrudList,
  useModal,
  useRowSelection,
} from '@/core';
import useBulkJobFocus from '@/hooks/useBulkJobFocus';
import { GRN_BULK_SPECS, grnApi, grnBulkApi } from './utils/grnApi';
import { MANAGE_METERIALS_RECEIVED_CONFIG } from './config/module.config';
import { useGrnTableConfig } from './hooks/useGrnTableConfig';
import CreateGrnModal from './modals/CreateGrnModal';
import CreateGeneralGrnModal from './modals/CreateGeneralGrnModal';

export default function GrnPage() {
  const router = useRouter();
  const crud = useCrudList(MANAGE_METERIALS_RECEIVED_CONFIG, grnApi, {
    extraFilterKeys: ['challan'],
  });
  const { columns: baseColumns } = useGrnTableConfig();

  const createPoModal = useModal();
  const createGeneralModal = useModal();
  const bulkJobFocus = useBulkJobFocus();

  const [submitting, setSubmitting] = useState(false);

  // Selection for bulk-submitting DRAFT GRNs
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
      openPdfPreview({ source: grnApi.pdfPreviewSource, id: row.id });
      showToast('Materials Received receipt opened in a new tab.', 'success');
    } catch (err) {
      showToast(err?.message || 'Failed to export the receipt to PDF.', 'danger');
    }
  }, []);

  const handleCreatePo = async (payload, form) => {
    setSubmitting(true);
    try {
      const res = await grnApi.create(payload);
      const grnData = res?.data || res;
      showToast('Materials Received record created successfully.', 'success');
      createPoModal.hide();
      if (grnData?.id) {
        const companyQs = crud.company ? `?company_id=${crud.company}` : '';
        router.push(`/inventory-management/manage-meterials-received/${grnData.id}${companyQs}`);
      } else {
        crud.refetch();
      }
    } catch (err) {
      handleFormError(err, form, 'Failed to create Materials Received record.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateFromRequisition = async (payload, form) => {
    setSubmitting(true);
    try {
      const res = await grnApi.createFromRequisition(payload);
      const grnData = res?.data || res;
      showToast('General items receipt created successfully.', 'success');
      createGeneralModal.hide();
      if (grnData?.id) {
        const companyQs = crud.company ? `?company_id=${crud.company}` : '';
        router.push(`/inventory-management/manage-meterials-received/${grnData.id}${companyQs}`);
      } else {
        crud.refetch();
      }
    } catch (err) {
      handleFormError(err, form, 'Failed to create general items receipt.');
    } finally {
      setSubmitting(false);
    }
  };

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

  const challanExtraFilter = useMemo(
    () => (
      <Form.Group className="h-100 w-100 d-flex flex-column">
        <Form.Label className="fs-12 text-muted mb-1">Challan No</Form.Label>
        <Form.Control
          type="text"
          className="form-control-md"
          style={{ height: 42 }}
          value={crud.filterValues?.challan || ''}
          onChange={(e) => crud.handleFilterChange('challan', e.target.value)}
          placeholder="Exact challan / invoice no"
          disabled={!crud.company}
        />
      </Form.Group>
    ),
    [crud]
  );

  const createOptions = useMemo(
    () => [
      {
        label: 'From Purchase Order',
        subtitle: 'Receive against an approved purchase order',
        icon: 'solar:document-text-broken',
        iconVariant: 'primary',
        onClick: createPoModal.show,
      },
      {
        label: 'General Items from Requisition',
        subtitle: 'Receive non-budget requisition items into stock',
        icon: 'solar:box-broken',
        iconVariant: 'info',
        onClick: createGeneralModal.show,
      },
    ],
    [createPoModal.show, createGeneralModal.show]
  );

  const bulkConfig = useMemo(
    () => ({
      api: grnBulkApi,
      title: 'Bulk Upload Goods Receipts',
      historyTitle: 'Goods Receipt Bulk Upload History',
    }),
    []
  );

  const bulkSubmitConfig = useMemo(
    () => ({
      spec: GRN_BULK_SPECS.purchaseOrder,
      ids: selection.validIds,
      active: selection.active,
      documentLabel: 'goods receipt',
      title: 'Submit Goods Receipts for Approval',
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
      config={MANAGE_METERIALS_RECEIVED_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      createLabel="Create Materials Received"
      createOptions={createOptions}
      extraFilters={challanExtraFilter}
      bulkUpload={bulkConfig}
      bulkSubmit={bulkSubmitConfig}
      titleIcon="solar:box-broken"
      tableTitle="All Materials Received"
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select A Company To Load Materials Received Records.',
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
      <CreateGrnModal
        show={createPoModal.open}
        onHide={createPoModal.hide}
        onSubmit={handleCreatePo}
        submitting={submitting}
      />

      <CreateGeneralGrnModal
        show={createGeneralModal.open}
        onHide={createGeneralModal.hide}
        onSubmit={handleCreateFromRequisition}
        submitting={submitting}
      />

      {bulkJobFocus.jobId && (
        <BulkJobHistoryModal
          show={Boolean(bulkJobFocus.jobId)}
          onHide={bulkJobFocus.clear}
          focusJobId={bulkJobFocus.jobId}
          api={grnBulkApi}
          company={crud.company}
          title="Goods Receipt Bulk Upload History"
          onCompleted={crud.refetch}
        />
      )}
    </CrudListPage>
  );
}
