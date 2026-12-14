'use client';

import React, { useState, useMemo, useCallback, useRef } from 'react';
import { Alert, Card, CardBody, Col, Row } from 'react-bootstrap';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ActionConfirmModal,
  AppButton,
  IconifyIcon,
  KpiTile,
  ModuleGuard,
  applyServerErrors,
  extractErrorMessage,
  formatCurrency,
  formatDate,
  guideAnchor,
  showToast,
  useFeaturePermissions,
  useModal,
} from '@/core';
import CardTabs from '@/components/ui/CardTabs';
import PageTitle from '@/components/ui/PageTitle';
import useActionConfirm from '@/hooks/useActionConfirm';
import useTabState from '@/hooks/useTabState';
import useCurrentEmployee from '@/hooks/useCurrentEmployee';

import { MY_ADVANCES_CONFIG } from './config/module.config';
import { myAdvanceApi } from './utils/myAdvanceApi';
import CreateMyAdvanceModal from './modals/CreateMyAdvanceModal';
import EditMyAdvanceModal from './modals/EditMyAdvanceModal';
import RecoveryScheduleTab from '../salary-advance-management/components/RecoveryScheduleTab';
import EmployeeAdvanceHistoryTab from '../salary-advance-management/components/EmployeeAdvanceHistoryTab';
import PendingRequestsTab from '../../loan/my-loans/components/PendingRequestsTab';
import ActiveLoanSelector from '../../loan/my-loans/components/ActiveLoanSelector';

