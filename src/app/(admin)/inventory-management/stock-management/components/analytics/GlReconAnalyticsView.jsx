'use client';

import React from 'react';
import { Badge, Card, CardBody, Col, Row } from 'react-bootstrap';
import { AppButton as Button, IconifyIcon } from '@/core';
import { formatAnalyticsAmount, getAnalyticsThemeTokens } from './analyticsChartConfigs';

export default function GlReconAnalyticsView({
  loading,
  glReconData,
  isDark,
  onInvestigate,
}) {
  const { cardBg, borderColor } = getAnalyticsThemeTokens(isDark);

  if (loading && !glReconData) {
    return <div className="text-center py-5 text-muted">Loading GL Reconciliation...</div>;
  }

  if (!glReconData) {
    return (
      <div className="text-center py-5 text-muted">
        Select a company to load GL Reconciliation ledger data.
      </div>
    );
  }

  const subVal = Number(glReconData.subledger_value || 0);
  const glVal = Number(glReconData.gl_inventory_value || 0);
  const total = subVal + glVal;
  const subledgerPct = total > 0 ? (subVal / total) * 100 : 50;
  const glPct = total > 0 ? (glVal / total) * 100 : 50;

  return (
    <>
      <Card
        className="border shadow-none rounded-4 mb-4"
        style={{ background: cardBg, borderColor }}
      >
        <CardBody className="p-4">
          <h5 className="fw-bold mb-4 analytics-card-title">Valuation Reconciliation Bridge</h5>

          <div className="d-flex flex-column flex-md-row align-items-stretch justify-content-between gap-4 py-2">
            {/* Left Node: Subledger */}
            <div
              className="d-flex flex-column justify-content-center p-3 rounded-4 border text-center flex-fill position-relative"
              style={{
                background: isDark ? 'rgba(79, 70, 229, 0.05)' : 'rgba(79, 70, 229, 0.03)',
                borderColor: isDark ? 'rgba(79, 70, 229, 0.3)' : 'rgba(79, 70, 229, 0.15)',
                minWidth: '220px',
              }}
            >
              <div className="d-flex align-items-center justify-content-center gap-2 mb-2">
                <div className="bg-soft-primary p-2 rounded-3 text-primary">
                  <IconifyIcon icon="solar:box-bold" className="fs-20" />
                </div>
                <span className="fw-bold fs-12 uppercase tracking-wider">Stock Subledger</span>
              </div>
              <h4
                className="mb-0 fw-extrabold text-primary font-monospace"
                style={{ fontFamily: 'Outfit, sans-serif' }}
              >
                {formatAnalyticsAmount(glReconData.subledger_value)}
              </h4>
              <span className="text-secondary fw-medium fs-11 mt-1">
                Physical &amp; System Stock Balance
              </span>
            </div>

            {/* Middle Node: Connector */}
            <div
              className="d-flex flex-column align-items-center justify-content-center flex-fill px-2 py-2"
              style={{ minWidth: '200px' }}
            >
              <Badge
                bg={glReconData.reconciled ? 'success' : 'danger'}
                className="fw-bold px-3 py-1.5 fs-11 mb-2"
              >
                {glReconData.reconciled ? 'FULLY RECONCILED' : 'OUT OF BALANCE'}
              </Badge>

              <div className="w-100 d-flex align-items-center justify-content-center position-relative my-2">
                <div
                  style={{
                    height: '2px',
                    width: '80%',
                    borderTop: glReconData.reconciled
                      ? '2px solid #10b981'
                      : '2px dashed #ef4444',
                  }}
                />
                <div
                  className="position-absolute bg-white px-2"
                  style={{
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    background: cardBg,
                  }}
                >
                  <div
                    className={`rounded-circle p-2 border d-flex align-items-center justify-content-center ${
                      glReconData.reconciled
                        ? 'border-success text-success bg-soft-success'
                        : 'border-danger text-danger bg-soft-danger animate-pulse'
                    }`}
                  >
                    <IconifyIcon
                      icon={
                        glReconData.reconciled
                          ? 'solar:check-circle-bold'
                          : 'solar:danger-bold'
                      }
                      className="fs-18"
                    />
                  </div>
                </div>
              </div>

              {Number(glReconData.difference) !== 0 && (
                <div className="text-center mt-2">
                  <span className="text-secondary fw-semibold fs-11">Reconciliation Gap</span>
                  <div className="font-monospace fw-bold text-danger fs-13">
                    {formatAnalyticsAmount(glReconData.difference)}
                  </div>
                </div>
              )}
            </div>

            {/* Right Node: General Ledger */}
            <div
              className="d-flex flex-column justify-content-center p-3 rounded-4 border text-center flex-fill position-relative"
              style={{
                background: isDark ? 'rgba(16, 185, 129, 0.05)' : 'rgba(16, 185, 129, 0.03)',
                borderColor: isDark ? 'rgba(16, 185, 129, 0.3)' : 'rgba(16, 185, 129, 0.15)',
                minWidth: '220px',
              }}
            >
              <div className="d-flex align-items-center justify-content-center gap-2 mb-2">
                <div className="bg-soft-success p-2 rounded-3 text-success">
                  <IconifyIcon icon="solar:wallet-bold" className="fs-20" />
                </div>
                <span className="fw-bold fs-12 uppercase tracking-wider">General Ledger</span>
              </div>
              <h4
                className="mb-0 fw-extrabold text-success font-monospace"
                style={{ fontFamily: 'Outfit, sans-serif' }}
              >
                {formatAnalyticsAmount(glReconData.gl_inventory_value)}
              </h4>
              <span className="text-secondary fw-medium fs-11 mt-1">
                Inventory Accounts Balance
              </span>
            </div>
          </div>

          <div className="mt-4 pt-3 border-top">
            <div className="d-flex justify-content-between align-items-center mb-1">
              <span className="text-secondary fw-bold fs-11 uppercase">Valuation Weight Ratio</span>
              <span className="text-secondary fw-semibold fs-11">
                Subledger vs GL Account Balance
              </span>
            </div>
            <div
              className="progress rounded-pill overflow-hidden"
              style={{ height: '8px', background: isDark ? '#374151' : '#f3f4f6' }}
            >
              <div
                className="progress-bar bg-primary"
                role="progressbar"
                style={{ width: `${subledgerPct}%` }}
              />
              <div
                className="progress-bar bg-success"
                role="progressbar"
                style={{ width: `${glPct}%` }}
              />
            </div>
            <div className="d-flex justify-content-between mt-1 fs-11 text-secondary fw-semibold">
              <span>Subledger: {subledgerPct.toFixed(1)}%</span>
              <span>GL: {glPct.toFixed(1)}%</span>
            </div>
          </div>
        </CardBody>
      </Card>

      <Row className="g-4">
        <Col lg={7}>
          <Card
            className="border shadow-none rounded-4 h-100"
            style={{ background: cardBg, borderColor }}
          >
            <CardBody className="p-4 d-flex flex-column justify-content-between">
              <div>
                <h5 className="fw-bold mb-4 analytics-card-title">General Ledger Audit Profile</h5>
                <div className="d-flex flex-column gap-3">
                  <div className="d-flex justify-content-between align-items-center py-2.5 border-bottom">
                    <span className="text-muted fs-13">Reconciliation Status</span>
                    <Badge
                      bg={glReconData.reconciled ? 'success' : 'danger'}
                      className="fw-bold px-3 py-1.5 fs-11"
                    >
                      {glReconData.reconciled ? 'FULLY RECONCILED' : 'OUT OF BALANCE'}
                    </Badge>
                  </div>
                  <div className="d-flex justify-content-between align-items-center py-2.5 border-bottom">
                    <span className="text-muted fs-13">GL Code Accounts Audited</span>
                    <span className="fw-bold font-monospace fs-13">
                      {glReconData.inventory_account_count} Accounts
                    </span>
                  </div>
                </div>
              </div>

              {glReconData.note && (
                <div className="mt-4 p-3 bg-light rounded-4 text-muted fs-12 lh-base border border-dashed border-primary">
                  <div className="d-flex align-items-start gap-2">
                    <IconifyIcon
                      icon="solar:info-square-bold"
                      className="mt-0.5 fs-16 text-primary flex-shrink-0"
                    />
                    <span>{glReconData.note}</span>
                  </div>
                </div>
              )}
            </CardBody>
          </Card>
        </Col>

        <Col lg={5}>
          <Card
            className={`border shadow-none border-start border-4 rounded-4 h-100 ${
              !glReconData.reconciled ? 'border-start-danger' : 'border-start-success'
            }`}
            style={{ background: cardBg, borderColor }}
          >
            <CardBody className="p-4 d-flex flex-column justify-content-between">
              <div>
                <div className="d-flex align-items-center gap-2 mb-3">
                  <IconifyIcon
                    icon={
                      !glReconData.reconciled
                        ? 'solar:magnifier-broken'
                        : 'solar:check-circle-broken'
                    }
                    className={`fs-24 ${
                      !glReconData.reconciled ? 'text-danger' : 'text-success'
                    }`}
                  />
                  <h5 className="fw-bold mb-0 analytics-card-title">
                    {!glReconData.reconciled ? 'Discrepancy Diagnostics' : 'Subledger Health'}
                  </h5>
                </div>

                <p className="text-muted fs-13 lh-base mb-3">
                  {!glReconData.reconciled
                    ? 'The inventory ledger records do not match the General Ledger account lines. Use the diagnostics below to identify matching errors.'
                    : 'No discrepancies detected. Subledger valuations match General Ledger category balances.'}
                </p>

                {!glReconData.reconciled && (
                  <div className="fs-12 text-muted mt-2">
                    <div className="d-flex align-items-center gap-2 mb-2">
                      <IconifyIcon
                        icon="solar:danger-triangle-broken"
                        className="text-danger flex-shrink-0 fs-16"
                      />
                      <span>Check for unposted Journal Vouchers.</span>
                    </div>
                    <div className="d-flex align-items-center gap-2 mb-2">
                      <IconifyIcon
                        icon="solar:danger-triangle-broken"
                        className="text-danger flex-shrink-0 fs-16"
                      />
                      <span>Inspect manual journals direct to stock GL codes.</span>
                    </div>
                    <div className="d-flex align-items-center gap-2">
                      <IconifyIcon
                        icon="solar:danger-triangle-broken"
                        className="text-danger flex-shrink-0 fs-16"
                      />
                      <span>Review recent QC write-offs or scrap entries.</span>
                    </div>
                  </div>
                )}
              </div>

              <Button
                variant={!glReconData.reconciled ? 'danger' : 'outline-secondary'}
                className="w-100 mt-4 d-flex align-items-center justify-content-center gap-2 rounded-3 py-2 fw-semibold"
                onClick={onInvestigate}
              >
                <IconifyIcon icon="solar:bill-list-broken" /> Open Stock Ledger Audit Trail
              </Button>
            </CardBody>
          </Card>
        </Col>
      </Row>
    </>
  );
}
