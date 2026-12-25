'use client';

import { useCallback, useEffect, useMemo } from 'react';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Card, CardBody } from 'react-bootstrap';
import { IconifyIcon, ReportExplorerFrame, showToast } from '@/core';
import LedgerTable from './LedgerTable';
import { reportApi } from '../../../utils/reportApi';
import { fmt } from '../../../utils/helper';

const LedgerTab = () => {
  const router = useRouter();
  const { accountId } = useParams();
  const searchParams = useSearchParams();

  const company = searchParams.get('company') || '';
  const startDate = searchParams.get('start_date') || '';
  const endDate = searchParams.get('end_date') || '';
  const code = searchParams.get('code') || '';
  const name = searchParams.get('name') || '';
  const path = searchParams.get('path') || '';
  const parentAccount = searchParams.get('account') || '';

  const missingContext = useMemo(
    () => !company || !accountId || !startDate,
    [company, accountId, startDate]
  );

  const {
    data: ledger = null,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: ['accounting-general-ledger', company, accountId, startDate, endDate],
    queryFn: () =>
      reportApi.fetchJournalLines({
        companyId: company,
        accountId,
        startDate,
        endDate,
      }),
    enabled: !missingContext,
    staleTime: 30_000,
  });

  useEffect(() => {
    if (error) {
      showToast(error.message || 'Failed to load ledger', 'danger');
    }
  }, [error]);

  const openVoucher = useCallback(
    (journalPk) => {
      window.open(`/accounting/voucher-details/${journalPk}/?comp=${company}`, '_blank');
    },
    [company]
  );

  const goBack = useCallback(() => {
    const qs = new URLSearchParams({ company, start_date: startDate, end_date: endDate });
    if (path) qs.set('path', path);
    if (parentAccount) qs.set('account', parentAccount);
    router.push(`/accounting/accounting-reports?${qs.toString()}`);
  }, [router, company, startDate, endDate, path, parentAccount]);

  const info = ledger?.main_account_information || {};
  const bal = ledger?.main_account_balance_information || {};

  const kpis = useMemo(() => {
    if (missingContext || !ledger) return [];
    return [
      {
        key: 'opening',
        label: 'Opening',
        value: fmt(bal.opening_balance),
        icon: 'solar:wallet-broken',
        variant: 'secondary',
      },
      {
        key: 'debit',
        label: 'Total Debit',
        value: fmt(bal.total_debit),
        icon: 'solar:arrow-right-up-broken',
        variant: 'info',
      },
      {
        key: 'credit',
        label: 'Total Credit',
        value: fmt(bal.total_credit),
        icon: 'solar:arrow-left-down-broken',
        variant: 'warning',
      },
      {
        key: 'closing',
        label: 'Closing Balance',
        value: fmt(bal.closing_balance),
        icon: 'solar:calculator-minimalistic-broken',
        variant: 'primary',
      },
    ];
  }, [missingContext, ledger, bal]);

  const subtitle = missingContext
    ? 'Open from Financial Reports to inspect running ledger lines'
    : `${info.account_code || code} · ${info.from || startDate} → ${info.to || endDate}`;

  return (
    <div className="p-3">
      <ReportExplorerFrame
        title={info.account_name || name || 'General Ledger'}
        subtitle={subtitle}
        icon="solar:notebook-broken"
        onBack={goBack}
        onRefresh={!missingContext ? refetch : undefined}
        refreshing={isFetching}
        kpis={kpis}
        loading={isLoading}
        error={error}
        onRetry={refetch}
        empty={missingContext}
        emptyTitle="Missing ledger context"
        emptyMessage="Open the General Ledger from a Financial Report row so the company and period are supplied."
        emptyIcon="solar:link-broken-broken"
      >
        <div className="bg-primary bg-opacity-10 text-primary p-2 rounded small d-flex align-items-start">
          <IconifyIcon icon="solar:info-circle-broken" className="me-2 mt-1 fs-16 flex-shrink-0" />
          <span>
            Click any voucher line to open the full voucher. Balances are running totals over POSTED
            entries only.
          </span>
        </div>

        <Card className="border mb-0">
          <CardBody className="p-0">
            <LedgerTable ledger={ledger} loading={isFetching} onOpenVoucher={openVoucher} />
          </CardBody>
        </Card>
      </ReportExplorerFrame>
    </div>
  );
};

export default LedgerTab;
