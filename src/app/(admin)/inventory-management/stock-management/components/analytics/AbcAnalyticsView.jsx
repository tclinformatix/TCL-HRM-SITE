'use client';

import React, { useMemo } from 'react';
import dynamic from 'next/dynamic';
import { Card, CardBody, Col, Row } from 'react-bootstrap';
import { IconifyIcon, SmartTableSection } from '@/core';
import {
  buildAbcParetoConfig,
  formatAnalyticsAmount,
  getAnalyticsThemeTokens,
} from './analyticsChartConfigs';

const ReactApexChart = dynamic(() => import('react-apexcharts'), { ssr: false });

export default function AbcAnalyticsView({
  company,
  loading,
  abcData,
  isDark,
  abcClassificationColumns,
}) {
  const { cardBg, borderColor } = getAnalyticsThemeTokens(isDark);
  const abcParetoConfig = useMemo(() => buildAbcParetoConfig(abcData, isDark), [abcData, isDark]);

  if (loading && !abcData) {
    return <div className="text-center py-5 text-muted">Generating ABC Classification...</div>;
  }

  if (!abcData) {
    return <div className="text-center py-5 text-muted">Select a company to run ABC Analysis.</div>;
  }

  return (
    <>
      <Row className="g-4 mb-4">
        <Col md={4}>
          <Card className="border shadow-none rounded-4 bg-soft-danger" style={{ borderColor }}>
            <CardBody className="p-4">
              <div className="d-flex align-items-center justify-content-between mb-2">
                <span className="badge bg-danger px-2.5 py-1.5 rounded-pill fs-11">
                  Class A (Top 70% Value)
                </span>
                <IconifyIcon icon="solar:fire-bold" className="fs-24 text-danger" />
              </div>
              <h2 className="fw-extrabold mb-1 font-monospace" style={{ fontFamily: 'Outfit, sans-serif' }}>
                {formatAnalyticsAmount(abcData.summary?.A?.total_value)}
              </h2>
              <span className="text-muted fs-12">
                {abcData.summary?.A?.item_count || 0} Critical High-Value Items
              </span>
            </CardBody>
          </Card>
        </Col>
        <Col md={4}>
          <Card className="border shadow-none rounded-4 bg-soft-warning" style={{ borderColor }}>
            <CardBody className="p-4">
              <div className="d-flex align-items-center justify-content-between mb-2">
                <span className="badge bg-warning text-dark px-2.5 py-1.5 rounded-pill fs-11">
                  Class B (Next 20% Value)
                </span>
                <IconifyIcon icon="solar:chart-2-bold" className="fs-24 text-warning" />
              </div>
              <h2 className="fw-extrabold mb-1 font-monospace" style={{ fontFamily: 'Outfit, sans-serif' }}>
                {formatAnalyticsAmount(abcData.summary?.B?.total_value)}
              </h2>
              <span className="text-muted fs-12">
                {abcData.summary?.B?.item_count || 0} Moderate Value Items
              </span>
            </CardBody>
          </Card>
        </Col>
        <Col md={4}>
          <Card className="border shadow-none rounded-4 bg-soft-success" style={{ borderColor }}>
            <CardBody className="p-4">
              <div className="d-flex align-items-center justify-content-between mb-2">
                <span className="badge bg-success px-2.5 py-1.5 rounded-pill fs-11">
                  Class C (Last 10% Value)
                </span>
                <IconifyIcon icon="solar:tag-horizontal-bold" className="fs-24 text-success" />
              </div>
              <h2 className="fw-extrabold mb-1 font-monospace" style={{ fontFamily: 'Outfit, sans-serif' }}>
                {formatAnalyticsAmount(abcData.summary?.C?.total_value)}
              </h2>
              <span className="text-muted fs-12">
                {abcData.summary?.C?.item_count || 0} Low-Value Bulk Items
              </span>
            </CardBody>
          </Card>
        </Col>
      </Row>

      <Row className="mb-4">
        <Col md={12}>
          <Card
            className="border shadow-none rounded-4"
            style={{ background: cardBg, borderColor }}
          >
            <CardBody className="p-4">
              <h5 className="card-title fw-bold mb-4 analytics-card-title">
                Consumption Analysis &amp; Pareto Distribution
              </h5>
              {abcParetoConfig ? (
                <div style={{ minHeight: '300px' }}>
                  <ReactApexChart
                    options={abcParetoConfig.options}
                    series={abcParetoConfig.series}
                    type="line"
                    height={300}
                  />
                </div>
              ) : (
                <div className="text-center py-5 text-muted">
                  No consumption logs for this period.
                </div>
              )}
            </CardBody>
          </Card>
        </Col>
      </Row>

      <SmartTableSection
        title="Inventory ABC Classification List"
        data={abcData.items || []}
        columns={abcClassificationColumns}
        tableLoading={loading}
        company={company}
        showSerial={true}
        bordered={true}
        emptyText="No inventory consumption logs."
        selectCompanyText="Select a company to run ABC classification."
      />
    </>
  );
}