export default function MyAdvancesPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { companyId: currentEmployeeCompanyId, profile } = useCurrentEmployee();
  const { loading: permissionsLoading, can } = useFeaturePermissions(MY_ADVANCES_CONFIG);

  const {
    data: portfolio,
    isLoading: loading,
    isError: portfolioIsError,
    error: portfolioError,
    refetch: loadPortfolio,
  } = useQuery({
    queryKey: [MY_ADVANCES_CONFIG.queryKey, 'portfolio'],
    queryFn: () => myAdvanceApi.getPortfolio(),
    enabled: Boolean(can?.view),
  });

  const [submitting, setSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const [busyId, setBusyId] = useState(null);
  const [editRecord, setEditRecord] = useState(null);
  const [editLoading, setEditLoading] = useState(false);
  const editSessionRef = useRef(0);
  const [selectedAdvanceId, setSelectedAdvanceId] = useState(null);
  const [activeTab, setActiveTab] = useTabState('tab', 'active');

  const createModal = useModal();
  const editModal = useModal();
  const { triggerConfirm, confirmModalProps } = useActionConfirm();

  const openDetails = useCallback(
    (id) => router.push(`${MY_ADVANCES_CONFIG.basePath}/${id}`),
    [router]
  );

  const active = portfolio?.active || [];
  const pending = portfolio?.pending || [];
  const history = portfolio?.history || [];
  const summary = portfolio?.summary;
  const nextDeduction = portfolio?.next_deduction;
  const resolvedCompanyId =
    currentEmployeeCompanyId || portfolio?.employee?.company_id || '';

  const selectedAdvance = useMemo(
    () => active.find((advance) => advance.id === selectedAdvanceId) || active[0] || null,
    [active, selectedAdvanceId]
  );

  const handleCreate = async (formData, modalForm) => {
    setSubmitting(true);
    setFormErrors({});
    try {
      const created = await myAdvanceApi.create(formData);
      showToast('Advance request created. Submit it when you are ready for approval.', 'success');
      createModal.hide();
      queryClient.invalidateQueries({ queryKey: [MY_ADVANCES_CONFIG.queryKey] });
      if (created?.id) {
        openDetails(created.id);
        return;
      }
      setActiveTab('pending');
      await loadPortfolio();
    } catch (err) {
      const mapped = modalForm?.setError ? applyServerErrors(err, modalForm.setError) : false;
      if (!mapped && err?.data && typeof err.data === 'object') {
        setFormErrors(err.data);
      }
      showToast(extractErrorMessage(err, 'Failed to create the advance request.'), 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  const closeEditModal = () => {
    editSessionRef.current += 1;
    editModal.hide();
    setEditRecord(null);
    setEditLoading(false);
  };

  const handleEditOpen = async (row) => {
    const sessionId = ++editSessionRef.current;
    setFormErrors({});
    setEditRecord(null);
    setEditLoading(true);
    editModal.show();
    try {
      const full = await myAdvanceApi.getById(row.id);
      if (sessionId !== editSessionRef.current) return;
      if (!full) {
        throw new Error('Could not load advance details.');
      }
      setEditRecord(full);
      setEditLoading(false);
    } catch (err) {
      if (sessionId !== editSessionRef.current) return;
      setEditLoading(false);
      editModal.hide();
      setEditRecord(null);
      showToast(extractErrorMessage(err, 'Failed to load advance details. Please try again.'), 'danger');
    }
  };

  const handleUpdate = async (formData, modalForm) => {
    const targetId = editRecord?.id;
    if (!targetId || editLoading) return;
    setSubmitting(true);
    setFormErrors({});
    try {
      await myAdvanceApi.update(targetId, formData);
      showToast('Advance request updated.', 'success');
      closeEditModal();
      queryClient.invalidateQueries({ queryKey: [MY_ADVANCES_CONFIG.queryKey] });
      await loadPortfolio();
    } catch (err) {
      const mapped = modalForm?.setError ? applyServerErrors(err, modalForm.setError) : false;
      if (!mapped && err?.data && typeof err.data === 'object') {
        setFormErrors(err.data);
      }
      showToast(extractErrorMessage(err, 'Failed to update the advance request.'), 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitForApproval = (row) => {
    triggerConfirm({
      actionName: 'Submit',
      variant: 'primary',
      message: `Send this ${formatCurrency(row.advance_amount)} advance request to your approvers? Once submitted you can no longer edit or withdraw it yourself.`,
      onConfirm: async () => {
        setBusyId(row.id);
        try {
          await myAdvanceApi.submit(row.id);
          showToast('Request submitted for approval.', 'success');
          queryClient.invalidateQueries({ queryKey: [MY_ADVANCES_CONFIG.queryKey] });
          await loadPortfolio();
        } catch (err) {
          showToast(err?.message || 'Failed to submit the request.', 'danger');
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
      message: 'Delete this advance request? This cannot be undone.',
      onConfirm: async () => {
        setBusyId(row.id);
        try {
          await myAdvanceApi.delete(row.id);
          showToast('Request deleted.', 'success');
          queryClient.invalidateQueries({ queryKey: [MY_ADVANCES_CONFIG.queryKey] });
          await loadPortfolio();
        } catch (err) {
          showToast(err?.message || 'Failed to delete the request.', 'danger');
        } finally {
          setBusyId(null);
        }
      },
    });
  };

  const TABS = [
    { eventKey: 'active', label: 'My Active Advances', icon: 'solar:wallet-money-broken', badge: active.length },
    { eventKey: 'pending', label: 'Awaiting Approval', icon: 'solar:clock-circle-broken', badge: pending.length },
    { eventKey: 'history', label: 'History', icon: 'solar:history-broken', badge: history.length },
  ];

  return (
    <ModuleGuard
      config={MY_ADVANCES_CONFIG}
      can={can}
      loading={permissionsLoading}
    >
      <PageTitle
        title={MY_ADVANCES_CONFIG.title}
        subtitle={
          portfolio?.employee?.employee_full_name
            ? `${portfolio.employee.employee_full_name} · ${portfolio.employee.employee_id}`
            : profile?.full_name
            ? `${profile.full_name} · ${profile.employee_id}`
            : 'Your advances, recoveries and applications'
        }
        actions={
          can?.create ? (
            <AppButton
              variant="primary"
              icon="solar:add-circle-broken"
              {...guideAnchor('my-advances.apply')}
              onClick={() => {
                setFormErrors({});
                createModal.show();
              }}
            >
              Apply for an Advance
            </AppButton>
          ) : null
        }
      />

      <Row className="g-2 mb-3" {...guideAnchor('my-advances.kpis')}>
        <Col xs={6} lg={3}>
          <KpiTile
            label="Total Outstanding"
            value={formatCurrency(summary?.total_outstanding)}
            icon="solar:wallet-money-broken"
            variant={parseFloat(summary?.total_outstanding) > 0 ? 'danger' : 'success'}
            sub={
              active.length
                ? `${active.length} open advance${active.length > 1 ? 's' : ''}`
                : 'nothing outstanding'
            }
          />
        </Col>
        <Col xs={6} lg={3}>
          <KpiTile
            label="Next Recovery"
            value={formatCurrency(nextDeduction?.total_due)}
            icon="solar:calendar-mark-broken"
            variant="info"
            sub={nextDeduction?.pay_period_name || 'no pay period scheduled'}
          />
        </Col>
        <Col xs={6} lg={3}>
          <KpiTile
            label="Total Advanced"
            value={formatCurrency(summary?.total_taken)}
            icon="solar:card-send-broken"
            variant="primary"
            sub={`${summary?.advance_count ?? 0} advance${(summary?.advance_count ?? 0) === 1 ? '' : 's'} to date`}
          />
        </Col>
        <Col xs={6} lg={3}>
          <KpiTile
            label="Total Recovered"
            value={formatCurrency(summary?.total_recovered)}
            icon="solar:card-recive-broken"
            variant="success"
            sub={pending.length ? `${pending.length} awaiting approval` : 'nothing pending'}
          />
        </Col>
      </Row>

      <Card className="border shadow-none" style={{ borderRadius: '8px' }} {...guideAnchor('my-advances.tabs')}>
        <CardTabs tabs={TABS} activeKey={activeTab} onSelect={setActiveTab} />
        <CardBody className="p-3">
          {portfolioIsError && (
            <Alert variant="danger" className="d-flex align-items-center justify-content-between mb-3">
              <div className="d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:danger-triangle-broken" className="fs-18 flex-shrink-0" />
                <span>{portfolioError?.message || 'Failed to load your salary advances.'}</span>
              </div>
              <AppButton variant="outline-danger" size="sm" icon="solar:refresh-broken" onClick={loadPortfolio}>
                Retry
              </AppButton>
            </Alert>
          )}

          {activeTab === 'active' &&
            (loading ? (
              <div className="text-center py-5 text-muted">
                <div className="spinner-border spinner-border-sm me-2" /> Loading your advances…
              </div>
            ) : portfolioIsError ? null : selectedAdvance ? (
              <>
                <ActiveLoanSelector
                  items={active}
                  selectedId={selectedAdvance.id}
                  onSelect={setSelectedAdvanceId}
                  getLabel={(item) => formatDate(item?.advance_date, 'Advance')}
                />
                <div className="d-flex justify-content-end mb-2">
                  <AppButton
                    variant="soft-secondary"
                    size="sm"
                    icon="solar:eye-broken"
                    onClick={() => openDetails(selectedAdvance.id)}
                  >
                    View Advance Details
                  </AppButton>
                </div>
                <RecoveryScheduleTab
                  advance={{
                    ...selectedAdvance,
                    total_recovered:
                      selectedAdvance.recovered_amount ?? selectedAdvance.total_recovered,
                  }}
                  breakdown={selectedAdvance.period_breakdown || []}
                />
              </>
            ) : (
              <div className="text-center py-5 text-muted fs-13">
                <IconifyIcon
                  icon="solar:check-circle-broken"
                  className="fs-32 text-success d-block mx-auto mb-2"
                />
                You have no active advances. Nothing is being recovered from your salary.
              </div>
            ))}

          {activeTab === 'pending' && !portfolioIsError && (
            <PendingRequestsTab
              rows={pending}
              loading={loading}
              busyId={busyId}
              onEdit={handleEditOpen}
              onSubmit={handleSubmitForApproval}
              onDelete={handleDelete}
              onView={(row) => openDetails(row.id)}
              basePath={MY_ADVANCES_CONFIG.basePath}
              getRowUrl={(row) => `${MY_ADVANCES_CONFIG.basePath}/${row.id}`}
              showType={false}
              canUpdate={Boolean(can?.update)}
              canSubmit={Boolean(can?.submit)}
              canDelete={Boolean(can?.delete)}
            />
          )}

          {activeTab === 'history' && !portfolioIsError && (
            <EmployeeAdvanceHistoryTab
              advances={history}
              summary={summary}
              loading={loading}
              title="My Advance History"
              caption="Advances that are recovered, rejected or cancelled"
              emptyMessage="No closed advances yet."
              onRowClick={openDetails}
              getRowUrl={(id) => `${MY_ADVANCES_CONFIG.basePath}/${id}`}
            />
          )}
        </CardBody>
      </Card>

      <CreateMyAdvanceModal
        show={createModal.open}
        onHide={createModal.hide}
        onSubmit={handleCreate}
        companyId={resolvedCompanyId}
        submitting={submitting}
        formErrors={formErrors}
        guideId="my-advances.create"
      />

      <EditMyAdvanceModal
        show={editModal.open}
        onHide={closeEditModal}
        onSubmit={handleUpdate}
        record={editRecord}
        loadingRecord={editLoading}
        companyId={resolvedCompanyId}
        submitting={submitting}
        formErrors={formErrors}
        guideId="my-advances.edit"
      />

      <ActionConfirmModal {...confirmModalProps} />
    </ModuleGuard>
  );
}
