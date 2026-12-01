'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { Alert, Card, CardBody, Col, Row } from 'react-bootstrap';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';

import ModuleGuard from '@/components/guards/ModuleGuard';
import PageTitle from '@/components/ui/PageTitle';
import CardTabs from '@/components/ui/CardTabs';
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import ActionConfirmModal from '@/components/modals/ActionConfirmModal';
import KpiTile from '@/components/ui/KpiTile';

// Architecture Hooks
import { useFeaturePermissions } from '@/context/PermissionsStore';
import useActionConfirm from '@/hooks/useActionConfirm';
import useTabState from '@/hooks/useTabState';
import { useModal } from '@/hooks/useModalView';
import useCurrentEmployee from '@/hooks/useCurrentEmployee';
import { showToast } from '@/utils/toast';
import { formatCurrency } from '@/utils/numberFormatter';

// Module Config & API
import { MY_LOANS_CONFIG } from './config/module.config';
import { myLoanApi } from './utils/myLoanApi';

// Modals & Tab Components
import CreateMyLoanModal from './modals/CreateMyLoanModal';
import EditMyLoanModal from './modals/EditMyLoanModal';
import RepaymentScheduleTab from '../loan-management/components/RepaymentScheduleTab';
import EmployeeLoanHistoryTab from '../loan-management/components/EmployeeLoanHistoryTab';
import PendingRequestsTab from './components/PendingRequestsTab';
import ActiveLoanSelector from './components/ActiveLoanSelector';

