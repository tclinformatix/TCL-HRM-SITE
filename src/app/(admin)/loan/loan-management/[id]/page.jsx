'use client';

import { useCallback, useEffect, useState } from 'react';
import { Col, Row, ProgressBar } from 'react-bootstrap';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import PageTitle from '@/components/ui/PageTitle';
import LoadingComponent from '@/components/ui/LoadingComponent';
import useModulePermissions from '@/hooks/useModulePermissions';
import { loanApi } from '../utils/loanApi';
import { showToast } from '@/utils/toast';
import SignatoryCard from '@/components/signatory/SignatoryCard';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import { useModal } from '@/hooks/useModalView';
import { formatCurrency } from '@/utils/numberFormatter';
import formatDate from '@/utils/formatDate';
import StatusBadge from '@/components/ui/StatusBadge';

// Modals
import EditLoanModal from '../modals/EditLoanModal';

const LoanDetailsPage = () => {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestId = params?.id;

  // ── Permissions ───────────────────────────────────────────────────────────
  const { loading: permissionsLoading, can } = useModulePermissions('loan-management', [
    'view',
    'update',
    'delete',
    'audit-view',
  ]);

  const [details, setDetails] = useState(null);
  const [pageLoading, setPageLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [companies, setCompanies] = useState([]);
  const [formErrors, setFormErrors] = useState({});

  const editModal = useModal();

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

  const companyId = searchParams.get('company') || searchParams.get('company_id') || '';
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
            </DetailsCard>
          </Col>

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

        <div className="mt-4">
          <SignatoryCard
            signatory_details={details?.signatory_details?.data || {}}
            signatory_history={details?.signatory_history || {}}
            objectId={details?.id}
            taskId={details?.signatory_details?.task_content_type_id}
            modelName="loan"
            status={details?.status}
            onActionSuccess={loadRequest}
            isHrm={true}
          />
        </div>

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
