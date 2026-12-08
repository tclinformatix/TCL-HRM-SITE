'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Badge, Card, CardBody, Col, ProgressBar, Row, Spinner } from 'react-bootstrap';
import { IconifyIcon, showToast, useWorkspaceScope } from '@/core';
import InfoAlert from '@/components/ui/InfoAlert';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import { formatAmount, formatMoney } from '@/utils/numberFormatter';
import ConstructionFilterBar from '../../../_shared/ConstructionFilterBar';
import { wipApi } from '../../../utils/wipApi';

const n = (v) => Number(v) || 0;

const StatementLine = ({ label, value, money = true, highlight, accent, explainer }) => (
  <div
    className="d-flex flex-column py-3 border-bottom"
    style={{ borderColor: 'var(--bs-border-color)' }}
  >
    <div className="d-flex align-items-center justify-content-between mb-1">
      <span className={`fs-7 ${highlight ? 'fw-bold text-dark' : 'text-secondary'}`}>{label}</span>
      <div
        className="flex-grow-1 mx-2 border-bottom"
        style={{
          borderStyle: 'dotted',
          borderColor: 'var(--bs-border-color)',
          height: '1em',
        }}
      />
      <div className={`fs-7 font-monospace fw-bold ${accent ? `text-${accent}` : 'text-dark'}`}>
        {value == null ? '—' : money ? formatMoney(value) : value}
      </div>
    </div>
    {explainer && (
      <span className="text-muted fs-8 mt-0.5" style={{ fontSize: '0.68rem', opacity: 0.8 }}>
        {explainer}
      </span>
    )}
  </div>
);

