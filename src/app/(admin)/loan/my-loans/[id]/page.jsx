'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Alert, Card, CardBody, Col, Row } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';

import {
  ActionConfirmModal,
  AppButton,
  CardTabs,
  DetailsGrid,
  DetailsHeader,
  IconifyIcon,
  KpiTile,
  PageTitle,
  applyServerErrors,
  formatCurrency,
  formatDate,
  guideAnchor,
  showToast,
  useActionConfirm,
  useFeaturePermissions,
  useModal,
  useTabState,
} from '@/core';
import DetailsStateGuard from '@/components/guards/DetailsStateGuard';
import DownloadApplicationButton from '@/components/application-templates/DownloadApplicationButton';
import useCurrentEmployee from '@/hooks/useCurrentEmployee';

// Module Config & API
import { MY_LOANS_CONFIG } from '../config/module.config';
import { myLoanApi } from '../utils/myLoanApi';
import { useMyLoanDetailsConfig } from '../hooks/useMyLoanDetailsConfig';

// Modals & Tab Components
import EditMyLoanModal from '../modals/EditMyLoanModal';
import RepaymentScheduleTab from '../../loan-management/components/RepaymentScheduleTab';
import AmortizationScheduleTab from '../../loan-management/components/AmortizationScheduleTab';
import LoanSettlementsCard from '../../loan-repayments/components/LoanSettlementsCard';
import SettleLoanButton from '../../loan-repayments/components/SettleLoanButton';
import { myLoanSettlementApi } from '../../loan-repayments/utils/loanRepaymentApi';

const SCHEDULE_TAB = {
  eventKey: 'schedule',
  label: 'Repayment Schedule',
  icon: 'solar:calendar-broken',
};

const AMORTIZATION_TAB = {
  eventKey: 'amortization',
  label: 'Interest Breakdown',
  icon: 'solar:chart-2-broken',
};

