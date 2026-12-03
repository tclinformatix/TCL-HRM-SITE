'use client';

import React, { useMemo, useState } from 'react';
import { Card, CardBody, Col, Row } from 'react-bootstrap';
import { useParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  AppButton,
  BackButton,
  IconifyIcon,
  ModuleGuard,
  PageTitle,
  StatusBadge,
  defineColumn,
  useFeaturePermissions,
} from '@/core';
import CardTabs from '@/components/ui/CardTabs';
import TableView from '@/components/table/TableView';
import StatTile from '@/components/dashboard/StatTile';
import StatusDonut from '@/components/dashboard/StatusDonut';
import RankedBarChart from '@/components/dashboard/RankedBarChart';
import AlertsPanel from '@/components/dashboard/AlertsPanel';
import { fmtAmount, fmtInt, fmtPercent } from '@/components/dashboard/dashboardHelpers';

import { PAY_PERIOD_CONFIG } from '../config/module.config';
import { payPeriodApi } from '../utils/payPeriodApi';

const VARIANT_COLORS = {
  primary: '#4f46e5',
  success: '#10b981',
  warning: '#f59e0b',
  danger: '#ef4444',
  info: '#0ea5e9',
  secondary: '#94a3b8',
};

/**
 * Pay Period Dashboard Detail Page (`/payroll/pay-period/[id]`).
 */
