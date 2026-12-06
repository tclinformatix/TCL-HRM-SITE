'use client';

import { Suspense, useCallback, useMemo, useState } from 'react';
import { Form } from 'react-bootstrap';
import { useRouter } from 'next/navigation';
import {
  AppButton,
  CrudListPage,
  RichActionDropdown,
  applyServerErrors,
  showToast,
  useCrudList,
  useModal,
} from '@/core';
import BulkJobHistoryModal from '@/components/bulk/BulkJobHistoryModal';
import BulkSubmitModal from '@/components/bulk/BulkSubmitModal';
import LoadingComponent from '@/components/ui/LoadingComponent';
import useBulkJobFocus from '@/hooks/useBulkJobFocus';
import useRowSelection from '@/hooks/useRowSelection';
import { openPdfPreview } from '@/utils/openPdfPreview';
import { GRN_BULK_SPECS, grnApi, grnBulkApi } from './utils/grnApi';
import { MANAGE_METERIALS_RECEIVED_CONFIG } from './config/module.config';
import { useGrnTableConfig } from './hooks/useGrnTableConfig';
import CreateGrnModal from './modals/CreateGrnModal';
import CreateGeneralGrnModal from './modals/CreateGeneralGrnModal';

function GrnListContent() {
  const router = useRouter();
  const crud = useCrudList(MANAGE_METERIALS_RECEIVED_CONFIG, grnApi, {
    extraFilterKeys: ['challan'],
  });
  const { columns: baseColumns } = useGrnTableConfig();

  const createPoModal = useModal();
  const createGeneralModal = useModal();
  const bulkSubmitModal = useModal();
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
      const mapped = form?.setError ? applyServerErrors(err, form.setError) : false;
      if (!mapped) {
        showToast(err?.message || 'Failed to create Materials Received record.', 'danger');
      }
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
      const mapped = form?.setError ? applyServerErrors(err, form.setError) : false;
      if (!mapped) {
        showToast(err?.message || 'Failed to create general items receipt.', 'danger');
      }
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

  const extraCreateAction = useMemo(() => {
    if (!crud.can?.create) return null;
    return (
      <RichActionDropdown
        id="grn-create-dropdown"
        label="Create Materials Received"
        icon="solar:add-circle-broken"
        variant="primary"
        disabled={!crud.company}
        title={!crud.company ? 'Select a company first' : undefined}
        items={[
          {
            label: 'From Purchase Order',
            subtitle: 'Receive against an approved purchase order',
            icon: 'solar:document-text-broken',
            iconVariant: 'primary',
            onClick: createPoModal.show,
            visible: Boolean(crud.can?.create),
          },
          {
            label: 'General Items from Requisition',
            subtitle: 'Receive non-budget requisition items into stock',
            icon: 'solar:box-broken',
            iconVariant: 'info',
            onClick: createGeneralModal.show,
            visible: Boolean(crud.can?.create),
          },
        ]}
      />
    );
  }, [crud.can?.create, crud.company, createPoModal.show, createGeneralModal.show]);

  const bulkConfig = useMemo(
    () => ({
      api: grnBulkApi,
      title: 'Bulk Upload Goods Receipts',
      historyTitle: 'Goods Receipt Bulk Upload History',
      extraItems: crud.can?.bulkSubmit
        ? [
            {
              label: selection.validIds.length
                ? `Submit Selected (${selection.validIds.length})`
                : 'Bulk Submit Drafts',
              subtitle: selection.validIds.length
                ? `Submit ${selection.validIds.length} draft receipt${
                    selection.validIds.length === 1 ? '' : 's'
                  } for approval`
                : 'Select draft receipts from the table first',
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
      config={MANAGE_METERIALS_RECEIVED_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      extraFilters={challanExtraFilter}
      extraActions={extraCreateAction}
      bulkUpload={bulkConfig}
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
      <CreateGrnModal
        show={createPoModal.open}
        onHide={createPoModal.hide}
        onSubmit={handleCreatePo}
        companyId={crud.company}
        submitting={submitting}
      />

      <CreateGeneralGrnModal
        show={createGeneralModal.open}
        onHide={createGeneralModal.hide}
        onSubmit={handleCreateFromRequisition}
        companyId={crud.company}
        submitting={submitting}
      />

      <BulkSubmitModal
        show={bulkSubmitModal.open}
        onHide={bulkSubmitModal.hide}
        api={grnBulkApi}
        company={crud.company}
        spec={GRN_BULK_SPECS.purchaseOrder}
        ids={selection.validIds}
        documentLabel="goods receipt"
        title="Submit Goods Receipts for Approval"
        onCompleted={() => {
          selection.clear();
          if (selection.active) selection.toggle();
          crud.refetch();
        }}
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

export default function GrnPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Inventory Management"
          title="Materials Received Management"
          message="Loading materials received records…"
        />
      }
    >
      <GrnListContent />
    </Suspense>
  );
}
