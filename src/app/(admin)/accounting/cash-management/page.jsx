'use client';

import { Suspense, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CrudListPage, KpiStrip, formatAmount, useCrudList } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { cashApi } from './utils/cashApi';
import { CASH_MANAGEMENT_CONFIG } from './config/module.config';
import { CASH_FORM_CONFIG } from './config/form.config';
import { CASH_DETAIL_CONFIG } from './config/detail.config';
import { useTableConfig } from './hooks/useTableConfig';

function CashManagementContent() {
  const crud = useCrudList(CASH_MANAGEMENT_CONFIG, cashApi);
  const { columns } = useTableConfig();

  const { data: bankAccounts = [] } = useQuery({
    queryKey: ['cash-management-bank-accounts', crud.company],
    enabled: Boolean(crud.company),
    staleTime: 60_000,
    queryFn: () => cashApi.getBankAccounts(crud.company),
  });

  const enrichedItems = useMemo(() => {
    const records = crud.records || [];
    if (!bankAccounts.length) return records;
    const byId = new Map(bankAccounts.map((b) => [String(b.id), b]));
    return records.map((item) => {
      const details = byId.get(String(item.bank_account));
      if (!details) return item;
      return {
        ...item,
        bank_name: item.bank_name || details.bank_name || details.account_name,
        account_number: item.account_number || details.account_number,
      };
    });
  }, [crud.records, bankAccounts]);

  const totals = crud.rawData?.totals || null;

  const kpiItems = useMemo(() => {
    if (!crud.company || !totals) return [];
    return [
      {
        key: 'gl_balance',
        icon: 'solar:wallet-money-broken',
        label: 'GL Balance',
        value: formatAmount(totals.gl_balance),
        variant: 'primary',
      },
      {
        key: 'restricted',
        icon: 'solar:lock-keyhole-broken',
        label: 'Restricted',
        value: formatAmount(totals.restricted),
        variant: 'warning',
      },
      {
        key: 'outstanding_cheques',
        icon: 'solar:bill-list-broken',
        label: 'Outstanding Cheques',
        value: formatAmount(totals.outstanding_cheques),
        variant: 'info',
      },
      {
        key: 'available',
        icon: 'solar:hand-money-broken',
        label: 'Available',
        value: formatAmount(totals.available),
        variant: 'success',
      },
    ];
  }, [crud.company, totals]);

  return (
    <CrudListPage
      config={CASH_MANAGEMENT_CONFIG}
      crud={crud}
      columns={columns}
      isNavigation={false}
      formConfig={CASH_FORM_CONFIG}
      detailConfig={CASH_DETAIL_CONFIG}
      canCreate={Boolean(crud.can?.update)}
      createLabel="Restrict Cash"
      beforeTable={
        kpiItems.length > 0 ? (
          <KpiStrip
            items={kpiItems}
            minWidth={180}
            className="mb-3"
            guideId="cash-management.kpis"
          />
        ) : null
      }
      tableProps={{
        data: enrichedItems,
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select A Company To Load Cash Positions.',
      }}
    />
  );
}

export default function CashManagementPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Accounting"
          title="Cash Management"
          message="Loading cash positions…"
        />
      }
    >
      <CashManagementContent />
    </Suspense>
  );
}
