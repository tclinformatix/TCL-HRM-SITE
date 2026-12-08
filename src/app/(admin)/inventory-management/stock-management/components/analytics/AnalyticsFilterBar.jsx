'use client';

import React from 'react';
import { Alert, Col, Form, Row } from 'react-bootstrap';
import {
  AppButton as Button,
  GlobalDropdown,
  IconifyIcon,
  UniversalDatePicker,
} from '@/core';
import FilterContainer from '@/components/ui/FilterContainer';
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
  appliedFilters,
  onRemoveFilter,
  onResetFilters,
}) {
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

      <FilterContainer
        activeFilterCount={activeFilterCount}
        appliedFilters={appliedFilters}
        onRemoveFilter={onRemoveFilter}
      >
        <Row className="g-2 align-items-end">
          <Col xs={12} sm={6} md={3} className="d-flex">
            <GlobalDropdown
              className="w-100"
              type="company"
              utilsApi={stockAnalyticsApi.getUtils}
              value={company}
              onChange={(e) => onCompanyChange(e.target.value)}
              label="Company"
              placeholder="Select Company…"
            />
          </Col>

          <Col xs={12} sm={6} md={3}>
            <GlobalDropdown
              className="w-100"
              type="erp_inv_stock_warehouse"
              utilsApi={stockAnalyticsApi.getUtils}
              companyId={company}
              value={warehouse}
              label="Warehouse"
              onChange={(e) => onWarehouseChange(e.target.value)}
              onOptionResolved={onWarehouseOptionResolved}
              placeholder="All Warehouses"
              disabled={!company}
            />
          </Col>

          {subTab === 'valuation' && (
            <>
              <Col xs={12} sm={6} md={2}>
                <GlobalDropdown
                  className="w-100"
                  type="erp_inv_stock_status"
                  utilsApi={stockAnalyticsApi.getUtils}
                  companyId={company}
                  value={stockStatus}
                  label="Stock Status"
                  onChange={(e) => onStockStatusChange(e.target.value)}
                  onOptionResolved={onStatusOptionResolved}
                  placeholder="All Statuses"
                  disabled={!company}
                />
              </Col>
              <Col xs={12} sm={6} md={2} className="pb-2">
                <Form.Check
                  type="switch"
                  id="has-stock-analytics-switch"
                  label="In Stock Only"
                  checked={hasStock === 'true'}
                  onChange={(e) => onHasStockChange(e.target.checked ? 'true' : '')}
                  disabled={!company}
                  className="fs-13 text-muted mb-1"
                />
              </Col>
            </>
          )}

          {subTab === 'abc' && (
            <>
              <Col xs={12} sm={6} md={2}>
                <Form.Group className="w-100">
                  <Form.Label>Date From</Form.Label>
                  <UniversalDatePicker
                    type="date"
                    className="form-control-sm rounded"
                    style={{ height: 42 }}
                    value={dateFrom}
                    onChange={(e) => onDateFromChange(e.target.value)}
                    disabled={!company}
                  />
                </Form.Group>
              </Col>
              <Col xs={12} sm={6} md={2}>
                <Form.Group className="w-100">
                  <Form.Label>Date To</Form.Label>
                  <UniversalDatePicker
                    type="date"
                    className="form-control-sm rounded"
                    style={{ height: 42 }}
                    value={dateTo}
                    onChange={(e) => onDateToChange(e.target.value)}
                    disabled={!company}
                  />
                </Form.Group>
              </Col>
            </>
          )}
        </Row>

        <Row className="mt-2">
          <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
            <Button
              variant="outline-secondary"
              size="sm"
              onClick={onResetFilters}
              style={{ height: 38 }}
              className="d-inline-flex align-items-center gap-1 rounded-3"
              disabled={!company}
            >
              <IconifyIcon icon="solar:restart-broken" className="fs-16" /> Reset
            </Button>
          </Col>
        </Row>
      </FilterContainer>
    </>
  );
}
