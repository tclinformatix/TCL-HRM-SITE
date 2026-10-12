'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { Card, CardBody, Col, Row } from 'react-bootstrap';
import { useParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';

// Architecture Components & Guards
import DetailsStateGuard from '@/components/guards/DetailsStateGuard';
import DetailsHeader from '@/components/details/DetailsHeader';
import { DetailsGrid } from '@/components/details/DetailsCard';
import KpiTile from '@/components/ui/KpiTile';
import AppButton from '@/components/ui/AppButton';
import ActionConfirmModal from '@/components/modals/ActionConfirmModal';

// Architecture Hooks
import { useFeaturePermissions } from '@/context/PermissionsStore';
import useActionConfirm from '@/hooks/useActionConfirm';
import { useModal } from '@/hooks/useModalView';
import { showToast } from '@/utils/toast';
import { formatCurrency } from '@/utils/numberFormatter';
import formatDate from '@/utils/formatDate';
import { openPdfPreview } from '@/utils/openPdfPreview';

// Module Config, API & Hooks
import { MY_ADVANCES_CONFIG } from '../config/module.config';
import { myAdvanceApi } from '../utils/myAdvanceApi';
import { useMyAdvanceDetailsConfig } from '../hooks/useMyAdvanceDetailsConfig';

// Modals & Tab Components
import EditMyAdvanceModal from '../modals/EditMyAdvanceModal';
import RecoveryScheduleTab from '../../salary-advance-management/components/RecoveryScheduleTab';

const LIST_URL = '/salary/my-advances';

export default function MyAdvanceDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const advanceId = params?.id;

  // 1. Unified RBAC Permissions Store
  const { loading: permissionsLoading, can } = useFeaturePermissions(MY_ADVANCES_CONFIG);

  // 2. TanStack Query for Advance Request Details
  const {
    data: details,
    isLoading: pageLoading,
    error: fetchError,
    refetch: loadDetails,
  } = useQuery({
    queryKey: [MY_ADVANCES_CONFIG.queryKey, 'details', advanceId],
    queryFn: () => myAdvanceApi.getById(advanceId),
    enabled: Boolean(advanceId) && can?.view !== false,
  });

  // 3. TanStack Query for Portfolio Schedule
  const {
    data: portfolio,
    isLoading: scheduleLoading,
    refetch: loadPortfolio,
  } = useQuery({
    queryKey: [MY_ADVANCES_CONFIG.queryKey, 'portfolio'],
    queryFn: () => myAdvanceApi.getPortfolio(),
    enabled: can?.view !== false,
  });

  const [submitting, setSubmitting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formErrors, setFormErrors] = useState({});

  const editModal = useModal();
  const { triggerConfirm, confirmModalProps } = useActionConfirm();

  const portfolioEntry = useMemo(() => {
    if (!portfolio || !advanceId) return null;
    const all = [
      ...(portfolio.active || []),
      ...(portfolio.pending || []),
      ...(portfolio.history || []),
    ];
    return all.find((row) => String(row.id) === String(advanceId)) || null;
  }, [portfolio, advanceId]);

  // Declarative DetailsGrid Sections
  const { sections } = useMyAdvanceDetailsConfig(details, portfolioEntry);

  // Update handler
  const handleUpdate = async (recordId, payload) => {
    setSubmitting(true);
    setFormErrors({});
    try {
      await myAdvanceApi.update(recordId || advanceId, payload);
      showToast('Advance request updated.', 'success');
      editModal.hide();
      await Promise.all([loadDetails(), loadPortfolio()]);
    } catch (err) {
      showToast(err.message || 'Failed to update the advance request.', 'danger');
      try {
        const parsed = JSON.parse(err.message);
        if (parsed && typeof parsed === 'object') setFormErrors(parsed);
      } catch (e) {
        // not a JSON error
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Submit for Approval handler
  const handleSubmitForApproval = () => {
    triggerConfirm({
      actionName: 'Submit',
      variant: 'primary',
      message: `Send this ${formatCurrency(details?.advance_amount)} advance request to your approvers? Once submitted you can no longer edit or withdraw it yourself.`,
      onConfirm: async () => {
        setBusy(true);
        try {
          await myAdvanceApi.submit(advanceId);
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

  // Delete handler
  const handleDelete = () => {
    triggerConfirm({
      actionName: 'Delete',
      variant: 'danger',
      message: 'Are you sure you want to delete this advance request? This cannot be undone.',
      onConfirm: async () => {
        try {
          await myAdvanceApi.delete(advanceId);
          showToast('Advance request deleted.', 'success');
          router.push(LIST_URL);
        } catch (err) {
          showToast(err.message || 'Failed to delete the advance request.', 'danger');
        }
      },
    });
  };

  // PDF Preview
  const handleExportPdf = () => {
    openPdfPreview({
      path: `/api/service_payroll/salary-advances/employee/${details?.id || advanceId}/application/pdf/`,
    });
  };

  const taken = parseFloat(details?.advance_amount) || 0;
  const recovered = parseFloat(details?.total_recovered) || 0;
  const progress = taken > 0 ? (recovered / taken) * 100 : 0;

  const scheduleAdvance = portfolioEntry
    ? { ...portfolioEntry, total_recovered: portfolioEntry.recovered_amount || portfolioEntry.total_recovered }
    : details;

  return (
    <DetailsStateGuard
      config={MY_ADVANCES_CONFIG}
      can={can}
      permissionsLoading={permissionsLoading}
      dataLoading={pageLoading}
      record={details}
      error={fetchError}
    >
      <DetailsHeader
        title={details?.purpose_display || details?.purpose || 'My Salary Advance'}
        subtitle={
          details
            ? `Applied ${formatDate(details.advance_date, '—')} | ${formatCurrency(details.advance_amount)}`
            : ''
        }
        status={details?.status}
        status_display={details?.status_display}
        fallbackUrl={LIST_URL}
        actions={[]}
        extraActions={
          <div className="d-flex align-items-center gap-2">
            <AppButton
              variant="outline-secondary"
              size="sm"
              icon="solar:printer-minimalistic-broken"
              onClick={handleExportPdf}
            >
              Download Application
            </AppButton>
            {can?.update !== false && Boolean(details?.can_edit) && (
              <AppButton
                variant="outline-primary"
                size="sm"
                icon="solar:pen-broken"
                onClick={editModal.show}
              >
                Edit
              </AppButton>
            )}
            {can?.delete !== false && Boolean(details?.can_delete) && (
              <AppButton
                variant="outline-danger"
                size="sm"
                icon="solar:trash-bin-trash-broken"
                onClick={handleDelete}
              >
                Delete
              </AppButton>
            )}
            {can?.submit !== false && Boolean(details?.can_submit) && (
              <AppButton
                variant="primary"
                size="sm"
                icon="solar:plain-broken"
                loading={busy}
                disabled={busy}
                onClick={handleSubmitForApproval}
              >
                Submit for Approval
              </AppButton>
            )}
          </div>
        }
      />

      {/* KPI Tiles */}
      <Row className="g-2 mb-3">
        <Col xs={6} lg={3}>
          <KpiTile
            label="Advance Amount"
            value={formatCurrency(details?.advance_amount)}
            icon="solar:card-send-broken"
            variant="primary"
            sub={`${details?.recovery_installments || 1} installments`}
          />
        </Col>
        <Col xs={6} lg={3}>
          <KpiTile
            label="Recovered"
            value={formatCurrency(details?.total_recovered)}
            icon="solar:card-recive-broken"
            variant="success"
            sub={`${progress.toFixed(1)}% recovered`}
          />
        </Col>
        <Col xs={6} lg={3}>
          <KpiTile
            label="Outstanding"
            value={formatCurrency(details?.remaining_balance)}
            icon="solar:wallet-money-broken"
            variant={parseFloat(details?.remaining_balance) > 0 ? 'danger' : 'success'}
            sub={parseFloat(details?.remaining_balance) > 0 ? 'still to recover' : 'fully recovered'}
          />
        </Col>
        <Col xs={6} lg={3}>
          <KpiTile
            label="Per Period"
            value={formatCurrency(details?.installment_amount)}
            icon="solar:calendar-mark-broken"
            variant="info"
            sub={details?.recovery_period_name || 'no recovery period set'}
          />
        </Col>
      </Row>

      {/* Declarative Details Grid */}
      <DetailsGrid sections={sections} />

      {/* Recovery Schedule Tab */}
      <div className="mt-3">
        <Card className="border shadow-none" style={{ borderRadius: '8px' }}>
          <CardBody className="p-3">
            <h6 className="fw-bold mb-3 d-flex align-items-center gap-2">
              <i className="solar:calendar-broken text-primary fs-18" />
              Recovery Schedule
            </h6>
            <RecoveryScheduleTab
              advance={scheduleAdvance}
              breakdown={portfolioEntry?.period_breakdown || details?.period_breakdown || []}
              loading={scheduleLoading}
            />
          </CardBody>
        </Card>
      </div>

      <EditMyAdvanceModal
        show={editModal.open}
        onHide={editModal.hide}
        onSubmit={handleUpdate}
        record={details}
        companyId={portfolio?.employee?.company_id || ''}
        submitting={submitting}
        formErrors={formErrors}
      />

      <ActionConfirmModal {...confirmModalProps} />
    </DetailsStateGuard>
  );
}
