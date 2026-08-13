'use client';

import { useCallback, useEffect, useState, useMemo } from 'react';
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
import { salaryAdvanceApi } from '../utils/salaryAdvanceApi';
import { showToast } from '@/utils/toast';
import SignatoryApprovalButton from '@/components/signatory/SignatoryApprovalButton';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import AppButton from '@/components/ui/AppButton';
import DownloadApplicationButton from '@/components/application-templates/DownloadApplicationButton';
import { useModal } from '@/hooks/useModalView';
import { formatCurrency } from '@/utils/numberFormatter';
import formatDate from '@/utils/formatDate';

// Modals
import EditSalaryAdvanceModal from '../modals/EditSalaryAdvanceModal';
import MarkAsPaidModal from '../modals/MarkAsPaidModal';
import StatusBadge from '@/components/ui/StatusBadge';
import { useRecoveriesTableConfig } from '../hooks/useRecoveriesTableConfig';

const ReactApexChart = dynamic(() => import('react-apexcharts'), { ssr: false });

const SUB_TABS = [
  {
    eventKey: 'current',
    label: 'Current Breakdown',
    icon: 'solar:widget-broken'
  },
  {
    eventKey: 'past',
    label: 'Past Breakdown',
    icon: 'solar:history-broken'
  }
];



