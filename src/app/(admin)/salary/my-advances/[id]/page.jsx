'use client';

import React, { useState, useMemo } from 'react';
import { Card, CardBody, Col, Row } from 'react-bootstrap';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ActionConfirmModal,
  DetailsGrid,
  DetailsHeader,
  IconifyIcon,
  KpiTile,
  applyServerErrors,
  extractErrorMessage,
  formatCurrency,
  guideAnchor,
  showToast,
  useFeaturePermissions,
  useModal,
} from '@/core';
import DetailsStateGuard from '@/components/guards/DetailsStateGuard';
import PageTitle from '@/components/ui/PageTitle';
import DownloadApplicationButton from '@/components/application-templates/DownloadApplicationButton';
import useActionConfirm from '@/hooks/useActionConfirm';
import { isSinglePeriod } from '@/components/payroll/advance/recoveryPlan';

import { MY_ADVANCES_CONFIG } from '../config/module.config';
import { myAdvanceApi } from '../utils/myAdvanceApi';
import { useMyAdvanceDetailsConfig } from '../hooks/useMyAdvanceDetailsConfig';
import EditMyAdvanceModal from '../modals/EditMyAdvanceModal';
import RecoveryScheduleTab from '../../salary-advance-management/components/RecoveryScheduleTab';

export default function MyAdvanceDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const advanceId = params?.id;

  const { loading: permissionsLoading, can } = useFeaturePermissions(
    MY_ADVANCES_CONFIG,
    MY_ADVANCES_CONFIG.detailsPermissions
  );

  const {
    data: details,
    isLoading: pageLoading,
    error: fetchError,
    refetch: loadDetails,
  } = useQuery({
    queryKey: [MY_ADVANCES_CONFIG.queryKey, 'details', advanceId],
    queryFn: () => myAdvanceApi.getById(advanceId),
    enabled: Boolean(advanceId && can?.view),
  });

  const {
    data: portfolio,
    isLoading: scheduleLoading,
    refetch: loadPortfolio,
  } = useQuery({
    queryKey: [MY_ADVANCES_CONFIG.queryKey, 'portfolio'],
    queryFn: () => myAdvanceApi.getPortfolio(),
    enabled: Boolean(can?.view),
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

  const { sections } = useMyAdvanceDetailsConfig(details, portfolioEntry);

  const handleUpdate = async (payload, modalForm) => {
    setSubmitting(true);
    setFormErrors({});
    try {
      await myAdvanceApi.update(advanceId, payload);
      showToast('Advance request updated.', 'success');
      editModal.hide();
      queryClient.invalidateQueries({ queryKey: [MY_ADVANCES_CONFIG.queryKey] });
      await Promise.all([loadDetails(), loadPortfolio()]);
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
          queryClient.invalidateQueries({ queryKey: [MY_ADVANCES_CONFIG.queryKey] });
          await Promise.all([loadDetails(), loadPortfolio()]);
        } catch (err) {
          showToast(err?.message || 'Failed to submit the request.', 'danger');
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
      message: 'Are you sure you want to delete this advance request? This cannot be undone.',
      onConfirm: async () => {
        setBusy(true);
        try {
          await myAdvanceApi.delete(advanceId);
          showToast('Advance request deleted.', 'success');
          queryClient.invalidateQueries({ queryKey: [MY_ADVANCES_CONFIG.queryKey] });
          router.push(MY_ADVANCES_CONFIG.basePath);
        } catch (err) {
          showToast(err?.message || 'Failed to delete the advance request.', 'danger');
        } finally {
          setBusy(false);
        }
      },
    });
  };

  const taken = parseFloat(details?.advance_amount) || 0;
  const recovered = parseFloat(details?.total_recovered) || 0;
  const isConverted = details?.status === 'CONVERTED';
  const progress = isConverted ? 100 : taken > 0 ? (recovered / taken) * 100 : 0;

  const scheduleAdvance = portfolioEntry
    ? {
        ...portfolioEntry,
        total_recovered: portfolioEntry.recovered_amount ?? portfolioEntry.total_recovered,
      }
    : details;

  const headerTitle =
    details?.purpose_display ||
    details?.purpose ||
    (details?.recovery_period_name || details?.recovery_start_period_name
      ? `Advance (${details.recovery_period_name || details.recovery_start_period_name})`
      : 'My Salary Advance');

  return (
    <DetailsStateGuard
      config={MY_ADVANCES_CONFIG}
      can={can}
      permissionsLoading={permissionsLoading}
      dataLoading={pageLoading}
      record={details}
      error={fetchError}
    >
      <PageTitle title="My Advance Details" guideKey="my-advances/detail" />

      <DetailsHeader
        title={headerTitle}
        subtitle={
          details
            ? `Application #${details.id} | Amount: ${formatCurrency(details.advance_amount)}`
            : ''
        }
        status={details?.status}
        status_display={details?.status_display}
        fallbackUrl={MY_ADVANCES_CONFIG.basePath}
        actions={MY_ADVANCES_CONFIG.detailsActions}
        record={details}
        can={can}
        actionLoading={busy}
        handlers={{
          edit: editModal.show,
          submit: handleSubmitForApproval,
          delete: handleDelete,
        }}
        config={MY_ADVANCES_CONFIG}
        api={myAdvanceApi}
        isHrm={true}
        showSignatory={true}
        onSignatorySuccess={loadDetails}
        guideKey="my-advances/detail"
        guideId="my-advances/detail.header"
      >
        <DownloadApplicationButton
          basePath={MY_ADVANCES_CONFIG.apiBasePath}
          recordId={details?.id}
        />
      </DetailsHeader>

      <Row className="g-2 mb-3" {...guideAnchor('my-advances/detail.kpis')}>
        <Col xs={6} lg={3}>
          <KpiTile
            label="Advance Amount"
            value={formatCurrency(details?.advance_amount)}
            icon="solar:card-send-broken"
            variant="primary"
            sub={
              isSinglePeriod(details)
                ? 'repaid from one salary'
                : `${details?.recovery_installments || 1} installments`
            }
          />
        </Col>
        <Col xs={6} lg={3}>
          <KpiTile
            label="Recovered"
            value={formatCurrency(details?.total_recovered)}
            icon="solar:card-recive-broken"
            variant="success"
            sub={isConverted ? 'Settled via salary' : `${progress.toFixed(1)}% recovered`}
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
            label={isSinglePeriod(details) ? 'Repaid From' : 'Per Period'}
            value={formatCurrency(details?.installment_amount)}
            icon="solar:calendar-mark-broken"
            variant="info"
            sub={
              details?.recovery_period_name ||
              details?.recovery_start_period_name ||
              'no recovery period set'
            }
          />
        </Col>
      </Row>

      <div {...guideAnchor('my-advances/detail.sections')}>
        <DetailsGrid sections={sections} />
      </div>

      <div className="mt-3" {...guideAnchor('my-advances/detail.schedule')}>
        <Card className="border shadow-none" style={{ borderRadius: '8px' }}>
          <CardBody className="p-3">
            <h6 className="fw-bold mb-3 d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:calendar-broken" className="text-primary fs-18" />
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
        companyId={details?.company_id || details?.company || portfolio?.employee?.company_id || ''}
        submitting={submitting}
        formErrors={formErrors}
        guideId="my-advances/detail.edit"
      />

      <ActionConfirmModal {...confirmModalProps} />
    </DetailsStateGuard>
  );
}
