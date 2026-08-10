'use client';

import { useCallback, useEffect, useState } from 'react';
import { Col, Row, ProgressBar, Card, CardBody } from 'react-bootstrap';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import PageTitle from '@/components/ui/PageTitle';
import LoadingComponent from '@/components/ui/LoadingComponent';
import useModulePermissions from '@/hooks/useModulePermissions';
import useTabState from '@/hooks/useTabState';
import CardTabs from '@/components/ui/CardTabs';
import TableView from '@/components/table/TableView';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { loanApi } from '../utils/loanApi';
import { showToast } from '@/utils/toast';
import SignatoryApprovalButton from '@/components/signatory/SignatoryApprovalButton';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import { useModal } from '@/hooks/useModalView';
import { formatCurrency } from '@/utils/numberFormatter';
import formatDate from '@/utils/formatDate';
import StatusBadge from '@/components/ui/StatusBadge';

// Modals
import EditLoanModal from '../modals/EditLoanModal';
import { useLoanRepaymentBreakdownTableConfig } from '../hooks/useLoanRepaymentBreakdownTableConfig';
import { useLoanPastLoansTableConfig } from '../hooks/useLoanPastLoansTableConfig';

const ReactApexChart = dynamic(() => import('react-apexcharts'), { ssr: false });

const SUB_TABS = [
  {
    eventKey: 'current',
    label: 'Repayment Breakdown',
    icon: 'solar:widget-broken'
  },
  {
    eventKey: 'past',
    label: 'Past Loans',
    icon: 'solar:history-broken'
  }
];

const getRepaymentBreakdown = (breakdown) => {
  if (!breakdown) return [];
  const list = [];

  // 1. Past periods
  if (Array.isArray(breakdown.past_periods_breakdown)) {
    breakdown.past_periods_breakdown.forEach(p => {
      if (p.name || p.pay_period_name) {
        list.push({
          pay_period_name: p.name || p.pay_period_name,
          due: p.due_amount !== undefined ? p.due_amount : p.due,
          collected: p.already_paid !== undefined ? p.already_paid : p.collected,
          status: 'past',
          is_estimated: p.is_estimated || false
        });
      }
    });
  }

  // 2. Current period
  const cp = breakdown.current_period;
  if (cp && (cp.name || cp.pay_period_name)) {
    list.push({
      pay_period_name: cp.name || cp.pay_period_name,
      due: cp.due_amount !== undefined ? cp.due_amount : cp.due,
      collected: cp.already_paid !== undefined ? cp.already_paid : cp.collected,
      status: 'current',
      is_estimated: cp.is_estimated || false
    });
  }

  // 3. Future periods
  const future = breakdown.remaining_in_future_periods;
  if (future && Array.isArray(future.periods)) {
    future.periods.forEach(p => {
      if (p.name || p.pay_period_name) {
        list.push({
          pay_period_name: p.name || p.pay_period_name,
          due: p.due_amount !== undefined ? p.due_amount : p.due,
          collected: p.already_paid !== undefined ? p.already_paid : p.collected,
          status: 'future',
          is_estimated: p.is_estimated || false
        });
      }
    });
  }

  // 4. Unscheduled amount
  if (future && parseFloat(future.unscheduled) > 0) {
    list.push({
      pay_period_name: 'Unscheduled Future Periods',
      due: parseFloat(future.unscheduled),
      collected: 0,
      status: 'future',
      is_estimated: true
    });
  }

  return list;
};

