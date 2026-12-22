'use client';

import React, { useMemo } from 'react';
import { Alert, Form } from 'react-bootstrap';
import {
  AppButton as Button,
  CrudFilterPanel,
  IconifyIcon,
  UniversalDatePicker,
  useCompanySolver,
} from '@/core';
import { stockAnalyticsApi } from '../../utils/stock-managementApi';
import { formatAnalyticsAmount } from './analyticsChartConfigs';

export default function AnalyticsFilterBar({
  company,
  onCompanyChange,
  subTab,
  glReconData,
  onInvestigate,
  warehouse,
  onWarehouseChange,
  onWarehouseOptionResolved,
  stockStatus,
  onStockStatusChange,
  onStatusOptionResolved,
  hasStock,
  onHasStockChange,
  dateFrom,
  onDateFromChange,
  dateTo,
  onDateToChange,
  activeFilterCount,
  onResetFilters,
}) {
  const { companies } = useCompanySolver(stockAnalyticsApi.getUtils, {
    companyId: company,
    autoSelectSingle: false,
  });

  const filterConfig = useMemo(() => {
    const filterKeys = ['erp_inv_stock_warehouse'];
    if (subTab === 'valuation') filterKeys.push('erp_inv_stock_status');
    return { filterKeys };
  }, [subTab]);

  const filterValues = useMemo(
    () => ({
      erp_inv_stock_warehouse: warehouse,
      erp_inv_stock_status: stockStatus,
      date_from: dateFrom,
      date_to: dateTo,
      has_stock: hasStock,
    }),
    [warehouse, stockStatus, dateFrom, dateTo, hasStock]
  );

  const handleFilterChange = (key, value) => {
    if (key === 'erp_inv_stock_warehouse' || key === 'warehouse') {
      onWarehouseChange?.(value || '');
    } else if (key === 'erp_inv_stock_status' || key === 'stock_status') {
      onStockStatusChange?.(value || '');
    } else if (key === 'date_from') {
      onDateFromChange?.(value || '');
    } else if (key === 'date_to') {
      onDateToChange?.(value || '');
    } else if (key === 'has_stock') {
      onHasStockChange?.(value || '');
    }
  };

  const extraFilters = useMemo(() => {
    if (subTab === 'valuation') {
      return (
        <div className="pb-2">
          <Form.Check
            type="switch"
            id="has-stock-analytics-switch"
            label="In Stock Only"
            checked={hasStock === 'true'}
            onChange={(e) => onHasStockChange(e.target.checked ? 'true' : '')}
            disabled={!company}
            className="fs-13 text-muted mb-1"
          />
        </div>
      );
    }
    if (subTab === 'abc') {
      return (
        <>
          <UniversalDatePicker
            label="Date From"
            value={dateFrom}
            onChange={(e) => onDateFromChange(e?.target?.value ?? e ?? '')}
            disabled={!company}
          />
          <UniversalDatePicker
            label="Date To"
            value={dateTo}
            onChange={(e) => onDateToChange(e?.target?.value ?? e ?? '')}
            disabled={!company}
          />
        </>
      );
    }
    return null;
  }, [subTab, hasStock, onHasStockChange, company, dateFrom, onDateFromChange, dateTo, onDateToChange]);

  return (
    <>
      {glReconData && !glReconData.reconciled && (
        <Alert
          variant="danger"
          className="d-flex align-items-center justify-content-between p-3 mb-3 border-0 shadow-sm rounded-4"
        >
          <div className="d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:danger-broken" className="fs-24 text-danger animate-pulse" />
            <div>
              <strong className="fs-15 analytics-card-title">GL Reconciliation Mismatch!</strong>
              <div className="fs-12 text-muted mt-1">
                The subledger total does not match GL inventory accounts. Difference:{' '}
                <strong>{formatAnalyticsAmount(glReconData.difference)}</strong>
              </div>
            </div>
          </div>
          <Button
            variant="soft-danger"
            size="sm"
            onClick={onInvestigate}
            className="d-flex align-items-center gap-1 rounded-3"
          >
            <IconifyIcon icon="solar:magnifier-broken" /> Investigate Ledger
          </Button>
        </Alert>
      )}

      {glReconData && glReconData.reconciled && (
        <Alert
          variant="success"
          className="d-flex align-items-center p-3 mb-3 border-0 shadow-sm rounded-4"
        >
          <IconifyIcon icon="solar:check-circle-broken" className="fs-24 text-success me-2" />
          <div>
            <strong className="fs-15 analytics-card-title">GL Reconciled</strong>
            <div className="fs-12 text-muted mt-1">
              Inventory subledger total matches GL inventory accounts. (
              {glReconData.inventory_account_count} accounts checked).
            </div>
          </div>
        </Alert>
      )}

      <CrudFilterPanel
        config={filterConfig}
        company={company}
        companyOptions={companies}
        onCompanyChange={onCompanyChange}
        filterValues={filterValues}
        onFilterChange={handleFilterChange}
        onResetFilters={onResetFilters}
        utilsApi={stockAnalyticsApi.getUtils}
        extraFilters={extraFilters}
      />

      {activeFilterCount > 0 && (
        <div className="d-flex justify-content-end mb-2">
          <Button
            variant="outline-secondary"
            size="sm"
            onClick={onResetFilters}
            className="d-inline-flex align-items-center gap-1 rounded-3"
            disabled={!company}
          >
            <IconifyIcon icon="solar:restart-broken" className="fs-16" /> Reset
          </Button>
        </div>
      )}
    </>
  );
}