export default function MyLoansPage() {
  const router = useRouter();

  // 1. Authenticated Employee Profile & Company ID
  const { companyId, profile } = useCurrentEmployee();

  // 2. Unified RBAC Permissions Store
  const { loading: permissionsLoading, can } = useFeaturePermissions(MY_LOANS_CONFIG);

  // 3. TanStack Query for Borrower Portfolio
  const {
    data: portfolio,
    isLoading: loading,
    isError: portfolioIsError,
    error: portfolioError,
    refetch: loadPortfolio,
  } = useQuery({
    queryKey: [MY_LOANS_CONFIG.queryKey, 'portfolio'],
    queryFn: () => myLoanApi.getPortfolio(),
    enabled: Boolean(can?.view),
  });

  const [submitting, setSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const [busyId, setBusyId] = useState(null);
  const [editRecord, setEditRecord] = useState(null);
  const [selectedLoanId, setSelectedLoanId] = useState(null);
  const [activeTab, setActiveTab] = useTabState('tab', 'active');

  const createModal = useModal();
  const editModal = useModal();
  const { triggerConfirm, confirmModalProps } = useActionConfirm();

  const openDetails = useCallback(
    (id) => router.push(`${MY_LOANS_CONFIG.basePath}/${id}`),
    [router]
  );

  const active = portfolio?.active || [];
  const pending = portfolio?.pending || [];
  const history = portfolio?.history || [];
  const summary = portfolio?.summary;
  const nextDeduction = portfolio?.next_deduction;

  const selectedLoan = useMemo(
    () => active.find((loan) => loan.id === selectedLoanId) || active[0] || null,
    [active, selectedLoanId]
  );

  const handleCreate = async (formData) => {
    setSubmitting(true);
    setFormErrors({});
    try {
      await myLoanApi.create(formData);
      showToast('Loan request created. Submit it when you are ready for approval.', 'success');
      createModal.hide();
      setActiveTab('pending');
      await loadPortfolio();
    } catch (err) {
      showToast(err.message || 'Failed to create the loan request.', 'danger');
      try {
        const parsed = JSON.parse(err.message);
        if (parsed && typeof parsed === 'object') setFormErrors(parsed);
      } catch (e) {}
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditOpen = async (row) => {
    setBusyId(row.id);
    try {
      const fullRecord = await myLoanApi.getById(row.id);
      setEditRecord(fullRecord);
      setFormErrors({});
      editModal.show();
    } catch (err) {
      showToast(err.message || 'Failed to open the request.', 'danger');
    } finally {
      setBusyId(null);
    }
  };

  const handleUpdate = async (formData) => {
    if (!editRecord?.id) return;
    setSubmitting(true);
    setFormErrors({});
    try {
      await myLoanApi.update(editRecord.id, formData);
      showToast('Loan request updated.', 'success');
      editModal.hide();
      setEditRecord(null);
      await loadPortfolio();
    } catch (err) {
      showToast(err.message || 'Failed to update the loan request.', 'danger');
      try {
        const parsed = JSON.parse(err.message);
        if (parsed && typeof parsed === 'object') setFormErrors(parsed);
      } catch (e) {}
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitForApproval = (row) => {
    triggerConfirm({
      actionName: 'Submit',
      variant: 'primary',
      message:
        `Send this ${formatCurrency(row.loan_amount)} loan request to your approvers? ` +
        'Once submitted you can no longer edit or withdraw it yourself.',
      onConfirm: async () => {
        setBusyId(row.id);
        try {
          await myLoanApi.submitApproval(row.id);
          showToast('Request submitted for approval.', 'success');
          await loadPortfolio();
        } catch (err) {
          showToast(err.message || 'Failed to submit the request.', 'danger');
        } finally {
          setBusyId(null);
        }
      },
    });
  };

  const handleDelete = (row) => {
    triggerConfirm({
      actionName: 'Delete',
      variant: 'danger',
      message: `Delete this ${formatCurrency(row.loan_amount)} loan request? This cannot be undone.`,
      onConfirm: async () => {
        setBusyId(row.id);
        try {
          await myLoanApi.delete(row.id);
          showToast('Request deleted.', 'success');
          await loadPortfolio();
        } catch (err) {
          showToast(err.message || 'Failed to delete the request.', 'danger');
        } finally {
          setBusyId(null);
        }
      },
    });
  };

  const TABS = [
    {
      eventKey: 'active',
      label: 'My Active Loans',
      icon: 'solar:wallet-money-broken',
      badge: active.length,
    },
    {
      eventKey: 'pending',
      label: 'Awaiting Approval',
      icon: 'solar:clock-circle-broken',
      badge: pending.length,
    },
    {
      eventKey: 'history',
      label: 'History',
      icon: 'solar:history-broken',
      badge: history.length,
    },
  ];

  return (
    <ModuleGuard
      config={MY_LOANS_CONFIG}
      can={can}
      loading={permissionsLoading}
    >
      <div className="page-title-box d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <div className="min-w-0">
          <h4 className="mb-0 fw-bold text-break">{MY_LOANS_CONFIG.title}</h4>
          <small className="text-muted d-block text-break">
            {portfolio?.employee?.employee_full_name
              ? `${portfolio.employee.employee_full_name} · ${portfolio.employee.employee_id}`
              : profile?.full_name
              ? `${profile.full_name} · ${profile.employee_id}`
              : 'Your loans, repayments and applications'}
          </small>
        </div>
        {can?.create && (
          <AppButton
            variant="primary"
            icon="solar:add-circle-broken"
            onClick={() => {
              setFormErrors({});
              createModal.show();
            }}
          >
            Apply for a Loan
          </AppButton>
        )}
      </div>

      {/* KPI Overview Tiles */}
      <Row className="g-2 mb-3">
        <Col xs={6} lg={3}>
          <KpiTile
            label="Total Outstanding"
            value={formatCurrency(summary?.total_outstanding)}
            icon="solar:wallet-money-broken"
            variant={parseFloat(summary?.total_outstanding) > 0 ? 'danger' : 'success'}
            sub={
              active.length
                ? `${active.length} open loan${active.length > 1 ? 's' : ''}`
                : 'nothing outstanding'
            }
          />
        </Col>
        <Col xs={6} lg={3}>
          <KpiTile
            label="Next Deduction"
            value={formatCurrency(nextDeduction?.total_due)}
            icon="solar:calendar-mark-broken"
            variant="info"
            sub={nextDeduction?.pay_period_name || 'no pay period scheduled'}
          />
        </Col>
        <Col xs={6} lg={3}>
          <KpiTile
            label="Total Borrowed"
            value={formatCurrency(summary?.total_taken)}
            icon="solar:card-send-broken"
            variant="primary"
            sub={`${summary?.loan_count ?? 0} loan${(summary?.loan_count ?? 0) === 1 ? '' : 's'} to date`}
          />
        </Col>
        <Col xs={6} lg={3}>
          <KpiTile
            label="Total Repaid"
            value={formatCurrency(summary?.total_recovered)}
            icon="solar:card-recive-broken"
            variant="success"
            sub={pending.length ? `${pending.length} awaiting approval` : 'nothing pending'}
          />
        </Col>
      </Row>

      {/* Main Tabbed Portfolio Container */}
      <Card className="border shadow-none" style={{ borderRadius: '8px' }}>
        <CardTabs tabs={TABS} activeKey={activeTab} onSelect={setActiveTab} />
        <CardBody className="p-3">
          {portfolioIsError && !loading ? (
            <Alert variant="danger" className="d-flex align-items-center justify-content-between mb-0">
              <div className="d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:danger-triangle-broken" className="fs-18 flex-shrink-0" />
                <span>{portfolioError?.message || 'Failed to load your loan portfolio.'}</span>
              </div>
              <AppButton
                variant="outline-danger"
                size="sm"
                icon="solar:restart-broken"
                onClick={() => loadPortfolio()}
              >
                Retry
              </AppButton>
            </Alert>
          ) : (
            <>
              {activeTab === 'active' &&
                (loading ? (
                  <div className="text-center py-5 text-muted">
                    <div className="spinner-border spinner-border-sm me-2" /> Loading your loans…
                  </div>
                ) : selectedLoan ? (
                  <>
                    <ActiveLoanSelector
                      items={active}
                      selectedId={selectedLoan.id}
                      onSelect={setSelectedLoanId}
                    />
                    <div className="d-flex justify-content-end mb-2">
                      <AppButton
                        variant="soft-secondary"
                        size="sm"
                        icon="solar:eye-broken"
                        onClick={() => openDetails(selectedLoan.id)}
                      >
                        View Loan Details
                      </AppButton>
                    </div>
                    <RepaymentScheduleTab
                      loan={{ ...selectedLoan, total_paid: selectedLoan.recovered_amount }}
                      breakdown={selectedLoan.period_breakdown || []}
                    />
                  </>
                ) : (
                  <div className="text-center py-5 text-muted fs-13">
                    <IconifyIcon
                      icon="solar:check-circle-broken"
                      className="fs-32 text-success d-block mx-auto mb-2"
                    />
                    You have no active loans. Nothing is being deducted from your salary.
                  </div>
                ))}

              {activeTab === 'pending' && (
                <PendingRequestsTab
                  rows={pending}
                  loading={loading}
                  busyId={busyId}
                  onEdit={handleEditOpen}
                  onSubmit={handleSubmitForApproval}
                  onDelete={handleDelete}
                  onView={(row) => openDetails(row.id)}
                  canUpdate={can?.update}
                  canSubmit={can?.submit}
                  canDelete={can?.delete}
                />
              )}

              {activeTab === 'history' && (
                <EmployeeLoanHistoryTab
                  loans={history}
                  summary={summary}
                  loading={loading}
                  title="My Loan History"
                  caption="Loans that are settled, rejected or cancelled"
                  emptyMessage="No closed loans yet."
                  onRowClick={(row) => openDetails(row?.id || row?.loan_id)}
                />
              )}
            </>
          )}
        </CardBody>
      </Card>

      {/* Creation & Editing Modals */}
      <CreateMyLoanModal
        show={createModal.open}
        onHide={createModal.hide}
        onSubmit={handleCreate}
        companyId={companyId}
        submitting={submitting}
        formErrors={formErrors}
      />

      <EditMyLoanModal
        show={editModal.open}
        onHide={() => {
          editModal.hide();
          setEditRecord(null);
        }}
        onSubmit={handleUpdate}
        record={editRecord}
        companyId={companyId}
        submitting={submitting}
        formErrors={formErrors}
      />

      <ActionConfirmModal {...confirmModalProps} />
    </ModuleGuard>
  );
}
