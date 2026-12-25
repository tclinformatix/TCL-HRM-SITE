'use client';

import { useCallback, useMemo } from 'react';
import { CrudListPage, useCrudList } from '@/core';
import { stockLedgerApi } from '../utils/stock-managementApi';
import { STOCK_LEDGER_CONFIG } from '../config/module.config';
import { useStockLedgerTableConfig } from '../hooks/useStockLedgerTableConfig';

export function StockLedgerTab() {
  const crud = useCrudList(STOCK_LEDGER_CONFIG, stockLedgerApi);
  const { columns } = useStockLedgerTableConfig();

  const handleRowFilterItem = useCallback(
    (row) => {
      if (row?.item) {
        crud.filterProps?.onFilterChange?.('item', String(row.item));
      }
    },
    [crud.filterProps]
  );

  const actions = useMemo(() => [], []);

  return (
    <CrudListPage
      title={false}
      config={STOCK_LEDGER_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      titleIcon="solar:book-2-broken"
      tableTitle="Inventory Stock Ledger"
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        onRowClick: handleRowFilterItem,
        selectCompanyText: 'Select a company to load inventory stock ledger history.',
      }}
    />
  );
}

export default StockLedgerTab;