export default function MyLoanDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const loanId = params?.id;

  // 1. Authenticated Employee Profile & Company ID
  const { companyId } = useCurrentEmployee();

  // 2. Unified RBAC Permissions Store (Details scope)
  const { loading: permissionsLoading, can } = useFeaturePermissions(
    MY_LOANS_CONFIG,
    MY_LOANS_CONFIG.detailsPermissions
  );

  // 2. Query Loan Details
  const {
    data: details,
    isLoading: pageLoading,
    error: fetchError,
    refetch: loadDetails,
  } = useQuery({
    queryKey: [MY_LOANS_CONFIG.queryKey, 'details', loanId],
    queryFn: () => myLoanApi.getById(loanId),
    enabled: Boolean(loanId && can?.view),
  });

  // 3. Query Portfolio (for period breakdown)
  const {
    data: portfolio,
    isLoading: scheduleLoading,
    refetch: loadPortfolio,
  } = useQuery({
    queryKey: [MY_LOANS_CONFIG.queryKey, 'portfolio'],
    queryFn: () => myLoanApi.getPortfolio(),
    enabled: Boolean(can?.view),
  });

  // 4. Query Amortization Schedule
  const {
    data: amortization,
    isLoading: amortizationLoading,
    isError: amortizationIsError,
    error: amortizationError,
    refetch: loadAmortization,
  } = useQuery({
    queryKey: [MY_LOANS_CONFIG.queryKey, 'amortization', loanId],
    queryFn: () => myLoanApi.getInstallmentSchedule(loanId),
    enabled: Boolean(loanId && can?.view),
  });

  const [submitting, setSubmitting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const [activeTab, setActiveTab] = useTabState('tab', 'schedule');

  const editModal = useModal();
  const { triggerConfirm, confirmModalProps } = useActionConfirm();

  const handleUpdate = async (formData, modalForm) => {
    setSubmitting(true);
    setFormErrors({});
    try {
      await myLoanApi.update(loanId, formData);
      showToast('Loan request updated.', 'success');
      editModal.hide();
      await Promise.all([loadDetails(), loadPortfolio(), loadAmortization()]);
    } catch (err) {
      const mapped = modalForm?.setError
        ? applyServerErrors(err, modalForm.setError)
        : false;
      if (!mapped && err?.data && typeof err.data === 'object') {
        setFormErrors(err.data);
      }
      showToast(err?.message || 'Failed to update the loan request.', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = () => {
    triggerConfirm({
      actionName: 'Submit',
      variant: 'primary',
      message:
        'Submit this loan request to your approvers? ' +
        'Once submitted you can no longer edit or withdraw it yourself.',
      onConfirm: async () => {
        setBusy(true);
        try {
          await myLoanApi.submitApproval(loanId);
          showToast('Request submitted for approval.', 'success');
          await Promise.all([loadDetails(), loadPortfolio()]);
        } catch (err) {
          showToast(err.message || 'Failed to submit the request.', 'danger');
        } finally {
          setBusy(false);
        }
      },
    });
  };

  const handleDelete = () => {
    triggerConfirm({
      actionName: 'Delete',
      variant: 'danger',
      message: 'Delete this loan request? This cannot be undone.',
      onConfirm: async () => {
        setBusy(true);
        try {
          await myLoanApi.delete(loanId);
          showToast('Request deleted.', 'success');
          router.push(MY_LOANS_CONFIG.basePath);
        } catch (err) {
          showToast(err.message || 'Failed to delete the request.', 'danger');
        } finally {
          setBusy(false);
        }
      },
    });
  };

  // 5. Declarative Sections Hook
  const { sections } = useMyLoanDetailsConfig({ details });

  // Locate the period breakdown from portfolio
  const portfolioLoan = useMemo(() => {
    if (!portfolio || !loanId) return null;
    const match = (portfolio.active || [])
      .concat(portfolio.pending || [])
      .concat(portfolio.history || [])
      .find((l) => String(l.id) === String(loanId));
    return match || null;
  }, [portfolio, loanId]);

  const hasAmortization = (amortization?.schedule?.length || 0) > 0;
  const subTabs =
    hasAmortization || amortizationIsError
      ? [SCHEDULE_TAB, AMORTIZATION_TAB]
      : [SCHEDULE_TAB];
  const resolvedTab = subTabs.some((tab) => tab.eventKey === activeTab)
    ? activeTab
    : 'schedule';

  const progress = details
    ? ((parseFloat(details.total_paid) || 0) / (parseFloat(details.loan_amount) || 1)) * 100
    : 0;

  return (
    <DetailsStateGuard
      config={MY_LOANS_CONFIG}
      can={can}
      permissionsLoading={permissionsLoading}
      dataLoading={pageLoading}
      record={details}
      error={fetchError}
    >
      <PageTitle title="My Loan Details" guideKey="my-loans/detail" />

      {/* Universal Declarative Details Header with Signatory Strip */}
      <DetailsHeader
        title={details?.loan_type_name || details?.loan_type || 'Loan Application'}
        subtitle={
          details
            ? `Application #${details.id} | Amount: ${formatCurrency(details.loan_amount)}`
            : ''
        }
        status={details?.status}
        fallbackUrl={MY_LOANS_CONFIG.basePath}
        actions={MY_LOANS_CONFIG.detailsActions}
        record={details}
        can={can}
        handlers={{
          edit: editModal.show,
          submit: handleSubmit,
          delete: handleDelete,
        }}
        config={MY_LOANS_CONFIG}
        api={myLoanApi}
        isHrm={true}
        showSignatory={true}
        onSignatorySuccess={loadDetails}
        guideKey="my-loans/detail"
        guideId="my-loans/detail.header"
      >
        {can?.create && details && (
          <SettleLoanButton
            loan={{ ...details, label: details.loan_type_name || details.loan_type }}
            api={myLoanSettlementApi}
            companyId={details.company_id || companyId}
            guideId="my-loans/detail.settle"
          />
        )}
        <DownloadApplicationButton
          basePath={MY_LOANS_CONFIG.apiBasePath}
          recordId={details?.id}
        />
      </DetailsHeader>

      {/* KPI Overview Tiles */}
      <Row className="g-2 mb-3" {...guideAnchor('my-loans/detail.kpis')}>
        <Col xs={6} lg={3}>
          <KpiTile
            label="Loan Amount"
            value={formatCurrency(details?.loan_amount)}
            icon="solar:card-send-broken"
            variant="primary"
            sub={`${details?.total_installments || 0} installments`}
          />
        </Col>
        <Col xs={6} lg={3}>
          <KpiTile
            label="Total Repaid"
            value={formatCurrency(details?.total_paid)}
            icon="solar:card-recive-broken"
            variant="success"
            sub={`${progress.toFixed(1)}% repaid`}
          />
        </Col>
        <Col xs={6} lg={3}>
          <KpiTile
            label="Outstanding"
            value={formatCurrency(details?.remaining_balance)}
            icon="solar:wallet-money-broken"
            variant={parseFloat(details?.remaining_balance) > 0 ? 'danger' : 'success'}
            sub={parseFloat(details?.remaining_balance) > 0 ? 'still to recover' : 'fully repaid'}
          />
        </Col>
        <Col xs={6} lg={3}>
          <KpiTile
            label="Per Period"
            value={formatCurrency(details?.installment_amount)}
            icon="solar:calendar-mark-broken"
            variant="info"
            sub={
              details?.repayment_start_date
                ? `from ${formatDate(details.repayment_start_date, '—')}`
                : 'no start date set'
            }
          />
        </Col>
      </Row>

      {/* Declarative Details Sections Grid */}
      <div {...guideAnchor('my-loans/detail.sections')}>
        <DetailsGrid sections={sections} />
      </div>

      <div className="mt-3">
        <LoanSettlementsCard
          api={myLoanSettlementApi}
          loanId={loanId}
          companyId={details?.company_id || companyId}
          enabled={Boolean(loanId && can?.view)}
          hideWhenEmpty
          guideId="my-loans/detail.settlements"
        />
      </div>

      {/* Schedule & Amortization Sub-Tabs */}
      <div className="mt-3" {...guideAnchor('my-loans/detail.tabs')}>
        <Card className="border shadow-none" style={{ borderRadius: '8px' }}>
          <CardTabs tabs={subTabs} activeKey={resolvedTab} onSelect={setActiveTab} />
          <CardBody className="p-3">
            {resolvedTab === 'schedule' ? (
              <RepaymentScheduleTab
                loan={details}
                breakdown={portfolioLoan?.period_breakdown || []}
                loading={scheduleLoading}
              />
            ) : amortizationIsError && !amortizationLoading ? (
              <Alert
                variant="danger"
                className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-0"
              >
                <div className="d-flex align-items-center gap-2">
                  <IconifyIcon
                    icon="solar:danger-triangle-broken"
                    className="fs-18 flex-shrink-0"
                  />
                  <span>
                    {amortizationError?.message || 'Failed to load the amortization schedule.'}
                  </span>
                </div>
                <AppButton
                  variant="outline-danger"
                  size="sm"
                  icon="solar:restart-broken"
                  onClick={() => loadAmortization()}
                >
                  Retry
                </AppButton>
              </Alert>
            ) : (
              <AmortizationScheduleTab
                data={amortization}
                loading={amortizationLoading}
              />
            )}
          </CardBody>
        </Card>
      </div>

      {/* Editing Modal */}
      <EditMyLoanModal
        show={editModal.open}
        onHide={editModal.hide}
        onSubmit={handleUpdate}
        record={details}
        companyId={details?.company_id || companyId}
        submitting={submitting}
        formErrors={formErrors}
        guideId="my-loans/detail.edit"
      />

      <ActionConfirmModal {...confirmModalProps} />
    </DetailsStateGuard>
  );
}
