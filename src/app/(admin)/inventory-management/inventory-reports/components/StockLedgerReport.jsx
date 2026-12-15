'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Row, Col, Card, CardBody, Form } from 'react-bootstrap';
import {
  AppButton,
  IconifyIcon,
  ReportExplorerFrame,
  SmartTableSection,
  UniversalDatePicker,
  UniversalSearchableDropdown,
  formatNumber,
  readEventValue,
  showToast,
} from '@/core';
import useOpt from '@/hooks/useOpt';
import { DEFAULT_PAGE_SIZE, EMPTY_PAGINATION } from '@/utils/pagination';
import { inventoryReportApi } from '../utils/inventoryReportApi';
import {
  sourceLink,
  useStockLedgerReportTableConfig,
} from '../hooks/useStockLedgerReportTableConfig';

const fmt = (v) => formatNumber(v, { minimumFractionDigits: 3, maximumFractionDigits: 3 });

/**
 * StockLedgerReport — accounting-style drill-down: All Warehouses → Warehouse →
 * Item → the item's stock ledger. Powered by ReportExplorerFrame + TanStack Query.
 */
const StockLedgerReport = ({ companyId, companyOptions, onCompanyChange }) => {
  const [path, setPath] = useState([]);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);

  const wh = path[0] || null;
  const item = path[1] || null;

  useEffect(() => {
    setPath([]);
    setPage(1);
  }, [companyId]);

  const { data: utilsRes, error: utilsError } = useQuery({
    queryKey: ['inventory-report-ledger-utils', companyId],
    queryFn: () => inventoryReportApi.getLedgerUtils(companyId),
    enabled: Boolean(companyId),
    staleTime: 60_000,
  });

  useEffect(() => {
    if (utilsError) {
      showToast(utilsError.message || 'Failed to load report options.', 'danger');
    }
  }, [utilsError]);

  const warehouses = useMemo(
    () => (Array.isArray(utilsRes?.warehouses) ? utilsRes.warehouses : []),
    [utilsRes]
  );

  const {
    data: queryRes,
    isLoading,
    isFetching,
    error: dataError,
    refetch,
  } = useQuery({
    queryKey: [
      'inventory-report-ledger-data',
      companyId,
      wh?.id || null,
      item?.id || null,
      page,
      pageSize,
      dateFrom,
      dateTo,
    ],
    queryFn: () => {
      if (wh && !item) {
        return inventoryReportApi.fetchBalance(companyId, pageSize, page, {
          warehouse: wh.id,
          has_stock: 'true',
        });
      }
      return inventoryReportApi.fetchLedger(companyId, pageSize, page, {
        warehouse: wh.id,
        item: item.id,
        date_from: dateFrom,
        date_to: dateTo,
      });
    },
    enabled: Boolean(companyId && wh?.id),
    staleTime: 30_000,
  });

  useEffect(() => {
    if (dataError) {
      showToast(dataError.message || 'Failed to load ledger data.', 'danger');
    }
  }, [dataError]);

  const rows = useMemo(() => (wh ? queryRes?.results || [] : []), [wh, queryRes]);
  const pagination = useMemo(() => {
    if (!wh || !queryRes) return EMPTY_PAGINATION;
    return {
      currentPage: queryRes?.current_page ?? 1,
      totalPage: queryRes?.total_pages ?? 1,
      previousPage: queryRes?.previous,
      nextPage: queryRes?.next,
      totalRecords: queryRes?.count ?? 0,
    };
  }, [wh, queryRes]);

  const loading = Boolean(wh) && (isLoading || isFetching);

  const kpis = useMemo(() => {
    if (!item) return [];
    let inQty = 0;
    let outQty = 0;
    rows.forEach((r) => {
      inQty += Number(r.quantity_in || 0);
      outQty += Number(r.quantity_out || 0);
    });
    const closing = rows.length ? rows[rows.length - 1] : null;
    return [
      {
        key: 'in',
        label: 'Total In',
        value: fmt(inQty),
        icon: 'solar:arrow-down-broken',
        variant: 'success',
      },
      {
        key: 'out',
        label: 'Total Out',
        value: fmt(outQty),
        icon: 'solar:arrow-up-broken',
        variant: 'danger',
      },
      {
        key: 'closingQty',
        label: 'Closing Qty',
        value: fmt(closing?.running_quantity),
        icon: 'solar:box-broken',
        variant: 'primary',
      },
      {
        key: 'closingVal',
        label: 'Closing Value',
        value: fmt(closing?.running_value),
        icon: 'solar:wallet-money-broken',
        variant: 'info',
      },
    ];
  }, [rows, item]);

  const exportCsv = useCallback(() => {
    if (!rows.length) return;
    const head = item
      ? ['Date', 'Movement', 'In', 'Out', 'Unit Cost', 'Running Qty', 'Running Value', 'Source']
      : ['Item', 'SKU', 'Status', 'On Hand', 'ATP', 'Value'];
    const lines = rows.map((r) =>
      item
        ? [
            r.date,
            r.movement_type_display || r.movement_type,
            r.quantity_in,
            r.quantity_out,
            r.unit_cost,
            r.running_quantity,
            r.running_value,
            sourceLink(r)?.label || '',
          ]
        : [r.item_name, r.item_sku, r.stock_status, r.quantity, r.available_to_promise, r.total_value]
    );
    const csv = [head, ...lines]
      .map((row) => row.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stock-ledger${item ? `-${item.sku || item.id}` : ''}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [rows, item]);

  const warehouseOptions = useOpt(warehouses, 'id', (w) => (w.code ? `${w.code} - ${w.name}` : w.name));

  const { itemColumns, ledgerColumns } = useStockLedgerReportTableConfig();

  const goRoot = () => setPath([]);
  const goWarehouse = () => setPath(path.slice(0, 1));

  return (
    <div className="p-3">
      <ReportExplorerFrame
        title="Stock Ledger Explorer"
        subtitle="Filterable movement history with running balances"
        icon="solar:clipboard-list-broken"
        onRefresh={wh ? refetch : undefined}
        refreshing={loading}
        error={dataError || utilsError}
        onRetry={wh ? refetch : undefined}
        kpis={kpis}
        empty={!companyId}
        emptyTitle="Select a company to begin"
        emptyMessage="Choose a company above to browse warehouse stock and ledger movements."
        activeFilterCount={(dateFrom ? 1 : 0) + (dateTo ? 1 : 0)}
        onResetFilters={() => {
          setDateFrom('');
          setDateTo('');
          setPage(1);
        }}
        headerActions={
          <AppButton
            variant="soft-success"
            size="sm"
            onClick={exportCsv}
            disabled={!rows.length}
            icon="solar:download-broken"
          >
            Export CSV
          </AppButton>
        }
        filters={
          <Row className="g-2 align-items-end">
            {Array.isArray(companyOptions) && companyOptions.length > 1 && (
              <Col xs={12} sm={6} md={4} className="d-flex">
                <UniversalSearchableDropdown
                  className="w-100"
                  options={companyOptions}
                  value={companyId}
                  label="Company"
                  required
                  isClearable={false}
                  showIcon={false}
                  data-company-filter="true"
                  onChange={(e) => onCompanyChange(readEventValue(e))}
                  placeholder="Select company…"
                />
              </Col>
            )}
            <Col xs={12} sm={6} md={4}>
              <UniversalSearchableDropdown
                className="w-100"
                options={warehouseOptions}
                value={wh?.id || ''}
                label="Warehouse"
                onChange={(e) => {
                  const w = warehouses.find((x) => String(x.id) === String(e.target.value));
                  setPath(w ? [{ id: w.id, code: w.code, name: w.name }] : []);
                  setPage(1);
                }}
                placeholder="All warehouses"
                showIcon={false}
                disabled={!companyId}
              />
            </Col>
            {item && (
              <>
                <Col xs={6} sm={3} md={2}>
                  <Form.Label className="mb-1">Date From</Form.Label>
                  <UniversalDatePicker
                    type="date"
                    value={dateFrom}
                    max={dateTo || undefined}
                    onChange={(e) => {
                      setDateFrom(e.target.value);
                      setPage(1);
                    }}
                    style={{ height: 38 }}
                  />
                </Col>
                <Col xs={6} sm={3} md={2}>
                  <Form.Label className="mb-1">Date To</Form.Label>
                  <UniversalDatePicker
                    type="date"
                    value={dateTo}
                    min={dateFrom || undefined}
                    onChange={(e) => {
                      setDateTo(e.target.value);
                      setPage(1);
                    }}
                    style={{ height: 38 }}
                  />
                </Col>
              </>
            )}
          </Row>
        }
      >
        <div className="bg-primary bg-opacity-10 text-primary p-2 rounded small d-flex align-items-start">
          <IconifyIcon icon="solar:info-circle-broken" className="me-2 mt-1 fs-16 flex-shrink-0" />
          <span>
            Pick a <strong>warehouse</strong> to list the stock it holds, then an{' '}
            <strong>item</strong> to open its full stock ledger with running balances. Click a{' '}
            <strong>source reference</strong> to open the originating document.
          </span>
        </div>

        {/* Breadcrumb */}
        <div className="d-flex align-items-center gap-1 text-muted fs-14 bg-light px-2 py-1 rounded border flex-wrap">
          <IconifyIcon icon="solar:folder-with-files-broken" className="text-primary fs-16" />
          <span
            role="button"
            className={wh ? 'text-primary fw-medium' : 'fw-semibold text-dark'}
            onClick={goRoot}
          >
            All Warehouses
          </span>
          {wh && (
            <>
              <IconifyIcon icon="solar:alt-arrow-right-broken" className="mx-1 fs-12" />
              <span
                role="button"
                className={item ? 'text-primary fw-medium' : 'fw-semibold text-dark'}
                onClick={goWarehouse}
              >
                {wh.code} · {wh.name}
              </span>
            </>
          )}
          {item && (
            <>
              <IconifyIcon icon="solar:alt-arrow-right-broken" className="mx-1 fs-12" />
              <span className="fw-semibold text-dark">
                {item.sku} · {item.name}
              </span>
            </>
          )}
        </div>

        {!wh ? (
          <Row className="g-3">
            {warehouses.length === 0 ? (
              <Col xs={12}>
                <div className="text-center py-5 text-muted">
                  No warehouses found for this company.
                </div>
              </Col>
            ) : (
              warehouses.map((w) => (
                <Col key={w.id} xs={12} sm={6} lg={4}>
                  <Card
                    className="border shadow-none rounded-4 h-100"
                    role="button"
                    onClick={() => {
                      setPath([{ id: w.id, code: w.code, name: w.name }]);
                      setPage(1);
                    }}
                  >
                    <CardBody className="p-3 d-flex align-items-center justify-content-between">
                      <div className="d-flex align-items-center gap-2">
                        <div className="bg-soft-primary p-2 rounded-3 text-primary">
                          <IconifyIcon icon="solar:garage-broken" className="fs-22" />
                        </div>
                        <div>
                          <div className="fw-semibold text-dark">{w.name}</div>
                          <div className="text-muted font-monospace fs-12">{w.code}</div>
                        </div>
                      </div>
                      <IconifyIcon icon="solar:alt-arrow-right-broken" className="text-muted fs-18" />
                    </CardBody>
                  </Card>
                </Col>
              ))
            )}
          </Row>
        ) : (
          <SmartTableSection
            title={item ? 'Stock Ledger Movements' : 'Items in Warehouse'}
            data={rows}
            columns={item ? ledgerColumns : itemColumns}
            tableLoading={loading}
            pagination={pagination}
            pageSize={pageSize}
            onPageSizeChange={(s) => {
              setPageSize(s);
              setPage(1);
            }}
            onPageChange={setPage}
            company={companyId}
            showSerial
            bordered
            onRowClick={
              item
                ? undefined
                : (r) => {
                    setPath([wh, { id: r.item, sku: r.item_sku, name: r.item_name }]);
                    setPage(1);
                  }
            }
            emptyText={
              item ? 'No ledger movements for this item.' : 'No stock held in this warehouse.'
            }
            selectCompanyText="Select a company."
          />
        )}
      </ReportExplorerFrame>
    </div>
  );
};

export default StockLedgerReport;
