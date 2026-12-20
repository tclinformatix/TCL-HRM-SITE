'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Card, CardBody } from 'react-bootstrap';
import {
  AppButton,
  IconifyIcon,
  ReportExplorerFrame,
  showToast,
  useUrlFilter,
} from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import useOpt from '@/hooks/useOpt';
import EmptyState from '../../../accounting-configuration/shared/EmptyState';
import ReportFilters from './ReportFilters';
import TrialBalanceTable from './TrialBalanceTable';
import { reportApi } from '../../utils/reportApi';
import { useReportData } from '../hooks/useReportData';
import { accountLabel, defaultDateRange, fmt, toArray } from '../../utils/helper';

const AccountMovementTab = ({ uiPermissions }) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const patchUrl = useUrlFilter();
  const fallbackDates = useMemo(() => defaultDateRange(), []);

  const [exporting, setExporting] = useState(false);

  const companyFromUrl = searchParams.get('company') || '';
  const [company, setCompany] = useState(companyFromUrl);
  const accountId = searchParams.get('account') || '';
  const startDate = searchParams.get('start_date') || fallbackDates.start_date;
  const endDate = searchParams.get('end_date') || fallbackDates.end_date;

  useEffect(() => {
    if (companyFromUrl && companyFromUrl !== company) {
      setCompany(companyFromUrl);
    }
  }, [companyFromUrl, company]);

  const {
    data: companiesData,
    isLoading: companiesLoading,
    error: companiesError,
  } = useQuery({
    queryKey: ['accounting-movement-companies'],
    queryFn: async () => {
      const utils = await reportApi.getCompanies();
      return toArray(utils?.companies ?? utils);
    },
    staleTime: 5 * 60_000,
  });

  const {
    data: accountsData,
    isLoading: accountsLoading,
    error: accountsError,
  } = useQuery({
    queryKey: ['accounting-movement-accounts', company],
    queryFn: async () => toArray(await reportApi.fetchAccounts(company)),
    enabled: Boolean(company),
    staleTime: 5 * 60_000,
  });

  const initLoading = companiesLoading || accountsLoading;
  const initError = companiesError || accountsError;

  useEffect(() => {
    if (initError) {
      showToast(initError.message || 'Failed to load report filters', 'danger');
    }
  }, [initError]);

  const companies = useMemo(() => companiesData || [], [companiesData]);
  const accounts = useMemo(() => accountsData || [], [accountsData]);

  // Default company if URL doesn't already name a valid one
  useEffect(() => {
    if (!companies.length) return;
    const urlId = searchParams.get('company');
    if (urlId && companies.some((c) => String(c.id) === String(urlId))) return;
    const firstId = companies[0]?.id != null ? String(companies[0].id) : '';
    if (firstId) {
      setCompany(firstId);
      patchUrl({ company: firstId });
    }
  }, [companies, searchParams, patchUrl]);

  const accountsById = useMemo(() => {
    const map = new Map();
    accounts.forEach((a) => map.set(String(a.id), a));
    return map;
  }, [accounts]);

  const { stack, current, movement, loading, error, refetch, drillInto, goTo } = useReportData({
    companyId: company,
    startDate,
    endDate,
    accountsById,
  });

  const handleCompanyChange = useCallback(
    (id) => {
      setCompany(id);
      patchUrl({ company: id }, ['account', 'path']);
    },
    [patchUrl]
  );

  const handleAccountChange = useCallback(
    (id) => {
      if (id) {
        patchUrl({ account: id, path: id });
      } else {
        patchUrl({}, ['account', 'path']);
      }
    },
    [patchUrl]
  );

  const handleDateChange = useCallback(
    (key, value) => {
      const next =
        value || (key === 'start_date' ? fallbackDates.start_date : fallbackDates.end_date);
      const prospectiveStart = key === 'start_date' ? next : startDate;
      const prospectiveEnd = key === 'end_date' ? next : endDate;
      if (prospectiveStart && prospectiveEnd && prospectiveStart > prospectiveEnd) {
        showToast('“Date From” cannot be after “Date To”.', 'warning');
        return;
      }
      patchUrl({ [key]: next });
    },
    [patchUrl, fallbackDates, startDate, endDate]
  );

  const openLedger = useCallback(
    (row) => {
      const qs = new URLSearchParams({
        company,
        start_date: startDate,
        end_date: endDate,
        code: row.code ?? '',
        name: row.name ?? '',
      });
      if (accountId) qs.set('account', accountId);
      const pathParam = searchParams.get('path') || '';
      if (pathParam) qs.set('path', pathParam);

      router.push(`/accounting/accounting-reports/general-ledger/${row.id}?${qs.toString()}`);
    },
    [router, company, startDate, endDate, accountId, searchParams]
  );

  const handleExport = useCallback(async () => {
    if (!company || !current?.id) return;
    setExporting(true);
    try {
      const blob = await reportApi.exportMovement({
        companyId: company,
        accountId: current.id,
        startDate,
        endDate,
      });
      window.open(window.URL.createObjectURL(blob), '_blank');
      showToast('Movement report opened in a new tab', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to export report', 'danger');
    } finally {
      setExporting(false);
    }
  }, [company, current, startDate, endDate]);

  const companyOptions = useOpt(companies, 'id', 'company_name');
  const accountOptions = useOpt(accounts, 'id', accountLabel);
  const mainBal = movement?.main_account_balances_total || {};
  const mainInfo = movement?.main_account_information || {};

  const kpis = useMemo(() => {
    if (!current || !movement) return [];
    return [
      {
        key: 'opening',
        label: 'Opening',
        value: fmt(mainBal.opening_balance),
        icon: 'solar:wallet-broken',
        variant: 'secondary',
      },
      {
        key: 'debit',
        label: 'Period Debit',
        value: fmt(mainBal.total_debit),
        icon: 'solar:arrow-right-up-broken',
        variant: 'info',
      },
      {
        key: 'credit',
        label: 'Period Credit',
        value: fmt(mainBal.total_credit),
        icon: 'solar:arrow-left-down-broken',
        variant: 'warning',
      },
      {
        key: 'closing',
        label: 'Closing Balance',
        value: fmt(mainBal.closing_balance),
        sub: mainBal.normal_balance ? `Normal: ${mainBal.normal_balance}` : undefined,
        icon: 'solar:calculator-minimalistic-broken',
        variant: 'primary',
      },
    ];
  }, [current, movement, mainBal]);

  if (initLoading) {
    return (
      <LoadingComponent
        subName="Accounting"
        title="Financial Reports"
        message="Loading report filters…"
      />
    );
  }

  return (
    <div className="p-3">
      <ReportExplorerFrame
        title="Account Movement Explorer"
        subtitle={
          current
            ? `${mainInfo.account_code || current.code || ''} · ${mainInfo.account_name || current.name} (${mainInfo.from || startDate} → ${mainInfo.to || endDate})`
            : 'Balance → sub-accounts → journal lines → voucher'
        }
        icon="solar:magnifer-zoom-in-broken"
        onRefresh={current ? refetch : undefined}
        refreshing={loading}
        onExportPdf={current && uiPermissions?.canExport ? handleExport : undefined}
        exporting={exporting ? 'pdf' : null}
        error={error}
        onRetry={refetch}
        kpis={kpis}
        filters={
          <ReportFilters
            companyOptions={companyOptions}
            company={company}
            onCompanyChange={handleCompanyChange}
            accountOptions={accountOptions}
            account={accountId}
            onAccountChange={handleAccountChange}
            accountsLoading={false}
            startDate={startDate}
            endDate={endDate}
            onDateChange={handleDateChange}
            onExport={handleExport}
            exporting={exporting}
            canExport={uiPermissions?.canExport}
          />
        }
      >
        <div className="bg-primary bg-opacity-10 text-primary p-2 rounded small d-flex align-items-start">
          <IconifyIcon icon="solar:info-circle-broken" className="me-2 mt-1 fs-16 flex-shrink-0" />
          <span>
            Pick a control account to see its sub-account balances for the selected period. Click a{' '}
            <strong>folder</strong> row to drill deeper, or a <strong>document</strong> (leaf) row
            to open its General Ledger and drill into individual vouchers. Only{' '}
            <strong>POSTED</strong> entries are included.
          </span>
        </div>

        {!current ? (
          <Card className="border">
            <CardBody>
              <EmptyState
                icon="solar:chart-2-broken"
                title="Select an account to begin"
                subtitle="Choose a company and a control account above to generate its trial balance / movement."
              />
            </CardBody>
          </Card>
        ) : (
          <>
            {/* Folder Path / Breadcrumb with Back button */}
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
              <div className="d-flex align-items-center gap-2 flex-wrap">
                {stack.length > 1 && (
                  <AppButton
                    variant="outline-secondary"
                    size="sm"
                    onClick={() => goTo(stack.length - 2)}
                    className="d-inline-flex align-items-center gap-1 py-1 px-2 border"
                    style={{ borderRadius: 6, minHeight: 33 }}
                  >
                    <IconifyIcon icon="solar:alt-arrow-left-broken" className="fs-16" />
                    Back
                  </AppButton>
                )}
                <div className="d-flex align-items-center gap-1 text-muted fs-14 bg-light px-2 py-1 rounded border flex-wrap">
                  <IconifyIcon
                    icon="solar:folder-with-files-broken"
                    className="text-primary fs-16 flex-shrink-0"
                  />
                  {stack.map((node, i) => {
                    const isLast = i === stack.length - 1;
                    return (
                      <span
                        key={node.id}
                        className="d-inline-flex align-items-center gap-1 flex-wrap"
                      >
                        {i > 0 && (
                          <IconifyIcon
                            icon="solar:alt-arrow-right-broken"
                            className="text-muted mx-1 fs-12 flex-shrink-0"
                          />
                        )}
                        {isLast ? (
                          <span className="fw-semibold text-dark">
                            {node.code ? `${node.code} · ${node.name}` : node.name}
                          </span>
                        ) : (
                          <span
                            role="button"
                            onClick={() => goTo(i)}
                            className="text-primary fw-medium text-decoration-none"
                            style={{ cursor: 'pointer' }}
                          >
                            {node.code ? `${node.code} · ${node.name}` : node.name}
                          </span>
                        )}
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Drill-down table */}
            <Card className="border mb-0">
              <CardBody className="p-0">
                <TrialBalanceTable
                  movement={movement}
                  loading={loading}
                  onDrill={drillInto}
                  onOpenLedger={openLedger}
                />
              </CardBody>
            </Card>
          </>
        )}
      </ReportExplorerFrame>
    </div>
  );
};

export default AccountMovementTab;
