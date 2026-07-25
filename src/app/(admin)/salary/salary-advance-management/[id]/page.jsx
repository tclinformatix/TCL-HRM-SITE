'use client';

import { useCallback, useEffect, useState } from 'react';
import { Col, Row, ProgressBar } from 'react-bootstrap';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import PageTitle from '@/components/ui/PageTitle';
import LoadingComponent from '@/components/ui/LoadingComponent';
import useModulePermissions from '@/hooks/useModulePermissions';
import { salaryAdvanceApi } from '../utils/salaryAdvanceApi';
import { showToast } from '@/utils/toast';
import SignatoryCard from '@/components/signatory/SignatoryCard';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import AppButton from '@/components/ui/AppButton';
import { useModal } from '@/hooks/useModalView';
import { formatCurrency } from '@/utils/numberFormatter';
import formatDate from '@/utils/formatDate';

// Modals
import EditSalaryAdvanceModal from '../modals/EditSalaryAdvanceModal';
import MarkAsPaidModal from '../modals/MarkAsPaidModal';
import StatusBadge from '@/components/ui/StatusBadge';
import AdvanceDeductionBreakdown from '@/app/(admin)/employees/employee-salary-advance-request/components/AdvanceDeductionBreakdown';
import EmployeeAdvanceStats from '../components/EmployeeAdvanceStats';



const SalaryAdvanceDetailsPage = () => {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestId = params?.id;

  // ── Permissions ───────────────────────────────────────────────────────────
  const { loading: permissionsLoading, can } = useModulePermissions('salary-advance-management', [
    'view',
    'update',
    'delete',
    'audit-view',
  ]);

  const [details, setDetails] = useState(null);
  const [pageLoading, setPageLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [markPaidLoading, setMarkPaidLoading] = useState(false);
  const [companies, setCompanies] = useState([]);
  const [formErrors, setFormErrors] = useState({});

  const [allStats, setAllStats] = useState(null);
  const [currentStats, setCurrentStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(false);

  const editModal = useModal();
  const markAsPaidModal = useModal();

  const loadStats = useCallback(async (employeeId, advanceId) => {
    if (!employeeId) return;
    setStatsLoading(true);
    try {
      const [allData, currentData] = await Promise.all([
        salaryAdvanceApi.getEmployeeStatistics(employeeId),
        salaryAdvanceApi.getEmployeeStatistics(employeeId, advanceId)
      ]);
      setAllStats(allData);
      setCurrentStats(currentData);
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
        loadStats(empId, details.id);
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

  const companyId = searchParams.get('company') || searchParams.get('company_id') || '';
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

  const getDeductionBreakdown = () => {
    const currentBreakdown = currentStats?.current_advance?.breakdown;
    if (currentBreakdown?.remaining_in_future_periods?.periods?.length > 0) {
      return currentBreakdown;
    }
    const allBreakdown = allStats?.current_advance?.breakdown;
    if (allBreakdown?.remaining_in_future_periods?.periods?.length > 0) {
      return allBreakdown;
    }
    const detailsBreakdown = details?.advance_breakdown;
    if (detailsBreakdown?.remaining_in_future_periods?.periods?.length > 0) {
      return detailsBreakdown;
    }
    return currentBreakdown || allBreakdown || detailsBreakdown;
  };

  const deductionBreakdown = getDeductionBreakdown();

  const extraActions = (
    <>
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
            </DetailsCard>
          </Col>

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

          {/* Employee Advance Statistics */}
          <Col md={12} className="mt-3">
            <EmployeeAdvanceStats
              allStats={allStats}
              currentStats={currentStats}
              loading={statsLoading}
            />
          </Col>

          {/* Advance Deduction Breakdown */}
          {deductionBreakdown && (
            <Col md={12} className="mt-3">
              <AdvanceDeductionBreakdown breakdown={deductionBreakdown} />
            </Col>
          )}
        </Row>

        <div className="mt-4">
          <SignatoryCard
            signatory_details={details?.signatory_details?.data || {}}
            signatory_history={details?.signatory_history || {}}
            objectId={details?.id}
            taskId={details?.signatory_details?.task_content_type_id}
            modelName="salaryadvance"
            status={details?.status}
            onActionSuccess={loadRequest}
            isHrm={true}
          />
        </div>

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
