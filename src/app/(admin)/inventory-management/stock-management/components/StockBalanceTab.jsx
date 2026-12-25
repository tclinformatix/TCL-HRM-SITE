'use client';

import { useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { CrudListPage, useCrudList } from '@/core';
import { stockBalanceApi } from '../utils/stock-managementApi';
import { STOCK_BALANCE_CONFIG } from '../config/module.config';
import { useStockBalanceTableConfig } from '../hooks/useStockBalanceTableConfig';

export function StockBalanceTab() {
  const router = useRouter();
  const crud = useCrudList(STOCK_BALANCE_CONFIG, stockBalanceApi);
  const { columns } = useStockBalanceTableConfig();

  const handleRowSelectToLedger = useCallback(
    (row) => {
      if (!row) return;
      const params = new URLSearchParams();
      params.set('tab', 'ledger');
      if (crud.company) params.set('company_id', String(crud.company));
      const itemId = row.item || row.item_id;
      const whId = row.warehouse || row.warehouse_id;
      if (itemId) params.set('item', String(itemId));
      if (whId) params.set('warehouse', String(whId));
      if (row.stock_status) params.set('stock_status', String(row.stock_status));
      router.push(`/inventory-management/stock-management?${params.toString()}`);
    },
    [crud.company, router]
  );

  const actions = useMemo(() => [{ key: 'history' }], []);

  return (
    <CrudListPage
      title={false}
      config={STOCK_BALANCE_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      titleIcon="solar:box-minimalistic-broken"
      tableTitle="Warehouse Stock Balances"
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        onRowClick: handleRowSelectToLedger,
        selectCompanyText: 'Select a company to load warehouse stock balances.',
      }}
    />
  );
}

export default StockBalanceTab;
