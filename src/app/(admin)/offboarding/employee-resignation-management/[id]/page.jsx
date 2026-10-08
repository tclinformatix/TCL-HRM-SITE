'use client';

import { useState } from 'react';
import { Col, Row, Badge } from 'react-bootstrap';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

import DetailsStateGuard from '@/components/guards/DetailsStateGuard';
import { useFeaturePermissions } from '@/context/PermissionsStore';
import { useModal } from '@/hooks/useModalView';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import DetailsHeader from '@/components/details/DetailsHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import StatusBadge from '@/components/ui/StatusBadge';
import formatDateText from '@/utils/formatDateText';
import { formatCurrency } from '@/utils/numberFormatter';
import { showToast } from '@/utils/toast';
import { getDownloadFilename, saveBlob } from '@/utils/downloadBlob';
import AppButton from '@/components/ui/AppButton';

import { RESIGNATION_CONFIG } from '../config/module.config';
import { resignationApi } from '../utils/resignationApi';
import EditResignationModal from '../modals/EditResignationModal';

export default function ResignationDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const recordId = params?.id;
  const companyQuery = searchParams.get('company') || searchParams.get('company_id') || '';

  // 1. Declarative RBAC Permissions (Single Source of Truth)
  const { loading: permissionsLoading, can } = useFeaturePermissions(RESIGNATION_CONFIG);

  // 2. TanStack Query for record details (only runs if user has view permission)
  const {
    data: details,
    isLoading: pageLoading,
    error: fetchError,
    refetch: loadDetails,
  } = useQuery({
    queryKey: [RESIGNATION_CONFIG.queryKey, 'details', recordId, companyQuery],
    queryFn: () =>
      resignationApi.getById(recordId, companyQuery ? { company_id: companyQuery } : {}),
    enabled: Boolean(recordId && can?.view !== false),
  });

  // 3. Modals & Action States
  const editModal = useModal();
  const [downloading, setDownloading] = useState(false);

  // Workflow mutations
  const submitMutation = useMutation({
    mutationFn: () => resignationApi.submit(recordId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [RESIGNATION_CONFIG.queryKey] });
      showToast('Resignation request submitted for approval successfully.', 'success');
      loadDetails();
    },
    onError: (err) => {
      showToast(err.message || 'Failed to submit resignation request.', 'danger');
    },
  });

  const cancelMutation = useMutation({
    mutationFn: () => resignationApi.cancel(recordId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [RESIGNATION_CONFIG.queryKey] });
      showToast('Resignation request cancelled successfully.', 'success');
      loadDetails();
    },
    onError: (err) => {
      showToast(err.message || 'Failed to cancel resignation request.', 'danger');
    },
  });

  const handleDownloadLetter = async (fileUrl) => {
    if (!fileUrl) return;
    setDownloading(true);
    try {
      const res = await fetch(fileUrl);
      if (!res.ok) throw new Error('Failed to fetch file');
      const blob = await res.blob();
      const fallback = `resignation_letter_${details?.employee_code || details?.id || 'document'}.pdf`;
      const filename = getDownloadFilename(res, fallback) || fallback;
      saveBlob(blob, filename);
      showToast('Resignation letter downloaded successfully.', 'success');
    } catch (_) {
      const link = document.createElement('a');
      link.href = fileUrl;
      link.download = fileUrl.split('/').pop()?.split('?')[0] || 'resignation_letter.pdf';
      document.body.appendChild(link);
      link.click();
      link.remove();
    } finally {
      setDownloading(false);
    }
  };

  const handleCancelWorkflow = () => {
    if (window.confirm('Are you sure you want to cancel this resignation request?')) {
      cancelMutation.mutate();
    }
  };

  const recordActions = useRecordActions({
    modelName: RESIGNATION_CONFIG.modelName,
    basePath: RESIGNATION_CONFIG.basePath,
    historyApiFn: resignationApi.getHistory,
    recordLabel: (row) =>
      row?.employee_details?.employee_full_name || row?.employee_details?.name || 'Resignation Request',
  });

  const employee = details?.employee_details || {};
  const fullName = employee?.employee_full_name || employee?.name || 'Employee';
  const employeeId = employee?.employee_id || '';
  const actionLoading = submitMutation.isPending || cancelMutation.isPending;

  return (
    <DetailsStateGuard
      config={RESIGNATION_CONFIG}
      can={can}
      permissionsLoading={permissionsLoading}
      dataLoading={pageLoading}
      record={details}
      error={fetchError}
    >
      {/* Declarative Details Header */}
      <DetailsHeader
        title={`${fullName} - Resignation`}
        subtitle={`${RESIGNATION_CONFIG.title} • ID: ${employeeId || '—'}`}
        status={details?.status_display || details?.status}
        backUrl={RESIGNATION_CONFIG.basePath}
        actions={['edit', 'submit', 'cancel', 'history']}
        record={details}
        can={can}
        actionLoading={actionLoading}
        handlers={{
          edit: editModal.show,
          submit: () => submitMutation.mutate(),
          cancel: handleCancelWorkflow,
          history: () => recordActions.recordHistoryModal.show(recordId),
        }}
      />

      <Row className="g-3">
        {/* 1. Employee Profile Summary Card */}
        <Col xl={12}>
          <DetailsCard title="Employee Profile" titleIcon="solar:user-id-broken">
            <DetailsField label="Full Name" value={fullName} />
            <DetailsField label="Employee ID" value={employeeId} fontMonospace />
            <DetailsField
              label="Department"
              value={employee?.employee_department_name || employee?.department || '—'}
            />
            <DetailsField
              label="Designation"
              value={employee?.employee_designation_name || employee?.designation || '—'}
            />
            <DetailsField label="Employee Status">
              <Badge bg="info" className="badge-soft-info fs-11 fw-medium px-2 py-0.5 rounded-pill">
                {employee?.employee_status || 'Active'}
              </Badge>
            </DetailsField>
          </DetailsCard>
        </Col>

        {/* 2. Resignation Terms & Timeline Card */}
        <Col xl={12}>
          <DetailsCard
            title="Resignation Terms & Timeline"
            titleIcon="solar:calendar-date-broken"
          >
            <DetailsField label="Status">
              <StatusBadge value={details?.status_display || details?.status} />
            </DetailsField>
            <DetailsField
              label="Resignation Reason"
              value={details?.resignation_reason_display || details?.resignation_reason || '—'}
            />
            <DetailsField
              label="Notice Period Type"
              value={details?.notice_period_type_display || details?.notice_period_type || 'Standard'}
            />
            <DetailsField
              label="Submission Date"
              value={details?.submission_date ? formatDateText(details.submission_date) : '—'}
              fontMonospace
            />
            <DetailsField
              label="Notice Period Start Date"
              value={details?.notice_period_start_date ? formatDateText(details.notice_period_start_date) : '—'}
              fontMonospace
            />
            <DetailsField
              label="Last Working Day"
              value={details?.last_working_day ? formatDateText(details.last_working_day) : 'To be determined'}
              fontMonospace
            />
            <DetailsField
              label="Standard Notice Period"
              value={
                details?.standard_notice_period_days !== null && details?.standard_notice_period_days !== undefined
                  ? `${details.standard_notice_period_days} Days`
                  : '—'
              }
              fontMonospace
            />
            <DetailsField
              label="Actual Notice Period"
              value={
                details?.actual_notice_period_days !== null && details?.actual_notice_period_days !== undefined
                  ? `${details.actual_notice_period_days} Days`
                  : '—'
              }
              fontMonospace
            />
            {details?.notice_period_type === 'payment_in_lieu' && (
              <DetailsField
                label="Payment in Lieu Amount"
                value={details?.payment_in_lieu_amount ? formatCurrency(details.payment_in_lieu_amount) : '—'}
                fontMonospace
              />
            )}
          </DetailsCard>
        </Col>

        {/* 3. Statement & Comments Card */}
        <Col xl={12}>
          <DetailsCard title="Statement & Comments" titleIcon="solar:document-text-broken">
            <DetailsField label="Reason Details" xl={12} lg={12} md={12} sm={12}>
              {details?.reason_details ? (
                <div style={{ whiteSpace: 'pre-wrap', lineHeight: '1.6' }} className="text-body fs-13">
                  {details.reason_details}
                </div>
              ) : (
                <span className="text-muted fs-12">No detailed reason statement provided.</span>
              )}
            </DetailsField>

            <DetailsField label="Employee Comments" xl={12} lg={12} md={12} sm={12}>
              {details?.employee_comments ? (
                <div style={{ whiteSpace: 'pre-wrap', lineHeight: '1.6' }} className="text-body fs-13">
                  {details.employee_comments}
                </div>
              ) : (
                <span className="text-muted fs-12">No remarks provided.</span>
              )}
            </DetailsField>

            <DetailsField label="Attached Resignation Letter" xl={12} lg={12} md={12} sm={12}>
              {details?.resignation_letter ? (
                <AppButton
                  variant="soft-primary"
                  size="sm"
                  icon="solar:file-download-broken"
                  loading={downloading}
                  disabled={downloading}
                  onClick={() => handleDownloadLetter(details.resignation_letter)}
                >
                  Download Resignation Letter
                </AppButton>
              ) : (
                <span className="text-muted fs-12">No document attached</span>
              )}
            </DetailsField>
          </DetailsCard>
        </Col>
      </Row>

      {/* Edit Modal */}
      <EditResignationModal
        show={editModal.open}
        onHide={editModal.hide}
        record={details}
        onSuccess={loadDetails}
      />

      {/* Global Record History Modals */}
      <ModuleActionModals recordActions={recordActions} />
    </DetailsStateGuard>
  );
}
