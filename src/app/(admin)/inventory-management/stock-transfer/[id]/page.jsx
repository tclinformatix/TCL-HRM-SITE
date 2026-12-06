'use client';

import { Suspense, useCallback, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { CrudDetailsPage, useModal, useToast } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { openPdfPreview } from '@/utils/openPdfPreview';
import { stockTransferApi } from '../utils/stockTransferApi';
import { STOCK_TRANSFER_CONFIG } from '../config/module.config';
import { STOCK_TRANSFER_DETAIL_CONFIG } from '../config/detail.config';
import StockTransferCreateModal from '../components/StockTransferCreateModal';
import ReverseStockTransferModal from '../components/ReverseStockTransferModal';
import LineItemsTable from '../components/LineItemsTable';

function StockTransferDetailContent() {
  const { id } = useParams();
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const reverseModal = useModal();
  const [reversing, setReversing] = useState(false);

  const detailConfig = useMemo(() => {
    const qs = searchParams.toString();
    return {
      ...STOCK_TRANSFER_DETAIL_CONFIG,
      fallbackUrl: qs
        ? `/inventory-management/stock-transfer?${qs}`
        : '/inventory-management/stock-transfer',
    };
  }, [searchParams]);

  const actions = useMemo(
    () => [
      {
        key: 'submit',
        visibleWhen: (record) => record?.status === 'DRAFT',
        confirm: {
          title: 'Submit Stock Transfer',
          message:
            'Submit this Stock Transfer for approval? This locks further edits and starts the signatory workflow.',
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
        label: 'Transfer Note PDF',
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
      openPdfPreview({ source: stockTransferApi.pdfPreviewSource, id });
      showToast('Stock transfer note opened in a new tab.', 'success');
    } catch (err) {
      showToast(err?.message || 'Failed to export the stock transfer note.', 'danger');
    }
  }, [id, showToast]);

  const handleReverseSubmit = useCallback(
    async (record, reason, reload) => {
      setReversing(true);
      try {
        const res = await stockTransferApi.reverse(record?.id || id, {
          reversal_reason: reason,
        });
        showToast(res?.message || 'Stock Transfer reversed successfully.', 'success');
        reverseModal.hide();
        await reload?.();
      } catch (err) {
        showToast(err?.message || 'Failed to reverse Stock Transfer.', 'danger');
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
      config={STOCK_TRANSFER_CONFIG}
      detailConfig={detailConfig}
      api={stockTransferApi}
      recordId={id}
      actions={actions}
      customHandlers={customHandlers}
      EditModal={StockTransferCreateModal}
      afterSections={({ record, can, reload }) => (
        <LineItemsTable
          isDraft={record?.status === 'DRAFT'}
          canUpdate={Boolean(can?.update)}
          companyId={record?.company || ''}
          sourceWarehouseId={record?.source_warehouse || ''}
          destinationWarehouseId={record?.destination_warehouse || ''}
          requisitionId={record?.requisition || ''}
          transferId={record?.id || ''}
          onRefresh={reload}
          canAuditView={Boolean(can?.auditView)}
          canAuditViewModel={Boolean(can?.auditViewModel)}
        />
      )}
      extraModals={({ record, reload }) => (
        <ReverseStockTransferModal
          show={reverseModal.open}
          onHide={reverseModal.hide}
          onConfirm={(reason) => handleReverseSubmit(record, reason, reload)}
          submitting={reversing}
          transferNo={record?.transfer_no}
        />
      )}
    />
  );
}

export default function StockTransferDetailsPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Inventory Management"
          title="Stock Transfer Details"
          message="Loading stock transfer details…"
        />
      }
    >
      <StockTransferDetailContent />
    </Suspense>
  );
}
