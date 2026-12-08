'use client';

import React, { useMemo } from 'react';
import dynamic from 'next/dynamic';
import { Card, CardBody, Col, Row } from 'react-bootstrap';
import { IconifyIcon, SmartTableSection } from '@/core';
import {
  buildAgingColumnConfig,
  formatAnalyticsAmount,
  getAgingBucketMeta,
  getAnalyticsThemeTokens,
} from './analyticsChartConfigs';

const ReactApexChart = dynamic(() => import('react-apexcharts'), { ssr: false });

export default function AgingAnalyticsView({
  company,
  loading,
  agingData,
  isDark,
  itemAgingColumns,
}) {
  const { cardBg, borderColor } = getAnalyticsThemeTokens(isDark);
  const bucketMeta = useMemo(() => getAgingBucketMeta(isDark), [isDark]);
  const agingColumnConfig = useMemo(
    () => buildAgingColumnConfig(agingData, isDark),
    [agingData, isDark]
  );

  if (loading && !agingData) {
    return <div className="text-center py-5 text-muted">Loading Aging Data...</div>;
  }

  if (!agingData) {
    return (
      <div className="text-center py-5 text-muted">
        Select a company to view stock aging analytics.
      </div>
    );
  }

  return (
    <>
      <h5 className="fw-bold mb-4 analytics-card-title">Inventory Aging Analysis</h5>
      <Row className="g-4 mb-4">
        <Col lg={8}>
          <Card
            className="border shadow-none rounded-4 h-100"
            style={{ background: cardBg, borderColor }}
          >
            <CardBody className="p-4">
              <h5 className="card-title fw-bold mb-4 analytics-card-title">
                Value Distribution by Age
              </h5>
              {agingColumnConfig ? (
                <div style={{ minHeight: '270px' }}>
                  <ReactApexChart
                    options={agingColumnConfig.options}
                    series={agingColumnConfig.series}
                    type="bar"
                    height={270}
                  />
                </div>
              ) : (
                <div className="text-center py-5 text-muted">No aging distribution data.</div>
              )}
            </CardBody>
          </Card>
        </Col>

        <Col lg={4}>
          <Row className="g-3">
            {Object.entries(agingData.buckets || {}).map(([bucketName, value]) => {
              const meta = bucketMeta[bucketName] || {
                label: `${bucketName} Days`,
                icon: 'solar:info-circle-broken',
                bgClass: 'bg-light',
                iconBg: 'rgba(0,0,0,0.05)',
                iconColor: '#6c757d',
              };
              return (
                <Col key={bucketName} xs={12}>
                  <Card
                    className={`border shadow-none rounded-4 ${meta.bgClass}`}
                    style={{ borderColor }}
                  >
                    <CardBody className="p-3 d-flex align-items-center justify-content-between">
                      <div className="text-start">
                        <span className="text-muted fs-11 uppercase fw-bold tracking-wider">
                          {meta.label}
                        </span>
                        <h3
                          className="mb-0 mt-1 fw-extrabold font-monospace"
                          style={{ fontSize: '20px', fontFamily: 'Outfit, sans-serif' }}
                        >
                          {formatAnalyticsAmount(value)}
                        </h3>
                      </div>
                      <div
                        className="p-2.5 rounded-4 d-flex align-items-center justify-content-center"
                        style={{ width: '44px', height: '44px', backgroundColor: meta.iconBg }}
                      >
                        <IconifyIcon
                          icon={meta.icon}
                          className="fs-22"
                          style={{ color: meta.iconColor }}
                        />
                      </div>
                    </CardBody>
                  </Card>
                </Col>
              );
            })}
          </Row>
        </Col>
      </Row>

      <SmartTableSection
        title="Detailed Item-Level Aging Records"
        data={agingData.items || []}
        columns={itemAgingColumns}
        tableLoading={loading}
        company={company}
        showSerial={true}
        bordered={true}
        emptyText="No aged inventory records found."
        selectCompanyText="Select a company to load aging details."
      />
    </>
  );
}