const ReportTab = ({ project }) => {
  const { companyId } = useWorkspaceScope();

  const dropdownConfig = useMemo(() => ({
    company: {
      value: companyId,
      queryParamKey: 'company_id',
    },
    project: {
      dependsOn: 'company',
      apiKey: 'project',
      queryParamKey: 'project_code',
      label: 'Project',
      valueKey: 'project_code',
      labelKey: (item) => `${item.project_name} (${item.project_code})`,
    },
  }), [companyId]);

  const {
    fields,
    handleFilterChange,
    handleClearFilters,
    activeFilters,
    activeFilterCount,
    appliedFilters,
  } = useDependencyDropdowns(wipApi.wipReportUtils, dropdownConfig);

  useEffect(() => {
    if (project !== undefined) {
      handleFilterChange('project_code', project);
    }
  }, [project, handleFilterChange]);

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);

  const activeProjectCode = activeFilters.project_code;

  const load = useCallback(async () => {
    const projCode = activeProjectCode || project;
    if (!projCode) {
      setReport(null);
      return;
    }
    setLoading(true);
    try {
      const d = await wipApi.report({
        project_code: projCode,
        company_id: companyId || undefined,
      });
      setReport(d?.data || d);
    } catch (err) {
      showToast(err.message || 'Failed to load WIP report.', 'danger');
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, [project, activeProjectCode, companyId]);

  useEffect(() => {
    load();
  }, [load]);

  const net = report ? n(report.over_under_billed) : 0;
  const billingStatus =
    report?.billing_status || (net > 0 ? 'underbilled' : net < 0 ? 'overbilled' : 'balanced');
  const isOverbilled = billingStatus === 'overbilled';
  const isBalanced = billingStatus === 'balanced';
  const positionTone = isBalanced ? 'secondary' : isOverbilled ? 'danger' : 'success';
  const positionLabel = isBalanced
    ? 'Billing Position: Balanced'
    : isOverbilled
      ? 'Billing Position: Overbilled (Liability)'
      : 'Billing Position: Underbilled (Asset)';
  const positionIcon = isBalanced
    ? 'solar:scale-broken'
    : isOverbilled
      ? 'solar:shield-warning-broken'
      : 'solar:verified-check-broken';
  const netLabel = isBalanced
    ? 'Balanced (Nothing Unbilled)'
    : isOverbilled
      ? 'Overbilled Liability (Deferred)'
      : 'Underbilled Asset (Unbilled)';
  const gl = report?.gl_reconciliation || {};

  const unbilledDiff = Math.abs(
    n(report?.underbilled_unbilled_receivable) - n(gl.gl_unbilled_receivable)
  );
  const deferredDiff = Math.abs(
    n(report?.overbilled_deferred_revenue) - n(gl.gl_deferred_revenue)
  );
  const reconciled = gl.last_run_no && unbilledDiff < 1 && deferredDiff < 1;

  const totalContract = report ? n(report.total_contract_value) : 0;
  const earnedRevenue = report ? n(report.earned_revenue) : 0;
  const amountBilled = report ? n(report.amount_billed_to_date) : 0;
  const totalCosts = report ? n(report.total_costs_to_date) : 0;
  const revisedEstimate = report ? n(report.revised_estimated_cost) : 0;
  const wipRelieved = report ? n(report.wip_relieved) : 0;

  const percentComplete = n(report?.percent_complete);
  const costBurnRate = revisedEstimate > 0 ? (totalCosts / revisedEstimate) * 100 : 0;
  const reliefRate = totalCosts > 0 ? (wipRelieved / totalCosts) * 100 : 0;

  return (
    <>
      <ConstructionFilterBar
        fields={fields}
        filterKeys={['project_code']}
        activeFilterCount={activeFilterCount}
        appliedFilters={appliedFilters}
        handleFilterChange={handleFilterChange}
        handleClearFilters={handleClearFilters}
        className="mb-3"
      />

      {loading ? (
        <div className="text-center py-5 text-muted">
          <Spinner animation="border" size="sm" className="me-2" />
          <span>Generating WIP financial report...</span>
        </div>
      ) : !report ? (
        <InfoAlert variant="info" className="mb-0">
          {!companyId
            ? 'Select a company first.'
            : !(activeFilters.project_code || project)
              ? 'Select a project to generate its WIP report.'
              : 'No WIP data for this project yet.'}
        </InfoAlert>
      ) : (
        <>
          <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between pb-3 border-bottom mb-4 mt-3 gap-2">
            <div>
              <span
                className="text-uppercase text-muted fw-bold tracking-widest"
                style={{ fontSize: '0.62rem' }}
              >
                WIP Statement of Position
              </span>
              <h4 className="fw-extrabold text-dark mb-0 d-flex align-items-center gap-2 mt-1">
                <IconifyIcon icon="solar:folder-with-files-broken" className="text-primary" />
                {report.project_code}
                {report.contract_no && (
                  <span className="badge bg-light text-muted border font-monospace fs-7 fw-normal py-1 px-2">
                    {report.contract_no}
                  </span>
                )}
              </h4>
            </div>
            <div>
              <Badge
                bg={`${positionTone}-subtle`}
                className={`text-${positionTone} py-2 px-3 fs-7 border`}
                style={{
                  borderColor: `var(--bs-${positionTone}-border-subtle)`,
                }}
              >
                <IconifyIcon icon={positionIcon} className="me-1" />
                {positionLabel}
              </Badge>
            </div>
          </div>

          <Card className="border-0 shadow-sm mb-4 bg-white overflow-hidden">
            <CardBody className="p-4">
              <h6 className="fw-extrabold text-dark mb-3 d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:calculator-minimalistic-broken" className="text-primary" />
                WIP Revenue & Billing Flow Calculations
              </h6>

              <div className="bg-light p-3 rounded-3 mb-3 border">
                <div className="text-muted fw-bold text-uppercase fs-8 mb-2 tracking-wider text-primary">
                  Step 1: Calculate Earned Revenue
                </div>
                <div className="d-flex flex-column flex-md-row align-items-center justify-content-between gap-3 gap-md-4 text-center text-md-start">
                  <div className="flex-grow-1" style={{ minWidth: 150 }}>
                    <span className="text-muted fs-8 d-block mb-1">Contract Value</span>
                    <span className="font-monospace fw-bold text-dark fs-5">
                      {formatAmount(totalContract)}
                    </span>
                  </div>

                  <div className="text-muted fs-5 fw-bold px-2">×</div>

                  <div className="flex-grow-1" style={{ minWidth: 150 }}>
                    <span className="text-muted fs-8 d-block mb-1">Completion Progress</span>
                    <span className="font-monospace fw-bold text-dark fs-5">
                      {percentComplete.toFixed(1)}%
                    </span>
                    <span className="text-muted d-block fs-9 mt-0.5">(Actual Cost / Est. Cost)</span>
                  </div>

                  <div className="text-muted fs-5 fw-bold px-2">=</div>

                  <div
                    className="flex-grow-1 bg-primary bg-opacity-10 border p-3 rounded-3"
                    style={{
                      minWidth: 180,
                      borderColor: 'var(--bs-primary-border-subtle)',
                    }}
                  >
                    <span className="text-primary fw-semibold fs-8 d-block mb-1">
                      Earned Revenue
                    </span>
                    <span className="font-monospace fw-extrabold text-primary fs-5">
                      {formatAmount(earnedRevenue)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-light p-3 rounded-3 border">
                <div className="text-muted fw-bold text-uppercase fs-8 mb-2 tracking-wider text-success">
                  Step 2: Compare Earned Revenue vs Billings
                </div>
                <div className="d-flex flex-column flex-md-row align-items-center justify-content-between gap-3 gap-md-4 text-center text-md-start">
                  <div className="flex-grow-1" style={{ minWidth: 150 }}>
                    <span className="text-muted fs-8 d-block mb-1">Earned Revenue</span>
                    <span className="font-monospace fw-bold text-dark fs-5">
                      {formatAmount(earnedRevenue)}
                    </span>
                  </div>

                  <div className="text-muted fs-5 fw-bold px-2">−</div>

                  <div className="flex-grow-1" style={{ minWidth: 150 }}>
                    <span className="text-muted fs-8 d-block mb-1">Amount Billed to Date</span>
                    <span className="font-monospace fw-bold text-dark fs-5">
                      {formatAmount(amountBilled)}
                    </span>
                    <span className="text-muted d-block fs-9 mt-0.5">(Client Invoices Raised)</span>
                  </div>

                  <div className="text-muted fs-5 fw-bold px-2">=</div>

                  <div
                    className={`flex-grow-1 p-3 rounded-3 border bg-${positionTone} bg-opacity-10`}
                    style={{
                      minWidth: 220,
                      borderColor: `var(--bs-${positionTone}-border-subtle)`,
                    }}
                  >
                    <span className={`fw-semibold fs-8 d-block mb-1 text-${positionTone}`}>
                      {netLabel}
                    </span>
                    <span className={`font-monospace fw-extrabold fs-5 text-${positionTone}`}>
                      {formatMoney(Math.abs(net))}
                    </span>
                  </div>
                </div>
              </div>
            </CardBody>
          </Card>

          <Row className="g-4">
            <Col lg={7} md={12}>
              <Card className="border-0 shadow-sm bg-white mb-3">
                <CardBody className="p-4">
                  <div className="border-bottom pb-2 mb-3">
                    <h6 className="fw-bold text-dark mb-0 d-flex align-items-center gap-2">
                      <IconifyIcon icon="solar:bill-list-broken" className="text-primary" />
                      1. Revenue & Billings Statement
                    </h6>
                  </div>
                  <StatementLine
                    label="Total Contract Value"
                    value={totalContract}
                    explainer="Approved contract amount plus change orders."
                  />
                  <StatementLine
                    label="Earned Revenue"
                    value={earnedRevenue}
                    highlight
                    explainer="Value of the work finished based on budget consumption."
                  />
                  <StatementLine
                    label="Amount Billed to Date"
                    value={amountBilled}
                    explainer="Cumulative progress billings generated and sent to the client."
                  />
                  <StatementLine
                    label="Revenue Received to Date"
                    value={report.revenue_received_to_date}
                    explainer="Actual cash collected from the client for issued billings."
                  />

                  <div className="mt-4 pt-3 border-bottom pb-2 mb-3">
                    <h6 className="fw-bold text-dark mb-0 d-flex align-items-center gap-2">
                      <IconifyIcon icon="solar:pie-chart-2-broken" className="text-primary" />
                      2. Cost & Budget Forecasting
                    </h6>
                  </div>
                  <StatementLine
                    label="Original Estimated Cost"
                    value={report.original_estimated_cost}
                    explainer="The baseline project cost budget approved at the start."
                  />
                  <StatementLine
                    label="Revised Estimated Cost"
                    value={revisedEstimate}
                    explainer="Current total estimated budget including all active adjustments."
                  />
                  <StatementLine
                    label="Total Costs to Date (WIP)"
                    value={totalCosts}
                    highlight
                    explainer="Actual costs recorded in General Ledger WIP accounts for the project."
                  />
                  <StatementLine
                    label="Committed Costs"
                    value={report.committed_costs}
                    explainer="Outstanding commitments from open Purchase Orders or subcontractor agreements."
                  />
                  <StatementLine
                    label="Cost to Complete"
                    value={report.cost_to_complete}
                    explainer="Estimated remaining expenditures needed to finalize the project scope."
                  />
                </CardBody>
              </Card>
            </Col>

            <Col lg={5} md={12}>
              <Card className="border-0 shadow-sm bg-white mb-4">
                <CardBody className="p-4">
                  <div className="d-flex align-items-center justify-content-between border-bottom pb-2 mb-3">
                    <h6 className="fw-bold text-dark mb-0 d-flex align-items-center gap-2">
                      <IconifyIcon icon="solar:check-square-broken" className="text-primary" />
                      GL Ledger Reconciliation
                    </h6>
                    {gl.last_run_no ? (
                      reconciled ? (
                        <Badge
                          bg="success-subtle"
                          className="text-success border border-success-subtle py-1 px-2 font-monospace fs-8"
                        >
                          RECONCILED
                        </Badge>
                      ) : (
                        <Badge
                          bg="warning-subtle"
                          className="text-warning border border-warning-subtle py-1 px-2 font-monospace fs-8"
                        >
                          UNBALANCED
                        </Badge>
                      )
                    ) : (
                      <Badge bg="light" className="text-muted border py-1 px-2 font-monospace fs-8">
                        NO RUN
                      </Badge>
                    )}
                  </div>

                  <p
                    className="text-muted fs-8 mb-3"
                    style={{ fontSize: '0.72rem', lineHeight: '1.3' }}
                  >
                    Reconciles subledger WIP values with General Ledger balances to identify any
                    missing postings or transaction journal errors.
                  </p>

                  <div className="p-3 bg-light rounded-3 mb-3 border">
                    <div className="d-flex justify-content-between mb-2">
                      <span className="text-muted fs-8 fw-semibold uppercase">Account</span>
                      <div className="d-flex gap-4">
                        <span
                          className="text-muted fs-8 fw-semibold uppercase text-end"
                          style={{ width: 80 }}
                        >
                          Subledger
                        </span>
                        <span
                          className="text-muted fs-8 fw-semibold uppercase text-end"
                          style={{ width: 80 }}
                        >
                          GL Balance
                        </span>
                        <span
                          className="text-muted fs-8 fw-semibold uppercase text-end"
                          style={{ width: 80 }}
                        >
                          Variance
                        </span>
                      </div>
                    </div>

                    <div className="d-flex justify-content-between align-items-center py-2.5 border-bottom">
                      <span className="text-dark fs-7 fw-medium">Unbilled Asset</span>
                      <div className="d-flex gap-4 font-monospace fs-7 text-end">
                        <span className="text-dark fw-bold" style={{ width: 80 }}>
                          {formatAmount(report.underbilled_unbilled_receivable)}
                        </span>
                        <span className="text-secondary" style={{ width: 80 }}>
                          {gl.gl_unbilled_receivable != null
                            ? formatAmount(gl.gl_unbilled_receivable)
                            : '—'}
                        </span>
                        <span
                          className={`fw-bold ${unbilledDiff < 1 ? 'text-success' : 'text-danger'}`}
                          style={{ width: 80 }}
                        >
                          {unbilledDiff < 1 ? (
                            <span className="d-flex align-items-center justify-content-end gap-1">
                              <IconifyIcon
                                icon="solar:check-circle-broken"
                                className="text-success"
                                width={14}
                                height={14}
                              />
                              {formatAmount(unbilledDiff)}
                            </span>
                          ) : (
                            formatAmount(unbilledDiff)
                          )}
                        </span>
                      </div>
                    </div>

                    <div className="d-flex justify-content-between align-items-center py-2.5">
                      <span className="text-dark fs-7 fw-medium">Deferred Liab.</span>
                      <div className="d-flex gap-4 font-monospace fs-7 text-end">
                        <span className="text-dark fw-bold" style={{ width: 80 }}>
                          {formatAmount(report.overbilled_deferred_revenue)}
                        </span>
                        <span className="text-secondary" style={{ width: 80 }}>
                          {gl.gl_deferred_revenue != null
                            ? formatAmount(gl.gl_deferred_revenue)
                            : '—'}
                        </span>
                        <span
                          className={`fw-bold ${deferredDiff < 1 ? 'text-success' : 'text-danger'}`}
                          style={{ width: 80 }}
                        >
                          {deferredDiff < 1 ? (
                            <span className="d-flex align-items-center justify-content-end gap-1">
                              <IconifyIcon
                                icon="solar:check-circle-broken"
                                className="text-success"
                                width={14}
                                height={14}
                              />
                              {formatAmount(deferredDiff)}
                            </span>
                          ) : (
                            formatAmount(deferredDiff)
                          )}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="d-flex align-items-start gap-2 p-2.5 bg-light bg-opacity-50 border rounded-3 fs-8 text-secondary">
                    <IconifyIcon
                      icon={
                        reconciled ? 'solar:shield-check-broken' : 'solar:shield-warning-broken'
                      }
                      className={reconciled ? 'text-success mt-0.5' : 'text-warning mt-0.5'}
                      width={16}
                      height={16}
                    />
                    <div style={{ lineHeight: '1.3' }}>
                      {reconciled ? (
                        <span>
                          WIP subledger balances match General Ledger (Run:{' '}
                          <strong>{gl.last_run_no}</strong>). Audit trail verified.
                        </span>
                      ) : gl.last_run_no ? (
                        <span>
                          Ledger balance mismatch of{' '}
                          <strong>{formatAmount(Math.max(unbilledDiff, deferredDiff))}</strong>{' '}
                          detected. Check for unposted journal entries.
                        </span>
                      ) : (
                        <span>
                          Run Revenue Recognition to post and reconcile balances to GL accounts.
                        </span>
                      )}
                    </div>
                  </div>
                </CardBody>
              </Card>

              <Card className="border-0 shadow-sm bg-white">
                <CardBody className="p-4">
                  <div className="border-bottom pb-2 mb-3">
                    <h6 className="fw-bold text-dark mb-0 d-flex align-items-center gap-2">
                      <IconifyIcon icon="solar:hand-stars-broken" className="text-primary" />
                      Profitability & Progress Rates
                    </h6>
                  </div>

                  <StatementLine
                    label="Estimated Gross Profit"
                    value={report.estimated_gross_profit}
                    explainer="Expected profit margin: (Revised Contract Value - Revised Budget Cost)."
                  />
                  <StatementLine
                    label="Gross Profit to Date"
                    value={report.gross_profit_to_date}
                    highlight
                    explainer="Realized gross profit recognized based on progress percentage."
                  />

                  <div className="mt-4">
                    <div className="d-flex justify-content-between mb-1">
                      <span className="text-secondary fs-7 fw-semibold">Cost Burn Rate</span>
                      <span className="fw-bold text-dark font-monospace fs-7">
                        {costBurnRate.toFixed(1)}%
                      </span>
                    </div>
                    <ProgressBar
                      now={costBurnRate}
                      variant={costBurnRate > 100 ? 'danger' : 'warning'}
                      style={{ height: 5 }}
                    />
                    <span
                      className="text-muted fs-8 d-block mt-1.5"
                      style={{ fontSize: '0.68rem', lineHeight: '1.2' }}
                    >
                      Actual Spent Costs vs Revised Estimate Budget. Over 100% indicates project
                      budget overrun.
                    </span>
                  </div>

                  <div className="mt-4">
                    <div className="d-flex justify-content-between mb-1">
                      <span className="text-secondary fs-7 fw-semibold">WIP Costs Relieved</span>
                      <span className="fw-bold text-dark font-monospace fs-7">
                        {reliefRate.toFixed(1)}%
                      </span>
                    </div>
                    <ProgressBar now={reliefRate} variant="success" style={{ height: 5 }} />
                    <span
                      className="text-muted fs-8 d-block mt-1.5"
                      style={{ fontSize: '0.68rem', lineHeight: '1.2' }}
                    >
                      Accumulated WIP asset costs relieved/transferred into cost-of-goods-sold
                      (COGS) expenses.
                    </span>
                  </div>
                </CardBody>
              </Card>
            </Col>
          </Row>
        </>
      )}
    </>
  );
};

export default ReportTab;
