'use client';

import React, { useMemo } from 'react';
import dynamic from 'next/dynamic';
import { Card, CardBody, Col, Row } from 'react-bootstrap';
import { IconifyIcon, SmartTableSection } from '@/core';
import {
  buildValuationCategoryBarConfig,
  buildValuationStatusDonutConfig,
  formatAnalyticsAmount,
  getAnalyticsThemeTokens,
} from './analyticsChartConfigs';

const ReactApexChart = dynamic(() => import('react-apexcharts'), { ssr: false });

export default function ValuationAnalyticsView({
  company,
  loading,
  valuationData,
  isDark,
  warehouseValuationColumns,
  itemValuationColumns,
  valuationSearchText,
  onSearchChange,
  valuationPage,
  onPageChange,
  valuationPageSize,
  onPageSizeChange,
}) {
  const { cardBg, borderColor } = getAnalyticsThemeTokens(isDark);

  const valuationStatusDonutConfig = useMemo(
    () => buildValuationStatusDonutConfig(valuationData, isDark),
    [valuationData, isDark]
  );

  const valuationCategoryBarConfig = useMemo(
    () => buildValuationCategoryBarConfig(valuationData, isDark),
    [valuationData, isDark]
  );

  const valuationItems = useMemo(() => {
    if (Array.isArray(valuationData?.items)) return valuationData.items;
    if (Array.isArray(valuationData?.items?.results)) return valuationData.items.results;
    if (Array.isArray(valuationData?.results)) return valuationData.results;
    return [];
  }, [valuationData]);

  const valuationPagination = useMemo(() => {
    const itemPage =
      valuationData?.items && !Array.isArray(valuationData.items)
        ? valuationData.items
        : valuationData;
    const meta = itemPage?.pagination || itemPage || {};
    const currentPage = meta.current_page ?? meta.page ?? valuationPage;
    const totalPage = meta.total_pages ?? meta.num_pages ?? 1;

    return {
      currentPage,
      totalPage,
      previousPage: meta.previous ?? (meta.has_previous ? currentPage - 1 : null),
      nextPage: meta.next ?? (meta.has_next ? currentPage + 1 : null),
      totalRecords: meta.count ?? meta.total_count ?? valuationItems.length,
    };
  }, [valuationData, valuationItems.length, valuationPage]);

  if (loading && !valuationData) {
    return <div className="text-center py-5 text-muted">Loading Valuation Data...</div>;
  }

  if (!valuationData) {
    return (
      <div className="text-center py-5 text-muted">
        Select a company to view stock valuation analytics.
      </div>
    );
  }

  return (
    <>
      <Row className="mb-4">
        <Col md={12}>
          <Card className="border shadow-none rounded-4 kpi-gradient-1">
            <CardBody className="p-4 d-flex align-items-center justify-content-between">
              <div>
                <span className="text-muted fs-11 uppercase fw-bold tracking-wider">
                  Total Inventory Value
                </span>
                <h2
                  className="mb-0 mt-1 fw-extrabold text-primary font-monospace"
                  style={{ fontSize: '32px', fontFamily: 'Outfit, sans-serif' }}
                >
                  {formatAnalyticsAmount(valuationData.total_value)}
                </h2>
              </div>
              <div
                className="bg-soft-primary p-3 rounded-4 d-flex align-items-center justify-content-center"
                style={{ width: '60px', height: '60px' }}
              >
                <IconifyIcon icon="solar:chart-bold" className="fs-32 text-primary" />
              </div>
            </CardBody>
          </Card>
        </Col>
      </Row>

      <Row className="g-4 mb-4">
        <Col lg={6}>
          <Card
            className="border shadow-none rounded-4 h-100"
            style={{ background: cardBg, borderColor }}
          >
            <CardBody className="p-4">
              <h5 className="card-title fw-bold mb-4 analytics-card-title">
                Stock Valuation by Status
              </h5>
              {valuationStatusDonutConfig && valuationData.by_status?.length > 0 ? (
                <div style={{ minHeight: '270px' }}>
                  <ReactApexChart
                    options={valuationStatusDonutConfig.options}
                    series={valuationStatusDonutConfig.series}
                    type="donut"
                    height={270}
                  />
                </div>
              ) : (
                <div className="text-center py-5 text-muted">No data available.</div>
              )}
            </CardBody>
          </Card>
        </Col>

        <Col lg={6}>
          <Card
            className="border shadow-none rounded-4 h-100"
            style={{ background: cardBg, borderColor }}
          >
            <CardBody className="p-4">
              <h5 className="card-title fw-bold mb-4 analytics-card-title">
                Stock Valuation by Category
              </h5>
              {valuationCategoryBarConfig && valuationData.by_category?.length > 0 ? (
                <div style={{ minHeight: '270px' }}>
                  <ReactApexChart
                    options={valuationCategoryBarConfig.options}
                    series={valuationCategoryBarConfig.series}
                    type="bar"
                    height={270}
                  />
                </div>
              ) : (
                <div className="text-center py-5 text-muted">No data available.</div>
              )}
            </CardBody>
          </Card>
        </Col>
      </Row>

      <Row className="g-4 mb-4">
        <Col lg={12}>
          <SmartTableSection
            title="Stock Valuation by Warehouse"
            data={valuationData.by_warehouse || []}
            columns={warehouseValuationColumns}
            tableLoading={loading}
            company={company}
            showSerial={false}
            bordered={true}
            emptyText="No warehouse data."
            selectCompanyText="Select a company to load warehouse valuation."
          />
        </Col>
      </Row>

      <SmartTableSection
        title="Detailed Item-Level Valuation Breakdown"
        data={valuationItems}
        columns={itemValuationColumns}
        tableLoading={loading}
        company={company}
        searchPlaceholder="Search by Item name, Item SKU"
        searchText={valuationSearchText}
        onSearchChange={onSearchChange}
        pagination={valuationPagination}
        pageSize={valuationPageSize}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
        showSerial={true}
        bordered={true}
        emptyText="No items match the active filters."
        selectCompanyText="Select a company to load item-level valuation."
      />
    </>
  );
}
