'use client';

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ActionConfirmModal,
  CrudDetailsPage,
  FEATURE_KEYS,
  useModal,
  useToast,
} from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { openPdfPreview } from '@/utils/openPdfPreview';
import { qcApi } from '../utils/qcApi';
import { QC_INSPECTION_CONFIG } from '../config/module.config';
import { QC_INSPECTION_DETAIL_CONFIG } from '../config/detail.config';
import { validateQcResultLines } from '../config/form.config';
import { QcLineItemsSection } from '../components/QcLineItemsSection';

const normalizeLineRows = (lines = []) =>
  lines.map((line) => ({
    id: line.id,
    line_id: line.id,
    item_name: line.item_name,
    item_sku: line.item_sku,
    received_quantity: line.received_quantity || '0.000',
    quantity: line.quantity,
    unit_cost: line.unit_cost,
    unit_price: line.unit_price,
    gross_amount: line.gross_amount,
    tax_amount: line.tax_amount,
    line_total: line.line_total,
    inspected_quantity: line.inspected_quantity || '',
    accepted_quantity: line.accepted_quantity || '',
    rejected_quantity: line.rejected_quantity || '',
    disposition: line.disposition || '',
    disposition_display: line.disposition_display || '',
    defect_reason: line.defect_reason || '',
    price_adjustment: line.price_adjustment || '0.000',
    remarks: line.remarks || '',
  }));

