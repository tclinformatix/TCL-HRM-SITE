'use client';

import { useCallback, useMemo } from 'react';
import { CrudListPage, showToast, useCrudList } from '@/core';
import { openPdfPreview } from '@/utils/openPdfPreview';
import { stockAdjustmentApi } from '../utils/stockAdjustmentApi';
import { STOCK_ADJUSTMENT_CONFIG } from '../config/module.config';
import { useStockAdjustmentTableConfig } from '../hooks/useStockAdjustmentTableConfig';
import StockAdjustmentCreateModal from './StockAdjustmentCreateModal';

export function StockAdjustmentTab() {
  const crud = useCrudList(STOCK_ADJUSTMENT_CONFIG, stockAdjustmentApi);
  const { columns } = useStockAdjustmentTableConfig();

  const handleExportPdf = useCallback((row) => {
    if (!row?.id) return;
    try {
      openPdfPreview({ source: stockAdjustmentApi.pdfPreviewSource, id: row.id });
      showToast('Stock adjustment receipt opened in a new tab.', 'success');
    } catch (err) {
      showToast(err?.message || 'Failed to export stock adjustment receipt.', 'danger');
    }
  }, []);

  const actions = useMemo(
    () => [
      { key: 'view' },
      {
        key: 'delete',
        visibleWhen: (row) => row?.status === 'DRAFT',
      },
      {
        key: 'export',
        label: 'Adjustment Receipt PDF',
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
      title={false}
      config={STOCK_ADJUSTMENT_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      titleIcon="solar:tuning-2-broken"
      tableTitle="All Stock Adjustments"
      CreateModal={StockAdjustmentCreateModal}
      createModalProps={{ companyId: crud.company }}
      createLabel="Create Stock Adjustment"
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select a company to load stock adjustments.',
      }}
    />
  );
}

export default StockAdjustmentTab;
