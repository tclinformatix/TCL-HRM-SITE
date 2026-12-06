'use client';

import { Suspense, useCallback, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { CrudDetailsPage, useModal, useToast } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { openPdfPreview } from '@/utils/openPdfPreview';
import { stockAdjustmentApi } from '../utils/stockAdjustmentApi';
import { STOCK_ADJUSTMENT_CONFIG } from '../config/module.config';
import { STOCK_ADJUSTMENT_DETAIL_CONFIG } from '../config/detail.config';
import StockAdjustmentCreateModal from '../components/StockAdjustmentCreateModal';
import ReverseStockAdjustmentModal from '../components/ReverseStockAdjustmentModal';
import LineItemsTable from '../components/LineItemsTable';

function StockAdjustmentDetailContent() {
  const { id } = useParams();
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const reverseModal = useModal();
  const [reversing, setReversing] = useState(false);

  const detailConfig = useMemo(() => {
    const qs = searchParams.toString();
    return {
      ...STOCK_ADJUSTMENT_DETAIL_CONFIG,
      fallbackUrl: qs
        ? `/inventory-management/stock-adjustment?${qs}&tab=adjustment`
        : '/inventory-management/stock-adjustment?tab=adjustment',
    };
  }, [searchParams]);

  const actions = useMemo(
    () => [
      {
        key: 'submit',
        visibleWhen: (record) => record?.status === 'DRAFT',
        confirm: {
          title: 'Submit Stock Adjustment',
          message:
            'Submit this Stock Adjustment for approval? This locks further edits and starts the signatory workflow.',
          confirmLabel: 'Submit',
          variant: 'success',
          irreversible: false,
        },
      },
      {
        key: 'edit',
        visibleWhen: (record) => record?.status === 'DRAFT',
      },
      {
        key: 'export',
        label: 'Receipt PDF',
        icon: 'solar:file-download-broken',
      },
      {
        key: 'reverse',
        visibleWhen: (record) => record?.status === 'APPROVED' && !record?.is_reversed,
      },
      {
        key: 'delete',
        visibleWhen: (record) => record?.status === 'DRAFT',
      },
      { key: 'history' },
    ],
    []
  );

  const handleExportPdf = useCallback(() => {
    if (!id) return;
    try {
      openPdfPreview({ source: stockAdjustmentApi.pdfPreviewSource, id });
      showToast('Stock adjustment receipt opened in a new tab.', 'success');
    } catch (err) {
      showToast(err?.message || 'Failed to export stock adjustment receipt.', 'danger');
    }
  }, [id, showToast]);

  const handleReverseSubmit = useCallback(
    async (record, reason, reload) => {
      setReversing(true);
      try {
        const res = await stockAdjustmentApi.reverse(record?.id || id, {
          reversal_reason: reason,
        });
        showToast(res?.message || 'Stock Adjustment reversed successfully.', 'success');
        reverseModal.hide();
        await reload?.();
      } catch (err) {
        showToast(err?.message || 'Failed to reverse Stock Adjustment.', 'danger');
      } finally {
        setReversing(false);
      }
    },
    [id, reverseModal, showToast]
  );

  const customHandlers = useMemo(
    () => ({
      reverse: reverseModal.show,
      export: handleExportPdf,
    }),
    [reverseModal.show, handleExportPdf]
  );

  return (
    <CrudDetailsPage
      config={STOCK_ADJUSTMENT_CONFIG}
      detailConfig={detailConfig}
      api={stockAdjustmentApi}
      recordId={id}
      actions={actions}
      customHandlers={customHandlers}
      EditModal={StockAdjustmentCreateModal}
      afterSections={({ record, can, reload }) => (
        <LineItemsTable
          isDraft={record?.status === 'DRAFT'}
          canUpdate={Boolean(can?.update)}
          companyId={record?.company || ''}
          warehouseId={record?.warehouse || ''}
          adjustmentId={record?.id || ''}
          onRefresh={reload}
          canAuditView={Boolean(can?.auditView)}
          canAuditViewModel={Boolean(can?.auditViewModel)}
        />
      )}
      extraModals={({ record, reload }) => (
        <ReverseStockAdjustmentModal
          show={reverseModal.open}
          onHide={reverseModal.hide}
          onConfirm={(reason) => handleReverseSubmit(record, reason, reload)}
          submitting={reversing}
          adjustmentNo={record?.adjustment_no}
        />
      )}
    />
  );
}

export default function StockAdjustmentDetailsPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Inventory Management"
          title="Stock Adjustment Details"
          message="Loading stock adjustment details…"
        />
      }
    >
      <StockAdjustmentDetailContent />
    </Suspense>
  );
}