export default function PayPeriodDetailPage() {
  const params = useParams();
  const router = useRouter();
  const periodId = params?.id;

  const { loading: permissionsLoading, can } = useFeaturePermissions(PAY_PERIOD_CONFIG, [
    'view',
    'create',
    'update',
    'delete',
  ]);

  const [activeTab, setActiveTab] = useState('overview');

  const {
    data,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['pay-period-dashboard', periodId],
    queryFn: () => payPeriodApi.getDashboard(periodId),
    enabled: Boolean(periodId && can.view),
  });

  const period = data?.pay_period;
  const kpis = data?.kpis || {};

  const runStatusData = useMemo(() => {
    const buckets = new Map();
    (data?.runs || []).forEach((run) => {
      const current = buckets.get(run.status) || { value: 0, variant: run.status_variant };
      current.value += parseFloat(run.total_net_pay) || 0;
      buckets.set(run.status, current);
    });
    return Array.from(buckets.entries()).map(([status, bucket]) => ({
      label: status,
      value: bucket.value,
      color: VARIANT_COLORS[bucket.variant] || VARIANT_COLORS.secondary,
    }));
  }, [data]);

  const alertChips = useMemo(
    () => [
      {
        key: 'unpaid',
        icon: 'solar:card-recive-broken',
        label: 'Awaiting Disbursement',
        value: fmtInt(kpis.unpaid_count),
        variant: kpis.unpaid_count ? 'warning' : 'secondary',
      },
      {
        key: 'paid',
        icon: 'solar:check-circle-broken',
        label: 'Disbursed',
        value: fmtInt(kpis.paid_count),
        variant: 'success',
      },
      {
        key: 'runs',
        icon: 'solar:document-text-broken',
        label: 'Payroll Runs',
        value: fmtInt(kpis.run_count),
        variant: 'primary',
      },
    ],
    [kpis]
  );

  const alertRows = useMemo(
    () =>
      (data?.alerts || []).map((alert, index) => ({
        key: `${alert.action}-${index}`,
        title: alert.message,
        badge: alert.level === 'danger' ? 'Action needed' : 'Review',
        badgeVariant: alert.level === 'danger' ? 'danger' : alert.level,
        note: null,
      })),
    [data]
  );

  const runColumns = useMemo(
    () => [
      defineColumn({
        key: 'run_name',
        label: 'Run',
        render: (value) => <span className="fw-semibold">{value}</span>,
      }),
      defineColumn({
        key: 'status',
        label: 'Status',
        render: (value) => <StatusBadge value={value} />,
      }),
      defineColumn({
        key: 'locations',
        label: 'Locations',
        render: (value) =>
          value?.length ? value.map((l) => l.short_name || l.name).join(', ') : '—',
      }),
      defineColumn({
        key: 'total_employees',
        label: 'Employees',
        align: 'end',
      }),
      defineColumn({
        key: 'total_gross_pay',
        label: 'Gross',
        align: 'end',
        render: (value) => fmtAmount(value),
      }),
      defineColumn({
        key: 'total_deductions',
        label: 'Deductions',
        align: 'end',
        render: (value) => fmtAmount(value),
      }),
      defineColumn({
        key: 'total_net_pay',
        label: 'Net',
        align: 'end',
        render: (value) => <span className="fw-bold font-monospace">{fmtAmount(value)}</span>,
      }),
    ],
    []
  );

  const deductionColumns = useMemo(
    () => [
      defineColumn({ key: 'label', label: 'Deduction' }),
      defineColumn({
        key: 'total',
        label: 'Amount',
        align: 'end',
        render: (value) => <span className="fw-semibold font-monospace">{fmtAmount(value)}</span>,
      }),
    ],
    []
  );

  const earningColumns = useMemo(
    () => [
      defineColumn({ key: 'label', label: 'Component' }),
      defineColumn({
        key: 'value',
        label: 'Amount',
        align: 'end',
        render: (value) => <span className="fw-semibold font-monospace">{fmtAmount(value)}</span>,
      }),
    ],
    []
  );

  const disbursementColumns = useMemo(
    () => [
      defineColumn({ key: 'label', label: 'Location' }),
      defineColumn({ key: 'paid', label: 'Paid', align: 'end' }),
      defineColumn({
        key: 'paid_amount',
        label: 'Paid Amount',
        align: 'end',
        render: (value) => fmtAmount(value),
      }),
      defineColumn({ key: 'unpaid', label: 'Unpaid', align: 'end' }),
      defineColumn({
        key: 'unpaid_amount',
        label: 'Unpaid Amount',
        align: 'end',
        render: (value) => (
          <span className={parseFloat(value) > 0 ? 'text-warning fw-semibold' : ''}>
            {fmtAmount(value)}
          </span>
        ),
      }),
    ],
    []
  );

  const tabs = [
    { eventKey: 'overview', title: 'Overview', icon: 'solar:chart-square-broken' },
    { eventKey: 'runs', title: `Runs (${data?.runs?.length ?? 0})`, icon: 'solar:document-text-broken' },
    { eventKey: 'disbursement', title: 'Disbursement', icon: 'solar:dollar-minimalistic-broken' },
  ];

  return (
    <ModuleGuard
      config={PAY_PERIOD_CONFIG}
      can={can}
      loading={permissionsLoading || isLoading}
      apiError={error?.message || null}
    >
      {!period ? (
        <Card className="border shadow-sm">
          <CardBody className="text-center py-5">
            <IconifyIcon
              icon="solar:calendar-broken"
              width="40"
              height="40"
              className="text-muted mb-2"
            />
            <div className="fw-semibold mb-3">Pay period not found</div>
            <BackButton onClick={() => router.push('/payroll/pay-period')} />
          </CardBody>
        </Card>
      ) : (
        <>
          <PageTitle title={period.name} subName="Pay Period" />

          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
            <div className="d-flex align-items-center gap-3">
              <BackButton onClick={() => router.push('/payroll/pay-period')} />
              <div>
                <h4 className="mb-0 fw-bold d-flex align-items-center gap-2">
                  {period.name}
                  <StatusBadge value={period.status} />
                </h4>
                <small className="text-muted">
                  {period.start_date} → {period.end_date} · Payment {period.payment_date}
                </small>
              </div>
            </div>

            <div className="d-flex gap-2">
              <AppButton
                variant="outline-secondary"
                size="sm"
                icon="solar:refresh-broken"
                onClick={() => refetch()}
              >
                Refresh
              </AppButton>
              {can.create && (
                <AppButton
                  variant="primary"
                  size="sm"
                  icon="solar:add-circle-broken"
                  onClick={() =>
                    router.push(
                      `/payroll/payroll-run-management?pay_period=${period.id}&create=1`
                    )
                  }
                >
                  Create Payroll Run
                </AppButton>
              )}
            </div>
          </div>

          <Row className="g-2 mb-3">
            <Col xs={6} md={4} xl={2}>
              <StatTile
                label="Employees"
                value={fmtInt(kpis.employee_count)}
                icon="solar:users-group-rounded-broken"
                variant="primary"
              />
            </Col>
            <Col xs={6} md={4} xl={2}>
              <StatTile
                label="Gross Pay"
                value={fmtAmount(kpis.gross_pay)}
                icon="solar:wallet-broken"
                variant="info"
              />
            </Col>
            <Col xs={6} md={4} xl={2}>
              <StatTile
                label="Deductions"
                value={fmtAmount(kpis.total_deductions)}
                icon="solar:minus-square-broken"
                variant="danger"
              />
            </Col>
            <Col xs={6} md={4} xl={2}>
              <StatTile
                label="Net Pay"
                value={fmtAmount(kpis.net_pay)}
                icon="solar:dollar-minimalistic-broken"
                variant="success"
              />
            </Col>
            <Col xs={6} md={4} xl={2}>
              <StatTile
                label="Disbursed"
                value={fmtPercent(kpis.disbursement_rate)}
                sub={`${fmtInt(kpis.paid_count)} of ${fmtInt(kpis.employee_count)}`}
                icon="solar:check-circle-broken"
                variant="success"
              />
            </Col>
            <Col xs={6} md={4} xl={2}>
              <StatTile
                label="Arrears Raised"
                value={fmtAmount(kpis.outstanding_raised)}
                sub={`${fmtAmount(kpis.outstanding_recovered)} recovered`}
                icon="solar:clock-circle-broken"
                variant="warning"
              />
            </Col>
          </Row>

          <CardTabs tabs={tabs} activeKey={activeTab} onSelect={setActiveTab} />

          <Card className="border shadow-sm rounded-top-0">
            <CardBody className="p-3">
              {activeTab === 'overview' && (
                <Row className="g-3">
                  <Col lg={5}>
                    <StatusDonut
                      data={runStatusData}
                      title="Net Pay by Run Status"
                      totalLabel="Net Pay"
                      emptyText="No payroll runs in this period yet."
                    />
                  </Col>
                  <Col lg={7}>
                    <AlertsPanel
                      title="Needs Attention"
                      chips={alertChips}
                      rows={alertRows}
                      rowsLabel="Open Items"
                      emptyText="Nothing needs attention in this period."
                    />
                  </Col>

                  <Col lg={6}>
                    <RankedBarChart
                      title="Net Pay by Location"
                      icon="solar:map-point-broken"
                      data={data.by_location}
                      color="#4f46e5"
                      emptyText="No records to rank."
                    />
                  </Col>
                  <Col lg={6}>
                    <RankedBarChart
                      title="Net Pay by Department"
                      icon="solar:buildings-broken"
                      data={data.by_department}
                      color="#0ea5e9"
                      emptyText="No records to rank."
                    />
                  </Col>

                  <Col lg={6}>
                    <Card className="border shadow-none h-100">
                      <CardBody>
                        <h6 className="fw-bold mb-3 d-flex align-items-center gap-2">
                          <IconifyIcon icon="solar:wallet-money-broken" className="text-success" />
                          Earnings
                        </h6>
                        <TableView
                          data={data.earnings}
                          columns={earningColumns}
                          striped
                          bordered
                          emptyText="No earnings recorded."
                        />
                      </CardBody>
                    </Card>
                  </Col>
                  <Col lg={6}>
                    <Card className="border shadow-none h-100">
                      <CardBody>
                        <h6 className="fw-bold mb-3 d-flex align-items-center gap-2">
                          <IconifyIcon icon="solar:minus-square-broken" className="text-danger" />
                          Deductions
                          <small className="text-muted fw-normal fs-12">
                            in the order payroll applies them
                          </small>
                        </h6>
                        <TableView
                          data={data.deductions}
                          columns={deductionColumns}
                          striped
                          bordered
                          emptyText="No deductions recorded."
                        />
                      </CardBody>
                    </Card>
                  </Col>

                  <Col xs={12}>
                    <Row className="g-2">
                      <Col md={6}>
                        <StatTile
                          label="Loan Recovery Due This Period"
                          value={fmtAmount(data.recovery?.loan_due)}
                          sub={`${fmtInt(data.recovery?.loan_count)} loan(s)`}
                          icon="solar:hand-money-broken"
                          variant="warning"
                          href="/loan/loan-reports"
                        />
                      </Col>
                      <Col md={6}>
                        <StatTile
                          label="Advance Recovery Due This Period"
                          value={fmtAmount(data.recovery?.advance_due)}
                          sub={`${fmtInt(data.recovery?.advance_count)} advance(s)`}
                          icon="solar:wallet-money-broken"
                          variant="warning"
                          href="/salary/salary-advance-reports"
                        />
                      </Col>
                    </Row>
                  </Col>
                </Row>
              )}

              {activeTab === 'runs' && (
                <TableView
                  data={data.runs}
                  columns={runColumns}
                  showSerial
                  striped
                  bordered
                  onRowClick={(row) => router.push(`/payroll/payroll-run-management/${row.id}`)}
                  emptyText="No payroll run has been created for this pay period yet."
                />
              )}

              {activeTab === 'disbursement' && (
                <TableView
                  data={data.disbursement}
                  columns={disbursementColumns}
                  striped
                  bordered
                  emptyText="Nothing has been calculated for this period yet."
                />
              )}
            </CardBody>
          </Card>
        </>
      )}
    </ModuleGuard>
  );
}