function QcDetailLinesPanel({
  record,
  can,
  reload,
  dispositionOptions,
  qcId,
  recordConfirmModal,
  submitting,
  setSubmitting,
}) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [lineItemsData, setLineItemsData] = useState(() =>
    normalizeLineRows(record?.line_items || [])
  );
  const [searchText, setSearchText] = useState('');

  useEffect(() => {
    if (!isEditing && record?.line_items) {
      setLineItemsData(normalizeLineRows(record.line_items));
    }
  }, [record?.id, record?.status, record?.line_items, isEditing]);

  const handleSubmitEdit = useCallback(
    (e) => {
      if (e && typeof e.preventDefault === 'function') e.preventDefault();
      const validationError = validateQcResultLines(lineItemsData);
      if (validationError) {
        showToast(validationError, 'warning');
        return;
      }
      recordConfirmModal.show();
    },
    [lineItemsData, recordConfirmModal, showToast]
  );

  const handleConfirmRecordResult = useCallback(async () => {
    recordConfirmModal.hide();
    setSubmitting(true);
    try {
      const linesPayload = lineItemsData.map((line) => ({
        line_id: Number(line.line_id),
        inspected_quantity: Number(line.inspected_quantity),
        accepted_quantity: Number(line.accepted_quantity),
        rejected_quantity: Number(line.rejected_quantity),
        disposition: line.disposition || null,
        defect_reason: line.defect_reason ? line.defect_reason.trim() : null,
        price_adjustment: line.price_adjustment ? Number(line.price_adjustment) : 0,
        remarks: line.remarks ? line.remarks.trim() : null,
      }));

      await qcApi.recordResult(record?.id || qcId, {
        inspection_type: record?.inspection_type || 'FULL',
        overall_remarks: record?.overall_remarks || null,
        lines: linesPayload,
      });
      showToast('QC Inspection results recorded successfully.', 'success');
      setIsEditing(false);
      await queryClient.invalidateQueries({ queryKey: [FEATURE_KEYS.QC_INSPECTION] });
      await reload?.();
    } catch (err) {
      showToast(err?.message || 'Failed to record QC results.', 'danger');
    } finally {
      setSubmitting(false);
    }
  }, [
    lineItemsData,
    qcId,
    queryClient,
    record?.id,
    record?.inspection_type,
    record?.overall_remarks,
    recordConfirmModal,
    reload,
    setSubmitting,
    showToast,
  ]);

  const filteredLineItems = useMemo(() => {
    if (!searchText.trim()) return lineItemsData;
    const q = searchText.toLowerCase();
    return lineItemsData.filter((li) => {
      const hay = `${li.item_name || ''} ${li.item_sku || ''} ${li.defect_reason || ''} ${li.remarks || ''} ${li.inspected_quantity || ''} ${li.accepted_quantity || ''} ${li.rejected_quantity || ''} ${li.disposition_display || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [lineItemsData, searchText]);

  return (
    <>
      <QcLineItemsSection
        isEditing={isEditing}
        setIsEditing={setIsEditing}
        setLineItemsData={setLineItemsData}
        filteredLineItems={filteredLineItems}
        dispositionOptions={dispositionOptions}
        submitting={submitting}
        searchText={searchText}
        setSearchText={setSearchText}
        canUpdate={Boolean(can?.update)}
        canAuditView={Boolean(can?.auditView)}
        canAuditViewModel={Boolean(can?.auditViewModel)}
        status={record?.status || ''}
        handleSubmitEdit={handleSubmitEdit}
        handleCancelEdit={() => {
          setLineItemsData(normalizeLineRows(record?.line_items || []));
          setIsEditing(false);
        }}
      />

      <ActionConfirmModal
        show={recordConfirmModal.open}
        onHide={() => !submitting && recordConfirmModal.hide()}
        onConfirm={handleConfirmRecordResult}
        title="Record Inspection Results"
        actionName="Confirm & Save"
        variant="primary"
        icon="solar:shield-check-broken"
        message="Are you sure you want to save these QC inspection results? Please verify accepted/rejected quantities and dispositions carefully."
        itemName={record?.qc_no}
        submitting={submitting}
      />
    </>
  );
}

function QcDetailsContent() {
  const { id } = useParams();
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const recordConfirmModal = useModal();
  const [submitting, setSubmitting] = useState(false);

  const detailConfig = useMemo(() => {
    const qs = searchParams.toString();
    return {
      ...QC_INSPECTION_DETAIL_CONFIG,
      fallbackUrl: qs
        ? `/inventory-management/qc-inspection?${qs}`
        : '/inventory-management/qc-inspection',
    };
  }, [searchParams]);

  const { data: staticMeta } = useQuery({
    queryKey: [FEATURE_KEYS.QC_INSPECTION, 'static-dispositions'],
    queryFn: () => qcApi.getUtils({ static: 'true' }),
    staleTime: Infinity,
  });

  const dispositionOptions = useMemo(
    () =>
      Object.entries(staticMeta?.qc_line_disposition || {}).map(([value, label]) => ({
        value,
        label,
      })),
    [staticMeta?.qc_line_disposition]
  );

  const handleExportPdf = useCallback(() => {
    if (!id) return;
    try {
      openPdfPreview({ source: qcApi.pdfPreviewSource, id });
      showToast('QC Inspection report opened in a new tab.', 'success');
    } catch (err) {
      showToast(err?.message || 'Failed to export QC Inspection report to PDF.', 'danger');
    }
  }, [id, showToast]);

  const actions = useMemo(
    () => [
      {
        key: 'submit',
        visibleWhen: (record) => record?.status === 'DRAFT',
        confirm: {
          title: 'Submit QC Inspection',
          message:
            'Submit this QC Inspection for approval? This locks further edits, releases passed stock, and raises any supplier debit notes.',
          confirmLabel: 'Submit',
          variant: 'success',
          irreversible: false,
        },
      },
      {
        key: 'export',
        label: 'Inspection Report PDF',
        icon: 'solar:file-download-broken',
      },
      { key: 'history' },
    ],
    []
  );

  const customHandlers = useMemo(
    () => ({
      export: handleExportPdf,
    }),
    [handleExportPdf]
  );

  return (
    <CrudDetailsPage
      config={QC_INSPECTION_CONFIG}
      detailConfig={detailConfig}
      api={qcApi}
      recordId={id}
      actions={actions}
      customHandlers={customHandlers}
      afterSections={({ record, can, reload }) => (
        <QcDetailLinesPanel
          record={record}
          can={can}
          reload={reload}
          dispositionOptions={dispositionOptions}
          qcId={id}
          recordConfirmModal={recordConfirmModal}
          submitting={submitting}
          setSubmitting={setSubmitting}
        />
      )}
    />
  );
}

export default function QcDetailsPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Inventory Management"
          title="QC Inspection Details"
          message="Loading QC inspection details…"
        />
      }
    >
      <QcDetailsContent />
    </Suspense>
  );
}
