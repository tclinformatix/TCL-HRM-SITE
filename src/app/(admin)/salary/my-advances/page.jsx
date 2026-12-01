'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { Card, CardBody, Col, Row } from 'react-bootstrap';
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
import { MY_ADVANCES_CONFIG } from './config/module.config';
import { myAdvanceApi } from './utils/myAdvanceApi';

// Modals & Tab Components
import CreateMyAdvanceModal from './modals/CreateMyAdvanceModal';
import EditMyAdvanceModal from './modals/EditMyAdvanceModal';
import RecoveryScheduleTab from '../salary-advance-management/components/RecoveryScheduleTab';
import EmployeeAdvanceHistoryTab from '../salary-advance-management/components/EmployeeAdvanceHistoryTab';
import PendingRequestsTab from '../../loan/my-loans/components/PendingRequestsTab';
import ActiveLoanSelector from '../../loan/my-loans/components/ActiveLoanSelector';

export default function MyAdvancesPage() {
  const router = useRouter();

  // 1. Authenticated Employee Profile & Company Context
  const { companyId: currentEmployeeCompanyId, profile } = useCurrentEmployee();

  // 2. Unified RBAC Permissions Store
  const { loading: permissionsLoading, can } = useFeaturePermissions(MY_ADVANCES_CONFIG);

  // 3. TanStack Query for Employee Advance Portfolio
  const {
    data: portfolio,
    isLoading: loading,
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
  const [selectedAdvanceId, setSelectedAdvanceId] = useState(null);
  const [activeTab, setActiveTab] = useTabState('tab', 'active');

  const createModal = useModal();
  const editModal = useModal();
  const { triggerConfirm, confirmModalProps } = useActionConfirm();

  const openDetails = useCallback(
    (id) => router.push(`/salary/my-advances/${id}`),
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

  // Apply / Create Advance Request
  const handleCreate = async (formData) => {
    setSubmitting(true);
    setFormErrors({});
    try {
      const created = await myAdvanceApi.create(formData);
      showToast('Advance request created. Submit it when you are ready for approval.', 'success');
      createModal.hide();
      if (created?.id) {
        openDetails(created.id);
        return;
      }
      setActiveTab('pending');
      await loadPortfolio();
    } catch (err) {
      showToast(err.message || 'Failed to create the advance request.', 'danger');
      try {
        const parsed = JSON.parse(err.message);
        if (parsed && typeof parsed === 'object') setFormErrors(parsed);
      } catch (e) {
        // message was not a field-error JSON
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Open Edit Modal with full record details
  const handleEditOpen = async (row) => {
    setBusyId(row.id);
    try {
      const fullRecord = await myAdvanceApi.getById(row.id);
      setEditRecord(fullRecord);
      setFormErrors({});
      editModal.show();
    } catch (err) {
      showToast(err.message || 'Failed to open the request.', 'danger');
    } finally {
      setBusyId(null);
    }
  };

  // Update Advance Request
  const handleUpdate = async (recordId, payload) => {
    const targetId = recordId || editRecord?.id;
    if (!targetId) return;
    setSubmitting(true);
    setFormErrors({});
    try {
      await myAdvanceApi.update(targetId, payload);
      showToast('Advance request updated.', 'success');
      editModal.hide();
      setEditRecord(null);
      await loadPortfolio();
    } catch (err) {
      showToast(err.message || 'Failed to update the advance request.', 'danger');
      try {
        const parsed = JSON.parse(err.message);
        if (parsed && typeof parsed === 'object') setFormErrors(parsed);
      } catch (e) {
        // message was not a field-error JSON
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Submit for Approval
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
          await loadPortfolio();
        } catch (err) {
          showToast(err.message || 'Failed to submit the request.', 'danger');
        } finally {
          setBusyId(null);
        }
      },
    });
  };

  // Delete Request
  const handleDelete = (row) => {
    triggerConfirm({
      actionName: 'Delete',
      variant: 'danger',
      message: `Delete this ${formatCurrency(row.advance_amount)} advance request? This cannot be undone.`,
      onConfirm: async () => {
        setBusyId(row.id);
        try {
          await myAdvanceApi.delete(row.id);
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
    { eventKey: 'active', label: 'My Active Advances', icon: 'solar:wallet-money-broken', badge: active.length },
    { eventKey: 'pending', label: 'Awaiting Approval', icon: 'solar:clock-circle-broken', badge: pending.length },
    { eventKey: 'history', label: 'History', icon: 'solar:history-broken', badge: history.length },
  ];

  return (
    <ModuleGuard
      config={MY_ADVANCES_CONFIG}
      can={can}
      permissionsLoading={permissionsLoading}
    >
      <div className="page-title-box d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <div className="min-w-0">
          <h4 className="mb-0 fw-bold text-break">My Salary Advances</h4>
          <small className="text-muted d-block text-break">
            {portfolio?.employee?.employee_full_name
              ? `${portfolio.employee.employee_full_name} · ${portfolio.employee.employee_id}`
              : profile?.full_name
              ? `${profile.full_name} · ${profile.employee_id}`
              : 'Your advances, recoveries and applications'}
          </small>
        </div>
        {Boolean(can?.create) && (
          <AppButton
            variant="primary"
            icon="solar:add-circle-broken"
            onClick={() => {
              setFormErrors({});
              createModal.show();
            }}
          >
            Apply for an Advance
          </AppButton>
        )}
      </div>

      <Row className="g-2 mb-3">
        <Col xs={6} lg={3}>
          <KpiTile
            label="Total Outstanding"
            value={formatCurrency(summary?.total_outstanding)}
            icon="solar:wallet-money-broken"
            variant={parseFloat(summary?.total_outstanding) > 0 ? 'danger' : 'success'}
            sub={active.length ? `${active.length} open advance${active.length > 1 ? 's' : ''}` : 'nothing outstanding'}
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

      <Card className="border shadow-none" style={{ borderRadius: '8px' }}>
        <CardTabs tabs={TABS} activeKey={activeTab} onSelect={setActiveTab} />
        <CardBody className="p-3">
          {activeTab === 'active' &&
            (loading ? (
              <div className="text-center py-5 text-muted">
                <div className="spinner-border spinner-border-sm me-2" /> Loading your advances…
              </div>
            ) : selectedAdvance ? (
              <>
                <ActiveLoanSelector
                  items={active}
                  selectedId={selectedAdvance.id}
                  onSelect={setSelectedAdvanceId}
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
                    total_recovered: selectedAdvance.recovered_amount || selectedAdvance.total_recovered,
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

          {activeTab === 'pending' && (
            <PendingRequestsTab
              rows={pending}
              loading={loading}
              busyId={busyId}
              onEdit={handleEditOpen}
              onSubmit={handleSubmitForApproval}
              onDelete={handleDelete}
              onView={(row) => openDetails(row.id)}
              basePath={MY_ADVANCES_CONFIG.basePath}
              getRowUrl={(row) => `/salary/my-advances/${row.id}`}
              showType={false}
              canUpdate={Boolean(can?.update)}
              canSubmit={Boolean(can?.submit)}
              canDelete={Boolean(can?.delete)}
            />
          )}

          {activeTab === 'history' && (
            <EmployeeAdvanceHistoryTab
              advances={history}
              summary={summary}
              loading={loading}
              title="My Advance History"
              caption="Advances that are recovered, rejected or cancelled"
              emptyMessage="No closed advances yet."
              onRowClick={openDetails}
              getRowUrl={(id) => `/salary/my-advances/${id}`}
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
      />

      <EditMyAdvanceModal
        show={editModal.open}
        onHide={() => {
          editModal.hide();
          setEditRecord(null);
        }}
        onSubmit={handleUpdate}
        record={editRecord}
        companyId={resolvedCompanyId}
        submitting={submitting}
        formErrors={formErrors}
      />

      <ActionConfirmModal {...confirmModalProps} />
    </ModuleGuard>
  );
}
