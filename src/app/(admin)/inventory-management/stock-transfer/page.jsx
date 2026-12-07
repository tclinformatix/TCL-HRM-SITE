'use client';

import { Suspense, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { CrudListPage, applyServerErrors, showToast, useCrudList } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { openPdfPreview } from '@/utils/openPdfPreview';
import { stockTransferApi } from './utils/stockTransferApi';
import { STOCK_TRANSFER_CONFIG } from './config/module.config';
import { useStockTransferTableConfig } from './hooks/useStockTransferTableConfig';
import StockTransferCreateModal from './components/StockTransferCreateModal';

function StockTransferListContent() {
  const router = useRouter();
  const crud = useCrudList(STOCK_TRANSFER_CONFIG, stockTransferApi);
  const { columns } = useStockTransferTableConfig();

  const handleExportPdf = useCallback((row) => {
    if (!row?.id) return;
    try {
      openPdfPreview({ source: stockTransferApi.pdfPreviewSource, id: row.id });
      showToast('Stock transfer note opened in a new tab.', 'success');
    } catch (err) {
      showToast(err?.message || 'Failed to export the stock transfer note.', 'danger');
    }
  }, []);

  const handleCreateSubmit = useCallback(
    async (payload, { createModal, setIsRedirecting, setSubmitting, form }) => {
      setSubmitting(true);
      try {
        const res = payload?.requisition_id
          ? await stockTransferApi.createFromRequisition(payload)
          : await stockTransferApi.create(payload);
        showToast(res?.message || 'Stock Transfer created successfully.', 'success');
        createModal.hide();
        crud.refetch();
        const newId = res?.data?.id || res?.id;
        if (newId) {
          setIsRedirecting(true);
          router.push(
            `/inventory-management/stock-transfer/${newId}${
              crud.company ? `?company_id=${encodeURIComponent(crud.company)}` : ''
            }`
          );
        }
      } catch (err) {
        if (!applyServerErrors(err, form?.setError)) {
          showToast(err?.message || 'Failed to create Stock Transfer.', 'danger');
        }
      } finally {
        setSubmitting(false);
      }
    },
    [crud, router]
  );

  const actions = useMemo(
    () => [
      { key: 'view' },
      {
        key: 'delete',
        visibleWhen: (row) => row?.status === 'DRAFT',
      },
      {
        key: 'export',
        label: 'Transfer Note PDF',
        icon: 'solar:file-download-broken',
        variant: 'soft-success',
        onClick: handleExportPdf,
      },
      { key: 'history' },
    ],
    [handleExportPdf]
  );

  return (
    <CrudListPage
      config={STOCK_TRANSFER_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      CreateModal={StockTransferCreateModal}
      createModalProps={{ companyId: crud.company }}
      onCreateSubmit={handleCreateSubmit}
      createLabel="New Stock Transfer"
      titleIcon="solar:transfer-horizontal-broken"
      tableTitle="All Stock Transfers"
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select A Company To Load Stock Transfers.',
      }}
    />
  );
}

export default function StockTransferPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Inventory Management"
          title="Stock Transfer"
          message="Loading stock transfers…"
        />
      }
    >
      <StockTransferListContent />
    </Suspense>
  );
}
