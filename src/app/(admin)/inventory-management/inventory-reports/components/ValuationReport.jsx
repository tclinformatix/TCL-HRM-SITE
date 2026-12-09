'use client';

import { useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Row, Col, Badge } from 'react-bootstrap';
import {
  ReportExplorerFrame,
  SmartTableSection,
  UniversalSearchableDropdown,
  formatNumber,
  readEventValue,
  showToast,
} from '@/core';
import { inventoryReportApi } from '../utils/inventoryReportApi';
import StockStatusDonut from '../../warehouse-management/components/dashboard/StockStatusDonut';
import RankedBarChart from '../../warehouse-management/components/dashboard/RankedBarChart';

const fmt = (v) => formatNumber(v, { minimumFractionDigits: 3, maximumFractionDigits: 3 });

/**
 * ValuationReport — report-grade view over stock/analytics/valuation: total value
 * hero, status donut + category ranking, warehouse breakdown and an item-level
 * valuation table. Powered by ReportExplorerFrame + TanStack Query.
 */
const ValuationReport = ({ companyId, companyOptions, onCompanyChange }) => {
  const {
    data = null,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: ['inventory-report-valuation', companyId],
    queryFn: () => inventoryReportApi.fetchValuation(companyId, { has_stock: 'true' }),
    enabled: Boolean(companyId),
    staleTime: 30_000,
  });

  useEffect(() => {
    if (error) {
      showToast(error.message || 'Failed to load valuation report.', 'danger');
    }
  }, [error]);

  const loading = Boolean(companyId) && (isLoading || isFetching);

  const categoryData = useMemo(
    () => (data?.by_category || []).map((c) => ({ label: c.category, value: c.value })),
    [data]
  );

  const kpis = useMemo(() => {
    if (!data) return [];
    return [
      {
        key: 'total_value',
        label: 'Total Inventory Value',
        value: fmt(data.total_value),
        icon: 'solar:wallet-money-bold',
        variant: 'primary',
      },
      {
        key: 'warehouses',
        label: 'Warehouses',
        value: String((data.by_warehouse || []).length),
        icon: 'solar:garage-broken',
        variant: 'info',
      },
      {
        key: 'categories',
        label: 'Categories',
        value: String((data.by_category || []).length),
        icon: 'solar:widget-4-broken',
        variant: 'success',
      },
      {
        key: 'items',
        label: 'Stocked Lines',
        value: String((data.items || []).length),
        icon: 'solar:box-broken',
        variant: 'secondary',
      },
    ];
  }, [data]);

  const warehouseColumns = useMemo(
    () => [
      {
        key: 'warehouse_name',
        label: 'Warehouse',
        render: (v) => <span className="fw-semibold text-dark">{v || '—'}</span>,
      },
      {
        key: 'value',
        label: 'Value',
        align: 'end',
        render: (v) => <span className="font-monospace fw-bold text-dark">{fmt(v)}</span>,
      },
    ],
    []
  );

  const itemColumns = useMemo(
    () => [
      {
        key: 'item_name',
        label: 'Item',
        render: (v, r) => (
          <div>
            <div className="fw-semibold text-dark">{v}</div>
            <div className="text-muted font-monospace fs-12">{r.item_sku}</div>
          </div>
        ),
      },
      {
        key: 'warehouse_name',
        label: 'Warehouse',
        render: (v) => <span className="text-muted">{v || '—'}</span>,
      },
      {
        key: 'stock_status_val',
        label: 'Status',
        align: 'center',
        render: (v) => (
          <Badge bg={v === 'AVAILABLE' ? 'success' : v === 'QUARANTINE' ? 'warning' : 'danger'}>
            {v}
          </Badge>
        ),
      },
      {
        key: 'quantity',
        label: 'Qty',
        align: 'end',
        render: (v) => <span className="font-monospace">{fmt(v)}</span>,
      },
      {
        key: 'value',
        label: 'Value',
        align: 'end',
        render: (v) => <span className="font-monospace fw-bold text-dark">{fmt(v)}</span>,
      },
    ],
    []
  );

  return (
    <div className="p-3">
      <ReportExplorerFrame
        title="Valuation Explorer"
        subtitle="On-hand value with status, category and warehouse rollups"
        icon="solar:chart-square-broken"
        onRefresh={companyId ? refetch : undefined}
        refreshing={loading}
        kpis={kpis}
        loading={Boolean(companyId) && isLoading && !data}
        error={error}
        onRetry={refetch}
        empty={!companyId || (!isLoading && !data)}
        emptyTitle={!companyId ? 'Select a company' : 'No valuation data'}
        emptyMessage={
          !companyId
            ? 'Select a company to load the valuation report.'
            : 'No stocked inventory valuation data found for this company.'
        }
        filters={
          Array.isArray(companyOptions) && companyOptions.length > 1 ? (
            <Row className="g-2 align-items-end">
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
            </Row>
          ) : null
        }
      >
        {data && (
          <>
            <Row className="g-3">
              <Col lg={5}>
                <StockStatusDonut byStatus={data.by_status} title="Value by Status" />
              </Col>
              <Col lg={7}>
                <RankedBarChart
                  title="Value by Category"
                  icon="solar:widget-4-broken"
                  data={categoryData}
                  color="#8b5cf6"
                />
              </Col>
            </Row>

            <Row className="g-3">
              <Col lg={12}>
                <SmartTableSection
                  title="Valuation by Warehouse"
                  data={data.by_warehouse || []}
                  columns={warehouseColumns}
                  tableLoading={loading}
                  company={companyId}
                  showSerial={false}
                  bordered
                  emptyText="No warehouse data."
                  selectCompanyText="Select a company."
                />
              </Col>
            </Row>

            <SmartTableSection
              title="Item-Level Valuation"
              data={data.items || []}
              columns={itemColumns}
              tableLoading={loading}
              company={companyId}
              showSerial
              bordered
              emptyText="No items in stock."
              selectCompanyText="Select a company."
            />
          </>
        )}
      </ReportExplorerFrame>
    </div>
  );
};

export default ValuationReport;