const LoanDetailsPage = () => {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestId = params?.id;
  const companyId = searchParams.get('company') || searchParams.get('company_id') || '';

  // ── Permissions ───────────────────────────────────────────────────────────
  const { loading: permissionsLoading, can } = useModulePermissions('loan-management', [
    'view',
    'update',
    'delete',
    'audit-view',
    'submit',
    'export',
    'excel_export',
  ]);

  const [details, setDetails] = useState(null);
  const [pageLoading, setPageLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [companies, setCompanies] = useState([]);
  const [formErrors, setFormErrors] = useState({});

  const [employeeStats, setEmployeeStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(false);
  const [activeTab, setActiveTab] = useTabState('tab', 'current');

  const editModal = useModal();



  const handleViewLoan = useCallback((loan) => {
    const targetId = loan?.loan_id || loan?.id;
    if (targetId) {
      router.push(`/loan/loan-management/${targetId}?company_id=${companyId}`);
    }
  }, [router, companyId]);

  const { columns: pastLoansColumns, actions: pastLoansActions } = useLoanPastLoansTableConfig({ onView: handleViewLoan });
  const { columns: breakdownColumns } = useLoanRepaymentBreakdownTableConfig();

  const loadStats = useCallback(async (employeeId) => {
    if (!employeeId) return;
    setStatsLoading(true);
    try {
      const data = await loanApi.getEmployeeStatistics(employeeId, requestId);
      setEmployeeStats(data);
    } catch (err) {
      console.error('Failed to load employee statistics:', err);
    } finally {
      setStatsLoading(false);
    }
  }, [requestId]);

  useEffect(() => {
    if (details) {
      const empId = details.employee_details?.employee_id || details?.employee;
      if (empId) {
        loadStats(empId);
      }
    }
  }, [details, loadStats]);

  const loadRequest = useCallback(async () => {
    if (!requestId) return;

    setPageLoading(true);
    try {
      const data = await loanApi.getById(requestId);
      setDetails(data);
    } catch (err) {
      showToast(err.message || 'Failed to load loan details.', 'danger');
    } finally {
      setPageLoading(false);
    }
  }, [requestId]);

  const loadCompanies = useCallback(async () => {
    try {
      const res = await loanApi.getUtils({ static: 'true' });
      setCompanies(res.companies || []);
    } catch (e) {
      console.error('Failed to load companies in details page:', e);
    }
  }, []);

  useEffect(() => {
    loadRequest();
    loadCompanies();
  }, [loadRequest, loadCompanies]);

  const handleUpdate = async (formData) => {
    setUpdating(true);
    setFormErrors({});
    try {
      await loanApi.update(requestId, formData);
      showToast('Loan updated successfully.', 'success');
      editModal.hide();
      await loadRequest();
    } catch (err) {
      showToast(err.message || 'Failed to update loan.', 'danger');
      try {
        const parsed = JSON.parse(err.message);
        if (parsed && typeof parsed === 'object') {
          setFormErrors(parsed);
        }
      } catch (e) { }
    } finally {
      setUpdating(false);
    }
  };

  const urlParams = new URLSearchParams();
  if (companyId) urlParams.set('company_id', String(companyId));
  const fallbackUrl = `/loan/loan-management${urlParams.toString() ? '?' + urlParams.toString() : ''}`;

  const handleDeleteSuccess = useCallback(() => {
    router.push(fallbackUrl);
  }, [fallbackUrl, router]);

  if (permissionsLoading || pageLoading) {
    return (
      <LoadingComponent
        subName="Payroll Services"
        title="Loan Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      />
    );
  }

  const progress = details ? (((parseFloat(details.total_paid) || 0) / (parseFloat(details.loan_amount) || 1)) * 100) : 0;

  const currentLoan = employeeStats?.current_loan || details;
  const taken = parseFloat(currentLoan?.loan_amount) || 0;
  const paid = parseFloat(currentLoan?.total_paid) || 0;
  const remaining = parseFloat(currentLoan?.remaining_balance) || 0;

  const chartSeries = [paid, remaining];
  const chartOptions = {
    chart: {
      type: 'donut',
      fontFamily: 'Outfit, Inter, sans-serif',
    },
    labels: ['Recovered', 'Remaining'],
    colors: ['#10b981', '#f59e0b'],
    legend: {
      position: 'bottom',
    },
    dataLabels: {
      enabled: false,
    },
    tooltip: {
      y: {
        formatter: (val) => formatCurrency(val),
      },
    },
    plotOptions: {
      pie: {
        donut: {
          labels: {
            show: true,
            total: {
              show: true,
              label: 'Total',
              formatter: () => formatCurrency(taken),
            },
          },
        },
      },
    },
  };

  const periodBreakdown = currentLoan?.period_breakdown || getRepaymentBreakdown(currentLoan?.breakdown);
  const otherLoans = employeeStats?.history || employeeStats?.other_loans || [];

  const lifetimeTaken = parseFloat(employeeStats?.summary?.total_taken) || 0;
  const lifetimeRecovered = parseFloat(employeeStats?.summary?.total_recovered) || 0;
  const lifetimeOutstanding = parseFloat(employeeStats?.summary?.total_outstanding) || 0;

  const pastChartSeries = [lifetimeRecovered, lifetimeOutstanding];
  const pastChartOptions = {
    ...chartOptions,
    labels: ['Total Recovered', 'Total Outstanding'],
    plotOptions: {
      pie: {
        donut: {
          labels: {
            show: true,
            total: {
              show: true,
              label: 'Total Taken',
              formatter: () => formatCurrency(lifetimeTaken),
            },
          },
        },
      },
    },
  };


  return (
    <PageAccessGuard featureName="loan-management" requiredAction="view">
      <>
        <PageTitle title="Loan Details" />

        <DetailsPageHeader
          record={{
            ...details,
            id: details?.id,
          }}
          title={details?.employee_details?.employee_full_name || details?.employee_name || 'Loan Request'}
          can={can}
          api={loanApi}
          modelName="Loan"
          setIsEditing={editModal.show}
          fallbackUrl={fallbackUrl}
          onDeleteSuccess={handleDeleteSuccess}
          onWorkflowSuccess={loadRequest}
          historyFetchData={() => loanApi.getHistory(requestId)}
          historyModelName={`Loan #${details?.id}`}
          canUpdate={can.update && details?.can_edit}
          canDelete={can.delete && details?.can_delete}
          subTitle={details ? `Employee ID: ${details.employee_details?.employee_id || details?.employee} | Loan Amount: ${formatCurrency(details.loan_amount)}` : ''}
        />

        <Row className="g-3">
          {/* Employee Information */}
          <Col md={6}>
            <DetailsCard title="Employee Information">
              <DetailsField
                label="Employee Name"
                value={details?.employee_details?.employee_full_name || details?.employee_name}
                xl={6} lg={6} md={12} sm={12}
              />
              <DetailsField
                label="Employee ID"
                value={details?.employee_details?.employee_id || details?.employee}
                fontMonospace
                xl={6} lg={6} md={12} sm={12}
              />
              <DetailsField
                label="Designation"
                value={details?.employee_details?.designation}
                xl={6} lg={6} md={12} sm={12}
              />
              <DetailsField
                label="Department"
                value={details?.employee_details?.department}
                xl={6} lg={6} md={12} sm={12}
              />
              <DetailsField
                label="Company"
                value={details?.employee_details?.company_name}
                xl={12} lg={12} md={12} sm={12}
              />
            </DetailsCard>
          </Col>

          {/* Loan Details */}
          <Col md={6}>
            <DetailsCard title="Loan Details">
              <DetailsField
                label="Loan Type"
                value={details?.loan_type_name}
                xl={6} lg={6} md={12} sm={12}
              />
              <DetailsField
                label="Loan Date"
                value={formatDate(details?.loan_date, '—')}
                xl={6} lg={6} md={12} sm={12}
              />
              <DetailsField
                label="Loan Amount"
                value={formatCurrency(details?.loan_amount)}
                xl={6} lg={6} md={12} sm={12}
              />
              <DetailsField
                label="Interest Rate"
                value={details?.interest_rate !== undefined ? `${details.interest_rate}%` : '0%'}
                xl={6} lg={6} md={12} sm={12}
              />
              <DetailsField
                label="Status"
                xl={12} lg={12} md={12} sm={12}
              >
                <StatusBadge value={details?.status} />
              </DetailsField>

              <Col xs={12}>
                <hr className="my-2" />
                <div className="d-flex justify-content-end">
                  <SignatoryApprovalButton
                    signatory_details={details?.signatory_details || {}}
                    signatory_history={details?.signatory_history || {}}
                    objectId={details?.id}
                    modelName="loan"
                    status={details?.status}
                    onActionSuccess={loadRequest}
                    isHrm={true}
                  />
                </div>
              </Col>
            </DetailsCard>
          </Col>
        </Row>

        {/* Creator Information */}
        {details?.created_by_info && Object.keys(details.created_by_info).length > 0 && (
          <Row className="g-3 mt-1">
            <Col md={12}>
              <DetailsCard title="Creator Information">
                <DetailsField
                  label="Name"
                  value={details.created_by_info.employee_full_name}
                  xl={3} lg={3} md={6} sm={12}
                />
                <DetailsField
                  label="Employee ID"
                  value={details.created_by_info.employee_id}
                  fontMonospace
                  xl={3} lg={3} md={6} sm={12}
                />
                <DetailsField
                  label="Designation"
                  value={details.created_by_info.employee_designation}
                  xl={3} lg={3} md={6} sm={12}
                />
                <DetailsField
                  label="Department"
                  value={details.created_by_info.employee_department}
                  xl={3} lg={3} md={6} sm={12}
                />
              </DetailsCard>
            </Col>
          </Row>
        )}

        <Row className="g-3 mt-1">
          {/* Repayment Breakdown */}
          <Col md={12}>
            <DetailsCard title="Repayment & Progress Information">
              <DetailsField
                label="Repayment Start Date"
                value={formatDate(details?.repayment_start_date, '—')}
                xl={3} lg={3} md={6} sm={12}
              />
              <DetailsField
                label="Total Installments"
                value={details?.total_installments}
                xl={3} lg={3} md={6} sm={12}
              />
              <DetailsField
                label="Installment Amount"
                value={formatCurrency(details?.installment_amount)}
                xl={3} lg={3} md={6} sm={12}
              />
              <DetailsField
                label="Total Paid Amount"
                value={formatCurrency(details?.total_paid)}
                xl={3} lg={3} md={6} sm={12}
              />
              <DetailsField
                label="Remaining Balance"
                value={formatCurrency(details?.remaining_balance)}
                xl={3} lg={3} md={6} sm={12}
              />
              <DetailsField
                label="Repayment Progress"
                xl={12} lg={12} md={12} sm={12}
              >
                <div className="d-flex justify-content-between mb-2 fs-13">
                  <span>Repaid Percentage</span>
                  <span className="fw-bold">{progress.toFixed(1)}%</span>
                </div>
                <ProgressBar
                  now={progress}
                  style={{ height: '8px' }}
                  variant={details?.remaining_balance === '0.00' || details?.status === 'COMPLETED' ? 'success' : 'info'}
                />
              </DetailsField>
            </DetailsCard>
          </Col>

          {/* Reason and Remarks */}
          {details?.remarks && (
            <Col md={12}>
              <DetailsCard title="Additional Remarks">
                <DetailsField
                  label="Remarks"
                  xl={12} lg={12} md={12} sm={12}
                >
                  <p className="fw-semibold mb-0 bg-light p-2 rounded text-dark fs-13" style={{ whiteSpace: 'pre-wrap' }}>
                    {details.remarks || '—'}
                  </p>
                </DetailsField>
              </DetailsCard>
            </Col>
          )}

        </Row>

        {/* Employee Loan Statistics Tabs */}
        <Col md={12} className="mt-3">
          <Card className="border shadow-none" style={{ borderRadius: '8px' }}>
            <CardTabs tabs={SUB_TABS} activeKey={activeTab} onSelect={setActiveTab} />
            <CardBody className="p-3">
              {activeTab === 'current' ? (
                <div>
                  {/* KPI Summary Cards */}
                  <Row className="g-3 mb-4">
                    <Col md={4}>
                      <div className="bg-light bg-opacity-45 rounded-3 p-3 border border-light-subtle shadow-sm">
                        <span className="text-muted mb-1 fs-11 fw-semibold text-uppercase tracking-wider d-block">Loan Amount</span>
                        <h4 className="mb-0 fw-bold font-monospace fs-18">{formatCurrency(taken)}</h4>
                      </div>
                    </Col>
                    <Col md={4}>
                      <div className="bg-light bg-opacity-45 rounded-3 p-3 border border-light-subtle shadow-sm">
                        <span className="text-muted mb-1 fs-11 fw-semibold text-uppercase tracking-wider d-block">Total Recovered</span>
                        <h4 className="mb-0 text-success fw-bold font-monospace fs-18">{formatCurrency(paid)}</h4>
                      </div>
                    </Col>
                    <Col md={4}>
                      <div className="bg-light bg-opacity-45 rounded-3 p-3 border border-light-subtle shadow-sm">
                        <span className="text-muted mb-1 fs-11 fw-semibold text-uppercase tracking-wider d-block">Remaining Balance</span>
                        <h4 className="mb-0 text-danger fw-bold font-monospace fs-18">{formatCurrency(remaining)}</h4>
                      </div>
                    </Col>
                  </Row>
                  
                  {/* Repayment breakdown table */}
                  <div className="border rounded overflow-hidden p-3 mt-3">
                    <div className="d-flex align-items-center gap-2 mb-3 border-bottom pb-2">
                      <IconifyIcon icon="solar:bill-list-broken" className="fs-18 text-primary" />
                      <h5 className="mb-0 fw-bold fs-14">Repayment Breakdown</h5>
                    </div>
                    <TableView
                      data={periodBreakdown}
                      columns={breakdownColumns}
                      can={can}
                      loading={statsLoading}
                      emptyText="No repayment breakdown found for this loan."
                      showSerial={true}
                      striped={false}
                      bordered={true}
                    />
                  </div>
                </div>
              ) : (
                <div className="border rounded overflow-hidden p-3 mt-3">
                  <div className="d-flex align-items-center gap-2 mb-3 border-bottom pb-2">
                    <IconifyIcon icon="solar:history-broken" className="fs-18 text-primary" />
                    <h5 className="mb-0 fw-bold fs-14">Past Loans</h5>
                  </div>
                  <TableView
                    data={otherLoans}
                    columns={pastLoansColumns}
                    actions={pastLoansActions}
                    can={can}
                    onRowClick={handleViewLoan}
                    loading={statsLoading}
                    emptyText="No historical loans found."
                    showSerial={true}
                    striped={false}
                    bordered={true}
                  />
                </div>
              )}
            </CardBody>
          </Card>
        </Col>

        {/* Modal wrappers */}
        <EditLoanModal
          show={editModal.open}
          onHide={editModal.hide}
          onSubmit={handleUpdate}
          companies={companies}
          preselectedCompany={details?.company_id}
          submitting={updating}
          formErrors={formErrors}
          record={details}
        />
      </>
    </PageAccessGuard>
  );
};

export default LoanDetailsPage;