const SalaryAdvanceDetailsPage = () => {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestId = params?.id;
  const companyId = searchParams.get('company') || searchParams.get('company_id') || '';

  // ── Permissions ───────────────────────────────────────────────────────────
  const { loading: permissionsLoading, can } = useModulePermissions('salary-advance-management', [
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
  const [markPaidLoading, setMarkPaidLoading] = useState(false);
  const [companies, setCompanies] = useState([]);
  const [formErrors, setFormErrors] = useState({});

  const [employeeStats, setEmployeeStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(false);
  const [activeTab, setActiveTab] = useTabState('tab', 'current');

  const editModal = useModal();
  const markAsPaidModal = useModal();



  const handleViewAdvance = useCallback((recovery) => {
    if (recovery && recovery.advance_id) {
      router.push(`/salary/salary-advance-management/${recovery.advance_id}?company_id=${companyId}`);
    }
  }, [router, companyId]);

  const { columns, actions } = useRecoveriesTableConfig({ onView: handleViewAdvance });

  const loadStats = useCallback(async (employeeId) => {
    if (!employeeId) return;
    setStatsLoading(true);
    try {
      const data = await salaryAdvanceApi.getEmployeeStatistics(employeeId);
      setEmployeeStats(data);
    } catch (err) {
      console.error('Failed to load employee statistics:', err);
    } finally {
      setStatsLoading(false);
    }
  }, []);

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
      const data = await salaryAdvanceApi.getById(requestId);
      setDetails(data);
    } catch (err) {
      showToast(err.message || 'Failed to load salary advance details.', 'danger');
    } finally {
      setPageLoading(false);
    }
  }, [requestId]);

  const loadCompanies = useCallback(async () => {
    try {
      const res = await salaryAdvanceApi.getUtils({ static: 'true' });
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
      await salaryAdvanceApi.update(requestId, formData);
      showToast('Salary advance updated successfully.', 'success');
      editModal.hide();
      await loadRequest();
    } catch (err) {
      showToast(err.message || 'Failed to update salary advance.', 'danger');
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

  const handleConfirmMarkAsPaid = async (id) => {
    setMarkPaidLoading(true);
    try {
      await salaryAdvanceApi.markPaid(id);
      showToast('Salary advance marked as paid successfully.', 'success');
      markAsPaidModal.hide();
      await loadRequest();
    } catch (err) {
      showToast(err.message || 'Failed to mark advance as paid.', 'danger');
    } finally {
      setMarkPaidLoading(false);
    }
  };

  // companyId is defined at the top
  const urlParams = new URLSearchParams();
  if (companyId) urlParams.set('company_id', String(companyId));
  const fallbackUrl = `/salary/salary-advance-management${urlParams.toString() ? '?' + urlParams.toString() : ''}`;

  const handleDeleteSuccess = useCallback(() => {
    router.push(fallbackUrl);
  }, [fallbackUrl, router]);

  if (permissionsLoading || pageLoading) {
    return (
      <LoadingComponent
        subName="Payroll Services"
        title="Salary Advance Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      />
    );
  }

  const progress = details ? (((parseFloat(details.total_recovered) || 0) / (parseFloat(details.advance_amount) || 1)) * 100) : 0;

  const currentAdvance = employeeStats?.current_advance || details;
  const taken = parseFloat(currentAdvance?.advance_amount) || 0;
  const paid = parseFloat(currentAdvance?.total_recovered) || 0;
  const remaining = parseFloat(currentAdvance?.remaining_balance) || 0;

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

  const pastRecoveries = (employeeStats?.history || [])
    .flatMap((adv) => (adv.recoveries || []).map((rec) => ({
      ...rec,
      advance_id: adv.id,
    })))
    .sort((a, b) => new Date(b.recovery_date) - new Date(a.recovery_date));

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

  const extraActions = (
    <>
      <DownloadApplicationButton
        basePath="/api/service_payroll/salary-advances"
        recordId={details?.id}
      />
      {details?.can_mark_as_paid && can.update && (
        <AppButton
          variant="soft-primary"
          size="sm"
          onClick={markAsPaidModal.show}
          icon="solar:card-broken"
        >
          Mark as Paid
        </AppButton>
      )}
    </>
  );


  return (
    <PageAccessGuard featureName="salary-advance-management" requiredAction="view">
      <>
        <PageTitle title="Salary Advance Details" />

        <DetailsPageHeader
          record={{
            ...details,
            id: details?.id,
          }}
          title={details?.employee_details?.employee_full_name || details?.employee_name || 'Salary Advance'}
          can={can}
          api={salaryAdvanceApi}
          modelName="Salary Advance"
          setIsEditing={editModal.show}
          fallbackUrl={fallbackUrl}
          onDeleteSuccess={handleDeleteSuccess}
          onWorkflowSuccess={loadRequest}
          historyFetchData={() => salaryAdvanceApi.getHistory(requestId)}
          historyModelName={`Salary Advance #${details?.id}`}
          canUpdate={can.update && details?.can_edit}
          canDelete={can.delete && details?.can_delete}
          extraActions={extraActions}
          subTitle={details ? `Employee ID: ${details.employee_details?.employee_id || details?.employee} | Advance Amount: ${formatCurrency(details.advance_amount)}` : ''}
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

          {/* Advance Details */}
          <Col md={6}>
            <DetailsCard title="Advance Details">
              <DetailsField
                label="Advance Amount"
                value={formatCurrency(details?.advance_amount)}
                xl={6} lg={6} md={12} sm={12}
              />
              <DetailsField
                label="Advance Date"
                value={formatDate(details?.advance_date, '—')}
                xl={6} lg={6} md={12} sm={12}
              />
              <DetailsField
                label="Total Recovered"
                value={formatCurrency(details?.total_recovered)}
                xl={6} lg={6} md={12} sm={12}
              />
              <DetailsField
                label="Remaining Balance"
                value={formatCurrency(details?.remaining_balance)}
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
                    modelName="salaryadvance"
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
          {/* Recovery Breakdown */}
          <Col md={12}>
            <DetailsCard title="Recovery Information">
              <DetailsField
                label="Recovery Start Period"
                value={details?.recovery_period_name}
                xl={3} lg={3} md={6} sm={12}
              />
              <DetailsField
                label="Total Installments"
                value={details?.recovery_installments}
                xl={3} lg={3} md={6} sm={12}
              />
              <DetailsField
                label="Installment Amount"
                value={formatCurrency(details?.installment_amount)}
                xl={3} lg={3} md={6} sm={12}
              />
              <DetailsField
                label="Recovered Installments"
                value={details ? `${Math.round((parseFloat(details.total_recovered) || 0) / (parseFloat(details.installment_amount) || 1))} / ${details.recovery_installments}` : '—'}
                xl={3} lg={3} md={6} sm={12}
              />
              <DetailsField
                label="Recovery Progress"
                xl={12} lg={12} md={12} sm={12}
              >
                <div className="d-flex justify-content-between mb-2 fs-13">
                  <span>Progress</span>
                  <span className="fw-bold">{progress.toFixed(1)}%</span>
                </div>
                <ProgressBar
                  now={progress}
                  style={{ height: '8px' }}
                  variant={details?.remaining_balance === '0.00' || details?.status === 'RECOVERED' ? 'success' : 'info'}
                />
              </DetailsField>
            </DetailsCard>
          </Col>

          {/* Reason and Remarks */}
          {(details?.reason || details?.remarks) && (
            <Col md={12}>
              <DetailsCard title="Additional Information">
                {details?.reason && (
                  <DetailsField
                    label="Reason for Advance"
                    xl={12} lg={12} md={12} sm={12}
                  >
                    <p className="fw-semibold mb-0 bg-light p-2 rounded text-dark fs-13" style={{ whiteSpace: 'pre-wrap' }}>
                      {details?.reason || '—'}
                    </p>
                  </DetailsField>
                )}
                {details?.remarks && (
                  <DetailsField
                    label="Remarks"
                    xl={12} lg={12} md={12} sm={12}
                  >
                    <p className="fw-semibold mb-0 bg-light p-2 rounded text-dark fs-13" style={{ whiteSpace: 'pre-wrap' }}>
                      {details?.remarks || '—'}
                    </p>
                  </DetailsField>
                )}
              </DetailsCard>
            </Col>
          )}



          {/* Employee Advance Statistics Tabs */}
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
                          <span className="text-muted mb-1 fs-11 fw-semibold text-uppercase tracking-wider d-block">Advance Amount</span>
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

                    {/* Chart and recoveries table */}
                    <Row className="g-3">
                      <Col lg={4} md={12}>
                        <div className="border rounded p-3 d-flex align-items-center justify-content-center h-100 min-h-250">
                          {taken > 0 ? (
                            <ReactApexChart
                              options={chartOptions}
                              series={chartSeries}
                              type="donut"
                              width="100%"
                              height={280}
                            />
                          ) : (
                            <div className="text-center py-4">
                              <span className="text-muted fs-13">No advance breakdown available</span>
                            </div>
                          )}
                        </div>
                      </Col>
                      <Col lg={8} md={12}>
                        <div className="border rounded overflow-hidden p-3 h-100">
                          <div className="d-flex align-items-center gap-2 mb-3 border-bottom pb-2">
                            <IconifyIcon icon="solar:bill-list-broken" className="fs-18 text-primary" />
                            <h5 className="mb-0 fw-bold fs-14">Current Advance Recoveries</h5>
                          </div>
                          <TableView
                            data={(currentAdvance?.recoveries || []).map((rec) => ({
                              ...rec,
                              advance_id: currentAdvance?.id,
                            }))}
                            columns={columns}
                            actions={actions}
                            can={can}
                            onRowClick={handleViewAdvance}
                            loading={statsLoading}
                            emptyText="No recovery records found for this advance."
                            showSerial={true}
                            striped={false}
                            bordered={true}
                          />
                        </div>
                      </Col>
                    </Row>
                  </div>
                ) : (
                  <div>
                    {/* KPI Summary Cards for Past Breakdown */}
                    <Row className="g-3 mb-4">
                      <Col md={4}>
                        <div className="bg-light bg-opacity-45 rounded-3 p-3 border border-light-subtle shadow-sm">
                          <span className="text-muted mb-1 fs-11 fw-semibold text-uppercase tracking-wider d-block">Lifetime Taken</span>
                          <h4 className="mb-0 fw-bold font-monospace fs-18">{formatCurrency(lifetimeTaken)}</h4>
                        </div>
                      </Col>
                      <Col md={4}>
                        <div className="bg-light bg-opacity-45 rounded-3 p-3 border border-light-subtle shadow-sm">
                          <span className="text-muted mb-1 fs-11 fw-semibold text-uppercase tracking-wider d-block">Lifetime Recovered</span>
                          <h4 className="mb-0 text-success fw-bold font-monospace fs-18">{formatCurrency(lifetimeRecovered)}</h4>
                        </div>
                      </Col>
                      <Col md={4}>
                        <div className="bg-light bg-opacity-45 rounded-3 p-3 border border-light-subtle shadow-sm">
                          <span className="text-muted mb-1 fs-11 fw-semibold text-uppercase tracking-wider d-block">Outstanding Balance</span>
                          <h4 className="mb-0 text-danger fw-bold font-monospace fs-18">{formatCurrency(lifetimeOutstanding)}</h4>
                        </div>
                      </Col>
                    </Row>

                    {/* Chart and recoveries table */}
                    <Row className="g-3">
                      <Col lg={4} md={12}>
                        <div className="border rounded p-3 d-flex align-items-center justify-content-center h-100 min-h-250">
                          {lifetimeTaken > 0 ? (
                            <ReactApexChart
                              options={pastChartOptions}
                              series={pastChartSeries}
                              type="donut"
                              width="100%"
                              height={280}
                            />
                          ) : (
                            <div className="text-center py-4">
                              <span className="text-muted fs-13">No lifetime advance data available</span>
                            </div>
                          )}
                        </div>
                      </Col>
                      <Col lg={8} md={12}>
                        <div className="border rounded overflow-hidden p-3 h-100">
                          <div className="d-flex align-items-center gap-2 mb-3 border-bottom pb-2">
                            <IconifyIcon icon="solar:history-broken" className="fs-18 text-primary" />
                            <h5 className="mb-0 fw-bold fs-14">All Past Recoveries</h5>
                          </div>
                          <TableView
                            data={pastRecoveries}
                            columns={columns}
                            actions={actions}
                            can={can}
                            onRowClick={handleViewAdvance}
                            loading={statsLoading}
                            emptyText="No historical recovery records found."
                            showSerial={true}
                            striped={false}
                            bordered={true}
                          />
                        </div>
                      </Col>
                    </Row>
                  </div>
                )}
              </CardBody>
            </Card>
          </Col>
        </Row>

        {/* Modal wrappers */}
        <EditSalaryAdvanceModal
          show={editModal.open}
          onHide={editModal.hide}
          onSubmit={handleUpdate}
          companies={companies}
          preselectedCompany={details?.company}
          submitting={updating}
          formErrors={formErrors}
          record={details}
        />

        <MarkAsPaidModal
          show={markAsPaidModal.open}
          onHide={markAsPaidModal.hide}
          selectedAdvance={details}
          onConfirm={handleConfirmMarkAsPaid}
          submitting={markPaidLoading}
        />
      </>
    </PageAccessGuard>
  );
};

export default SalaryAdvanceDetailsPage;
