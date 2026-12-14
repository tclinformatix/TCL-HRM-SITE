'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Alert, Col, Form, Row } from 'react-bootstrap';
import {
  AppButton as Button,
  IconifyIcon,
  KpiTile,
  SmartTableSection,
  UniversalDatePicker,
  formatAmount,
  guideAnchor,
  normalizePaginatedResponse,
  readEventValue,
  showToast,
  todayDhaka,
  useUrlFilter,
  useWorkspaceScope,
} from '@/core';
import FilterContainer from '@/components/ui/FilterContainer';
import ResetButton from '@/components/ui/buttons/ResetButton';
import { reconciliationApi } from '../utils/reconciliationApi';
import { useManualReconciliationTableConfig } from '../hooks/useManualReconciliationTableConfig';

const monthAgoDhaka = () => {
  const [y, m, d] = todayDhaka().split('-').map(Number);
  const dt = new Date(y, m - 2, d);
  const yyyy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

const ManualReconcileSection = ({
  companyId: companyIdProp,
  can: canProp,
  parentCan: parentCanProp,
}) => {
  const workspace = useWorkspaceScope({ optional: true });
  const companyId = companyIdProp ?? workspace?.companyId ?? '';
  const can = canProp ?? workspace?.can ?? {};
  const parentCan = parentCanProp ?? workspace?.parentCan ?? {};

  const searchParams = useSearchParams();
  const patchUrl = useUrlFilter();

  const bankAccount = searchParams.get('bank') || '';
  const canModify = Boolean(can.create || can.update || parentCan.create || parentCan.update);

  const pageNo = parseInt(searchParams.get('page') || '1', 10);
  const pageSize = parseInt(searchParams.get('page_size') || '10', 10);
  const defaultFromDate = useMemo(() => monthAgoDhaka(), []);
  const defaultToDate = useMemo(() => todayDhaka(), []);
  const fromDate = searchParams.get('from_date') || defaultFromDate;
  const toDate = searchParams.get('to_date') || defaultToDate;
  const pendingParam = searchParams.get('pending_only');
  const pendingOnly = pendingParam !== '0';

  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState(() => new Set());
  const [passDates, setPassDates] = useState({});

  const {
    data: listRes,
    isLoading: loading,
    refetch,
  } = useQuery({
    queryKey: [
      'bank-recon-manual',
      companyId,
      bankAccount,
      pageNo,
      pageSize,
      fromDate,
      toDate,
      pendingOnly,
    ],
    enabled: Boolean(companyId && bankAccount),
    placeholderData: keepPreviousData,
    staleTime: 15_000,
    queryFn: () =>
      reconciliationApi.manual.loadVouchers({
        companyId,
        bankAccount,
        fromDate,
        toDate,
        pendingOnly,
        page: pageNo,
        pageSize,
      }),
  });

  const normalized = normalizePaginatedResponse(listRes, { page: pageNo, pageSize });
  const rows = bankAccount ? normalized.results : [];
  const pagination = {
    currentPage: normalized.currentPage,
    totalPage: normalized.totalPages,
    previousPage: normalized.previous,
    nextPage: normalized.next,
    totalRecords: normalized.count,
  };
  const summary = listRes?.summary || {};
  const bookOpeningBalance = listRes?.book_opening_balance || 0;

  useEffect(() => {
    const pd = {};
    const fallbackToday = todayDhaka();
    rows.forEach((r) => {
      pd[r.journal_line] = r.bank_pass_date || r.voucher_date || fallbackToday;
    });
    setPassDates(pd);
    setSelected(new Set());
  }, [listRes]); // eslint-disable-line react-hooks/exhaustive-deps

  const selectable = rows.filter((r) => r.status !== 'RECONCILED');
  const allSelected =
    selectable.length > 0 && selectable.every((r) => selected.has(r.journal_line));

  const toggle = (id) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleAll = () =>
    setSelected(allSelected ? new Set() : new Set(selectable.map((r) => r.journal_line)));

  const setPass = (id, v) => setPassDates((prev) => ({ ...prev, [id]: v }));

  const reconcileSelected = async () => {
    const items = [...selected].map((id) => ({
      journal_line: id,
      bank_pass_date: passDates[id],
    }));
    if (!items.length) {
      showToast('Select at least one voucher.', 'warning');
      return;
    }
    if (items.some((i) => !i.bank_pass_date)) {
      showToast('Enter a bank pass date for every selected voucher.', 'warning');
      return;
    }
    try {
      setBusy(true);
      const res = await reconciliationApi.manual.reconcile(bankAccount, items);
      showToast(`${res.reconciled} voucher(s) reconciled.`, 'success');
      refetch();
    } catch (e) {
      showToast(`Reconcile failed: ${e?.message || 'Error'}`, 'danger');
    } finally {
      setBusy(false);
    }
  };

  const unreconcile = async (id) => {
    try {
      setBusy(true);
      await reconciliationApi.manual.unreconcile(bankAccount, [id]);
      showToast('Voucher un-reconciled.', 'success');
      refetch();
    } catch (e) {
      showToast(`Un-reconcile failed: ${e?.message || 'Error'}`, 'danger');
    } finally {
      setBusy(false);
    }
  };

  const appliedFilters = useMemo(() => {
    const list = [];
    if (searchParams.get('from_date')) {
      list.push({ key: 'from_date', label: 'From Date', value: fromDate });
    }
    if (searchParams.get('to_date')) {
      list.push({ key: 'to_date', label: 'To Date', value: toDate });
    }
    if (pendingParam && pendingParam !== '0') {
      list.push({ key: 'pending_only', label: 'Pending only', value: 'Yes' });
    }
    return list;
  }, [searchParams, fromDate, toDate, pendingParam]);

  const handleRemoveFilter = (key) => {
    if (key === 'pending_only') {
      patchUrl({ pending_only: '0', page: '1' });
    } else {
      patchUrl({ [key]: '', page: '1' });
    }
  };

  const handleClearFilters = useCallback(() => {
    patchUrl({ from_date: '', to_date: '', pending_only: '', page: '1' });
  }, [patchUrl]);

  const { columns } = useManualReconciliationTableConfig({
    selected,
    toggle,
    allSelected,
    toggleAll,
    selectable,
    passDates,
    setPass,
    unreconcile,
    busy,
    canUpdate: canModify,
  });

  return (
    <div>
      <div className="mb-3" {...guideAnchor('bank-reconciliation.manual.filters')}>
        <FilterContainer
          sticky={false}
          activeFilterCount={appliedFilters.length}
          appliedFilters={appliedFilters}
          onRemoveFilter={handleRemoveFilter}
          onClearFilters={handleClearFilters}
        >
          <Row className="g-2 align-items-end">
            <Col xs={12} sm={6} md={3}>
              <UniversalDatePicker
                label="From Date"
                type="date"
                value={fromDate}
                onChange={(e) => patchUrl({ from_date: readEventValue(e), page: '1' })}
                style={{ height: '38px' }}
              />
            </Col>
            <Col xs={12} sm={6} md={3}>
              <UniversalDatePicker
                label="To Date"
                type="date"
                value={toDate}
                onChange={(e) => patchUrl({ to_date: readEventValue(e), page: '1' })}
                style={{ height: '38px' }}
              />
            </Col>
            <Col xs={12} sm={6} md={3} className="pb-2">
              <Form.Check
                type="checkbox"
                id="pending-only"
                label="Pending only"
                checked={pendingOnly}
                onChange={(e) =>
                  patchUrl({ pending_only: e.target.checked ? '1' : '0', page: '1' })
                }
              />
            </Col>
            <Col xs={12} sm={6} md={3} className="d-flex justify-content-end pb-1">
              <ResetButton
                onClick={handleClearFilters}
                disabled={appliedFilters.length === 0}
              />
            </Col>
          </Row>
        </FilterContainer>
      </div>

      {!bankAccount && (
        <Alert variant="info" className="mb-3">
          Select a Bank Account in the scope bar above to view cash-book vouchers for reconciliation.
        </Alert>
      )}

      {bankAccount && rows.length > 0 && (
        <Row className="g-2 mb-3" {...guideAnchor('bank-reconciliation.manual.kpis')}>
          <Col xs={6} md={2}>
            <KpiTile label="Total" value={summary.total ?? 0} variant="info" icon="solar:layers-broken" />
          </Col>
          <Col xs={6} md={2}>
            <KpiTile
              label="Reconciled"
              value={summary.reconciled ?? 0}
              variant="success"
              icon="solar:check-circle-broken"
            />
          </Col>
          <Col xs={6} md={2}>
            <KpiTile
              label="Pending"
              value={summary.pending ?? 0}
              variant="warning"
              icon="solar:clock-circle-broken"
            />
          </Col>
          <Col xs={6} md={2}>
            <KpiTile
              label="New"
              value={summary.new ?? 0}
              variant="secondary"
              icon="solar:document-add-broken"
            />
          </Col>
          <Col xs={12} md={4}>
            <KpiTile
              label="Book Opening Balance"
              value={formatAmount(bookOpeningBalance)}
              variant="primary"
              icon="solar:wallet-money-broken"
            />
          </Col>
        </Row>
      )}

      {bankAccount && rows.length > 0 && (
        <div className="d-flex align-items-center justify-content-between mb-2">
          <span className="text-muted small">
            {selected.size} of {selectable.length} selected
          </span>
          {canModify && (
            <Button
              variant="success"
              size="sm"
              onClick={reconcileSelected}
              disabled={busy || selected.size === 0}
            >
              <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
              Reconcile Selected
            </Button>
          )}
        </div>
      )}

      <SmartTableSection
        title="GL Vouchers"
        titleIcon="solar:bill-list-broken"
        company={companyId}
        data={rows}
        columns={columns}
        actions={[]}
        pagination={pagination}
        tableLoading={loading}
        pageSize={pageSize}
        onPageSizeChange={(sz) => patchUrl({ page_size: String(sz), page: '1' })}
        onPageChange={(p) => patchUrl({ page: String(p) })}
        rowClassName="entity-list-row"
        emptyText={
          !bankAccount
            ? 'Select a bank account, From Date, and To Date to view reconciliations.'
            : 'No vouchers found for this account and date range.'
        }
        showSerial={false}
        guideId="bank-reconciliation.manual"
      />
    </div>
  );
};

export default ManualReconcileSection;
