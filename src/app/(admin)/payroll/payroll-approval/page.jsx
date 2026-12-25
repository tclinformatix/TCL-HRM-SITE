'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { Alert, Card, CardBody, Col } from 'react-bootstrap';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  AppButton,
  CrudListPage,
  IconifyIcon,
  UniversalSearchableDropdown,
  showToast,
  useCrudList,
  useModal,
} from '@/core';
import { PAYROLL_APPROVAL_CONFIG } from './config/module.config';
import {
  APPROVAL_STATUS_OPTIONS,
  STATUS_SORT_ORDER,
  isOverrideTransition,
  payrollApprovalApi,
} from './utils/payrollApprovalApi';
import { usePayrollApprovalTableConfig } from './hooks/usePayrollApprovalTableConfig';
import ApprovalActionModal from './modals/ApprovalActionModal';
import ApprovalDetailsModal from './modals/ApprovalDetailsModal';
import OverrideConfirmModal from './modals/OverrideConfirmModal';
import ViewPayrollRunModal from './modals/ViewPayrollRunModal';

export default function PayrollApprovalPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const singleApprovalId = searchParams.get('id');
  const singleViewMode = Boolean(singleApprovalId);

  const [singleNotFoundId, setSingleNotFoundId] = useState(null);
  const singleNotFound = singleViewMode && singleNotFoundId === singleApprovalId;
  const [hasOverrideAuthority, setHasOverrideAuthority] = useState(false);
  const [activeApproval, setActiveApproval] = useState(null);
  const [actionType, setActionType] = useState('approve');
  const [pendingOverride, setPendingOverride] = useState(null);
  const [detailsApprovalId, setDetailsApprovalId] = useState(null);
  const [viewRunId, setViewRunId] = useState(null);

  const actionModal = useModal();
  const overrideModal = useModal();
  const detailsModal = useModal();
  const payrollRunModal = useModal();

  const approvalListApi = useMemo(
    () => ({
      get: async ({ page = 1, page_size = 10, search = '', status = '' } = {}) => {
        if (singleViewMode) {
          try {
            const item = await queryClient.fetchQuery({
              queryKey: ['payroll-approval', 'single', singleApprovalId],
              queryFn: () => payrollApprovalApi.getById(singleApprovalId),
              staleTime: 30 * 1000,
            });
            setSingleNotFoundId(!item ? singleApprovalId : null);
            const list = item ? [item] : [];
            setHasOverrideAuthority(list.some((row) => row.can_override));
            return { results: list, count: list.length, total_pages: 1, current_page: 1 };
          } catch (err) {
            const statusCode = err?.status ?? err?.response?.status;
            if (statusCode === 404 || statusCode === 403) {
              setSingleNotFoundId(singleApprovalId);
              setHasOverrideAuthority(false);
              return { results: [], count: 0, total_pages: 1, current_page: 1 };
            }
            setSingleNotFoundId(null);
            throw err;
          }
        }

        setSingleNotFoundId(null);
        const allApprovals = await queryClient.fetchQuery({
          queryKey: ['payroll-approval', 'list'],
          queryFn: payrollApprovalApi.getAll,
          staleTime: 30 * 1000,
        });
        const q = String(search || '').trim().toLowerCase();
        const filtered = (Array.isArray(allApprovals) ? allApprovals : [])
          .filter((item) => {
            const matchesStatus = !status || item.status === status;
            const matchesSearch =
              !q ||
              item.payroll_run_name?.toLowerCase().includes(q) ||
              item.company_name?.toLowerCase().includes(q) ||
              item.pay_period_name?.toLowerCase().includes(q);
            return matchesStatus && matchesSearch;
          })
          .sort((a, b) => (STATUS_SORT_ORDER[a.status] ?? 2) - (STATUS_SORT_ORDER[b.status] ?? 2));

        setHasOverrideAuthority(filtered.some((item) => item.can_override));

        const totalRecords = filtered.length;
        const totalPage = Math.max(1, Math.ceil(totalRecords / page_size));
        const safePage = Math.min(page, totalPage);
        const start = (safePage - 1) * page_size;
        return {
          results: filtered.slice(start, start + page_size),
          count: totalRecords,
          total_pages: totalPage,
          current_page: safePage,
        };
      },
    }),
    [queryClient, singleViewMode, singleApprovalId]
  );

  const crud = useCrudList(PAYROLL_APPROVAL_CONFIG, approvalListApi, {
    extraFilterKeys: ['status'],
  });
  const { can, filterValues } = crud;

  const actionMutation = useMutation({
    mutationFn: ({ approvalId, action, comment }) =>
      action === 'approve'
        ? payrollApprovalApi.approve(approvalId, comment)
        : payrollApprovalApi.reject(approvalId, comment),
    onSuccess: async (_, variables) => {
      showToast(
        variables.action === 'approve'
          ? 'Payroll request approved successfully.'
          : 'Payroll request rejected successfully.',
        'success'
      );
      actionModal.hide();
      setActiveApproval(null);
      await queryClient.invalidateQueries({ queryKey: ['payroll-approval'] });
      crud.refetch();
    },
  });

  const handleOpenAction = useCallback(
    (action, approval) => {
      if (action === 'approve' && !can.approve) {
        showToast('You do not have permission to approve payroll requests.', 'warning');
        return;
      }
      if (action === 'reject' && !can.reject) {
        showToast('You do not have permission to reject payroll requests.', 'warning');
        return;
      }

      if (isOverrideTransition(action, approval)) {
        setPendingOverride({
          action,
          approval,
          isApproveOverride: action === 'approve' && approval.status === 'Rejected',
          isRejectOverride: action === 'reject' && approval.status === 'Approved',
        });
        overrideModal.show();
        return;
      }

      setActionType(action);
      setActiveApproval(approval);
      actionModal.show();
    },
    [can.approve, can.reject, overrideModal, actionModal]
  );

  const handleOverrideConfirmed = useCallback(() => {
    if (!pendingOverride) return;
    overrideModal.hide();
    setActionType(pendingOverride.action);
    setActiveApproval(pendingOverride.approval);
    setPendingOverride(null);
    actionModal.show();
  }, [pendingOverride, overrideModal, actionModal]);

  const handleViewDetails = useCallback(
    (row) => {
      if (!row?.id) return;
      setDetailsApprovalId(row.id);
      detailsModal.show();
    },
    [detailsModal]
  );

  const handleViewPayrollRun = useCallback(
    (row) => {
      if (!row?.payroll_run) return;
      detailsModal.hide();
      setViewRunId(row.payroll_run);
      payrollRunModal.show();
    },
    [detailsModal, payrollRunModal]
  );

  const handleSeeAll = useCallback(() => {
    router.push('/payroll/payroll-approval');
  }, [router]);

  const { columns, actions } = usePayrollApprovalTableConfig({
    can,
    onViewDetails: handleViewDetails,
    onViewPayrollRun: handleViewPayrollRun,
    onApprove: (row) => handleOpenAction('approve', row),
    onReject: (row) => handleOpenAction('reject', row),
  });

  const selectedStatus = filterValues?.status || '';

  return (
    <CrudListPage
      config={PAYROLL_APPROVAL_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      title={
        singleViewMode ? `Payroll Approval Details - #${singleApprovalId}` : 'Payroll Approvals'
      }
      tableTitle={
        singleViewMode
          ? `Payroll Approval #${singleApprovalId}`
          : 'Payroll Approvals Management'
      }
      titleIcon="solar:checklist-minimalistic-broken"
      isNavigation={false}
      onView={handleViewDetails}
      onRowClick={!singleNotFound ? handleViewDetails : null}
      canCreate={false}
      canExport={false}
      viewportLocked={false}
      extraActions={
        singleViewMode ? (
          <AppButton
            variant="primary"
            size="sm"
            icon="solar:list-check-broken"
            onClick={handleSeeAll}
          >
            See All Approvals
          </AppButton>
        ) : null
      }
      extraFilters={
        !singleViewMode ? (
          <Col md={4}>
            <UniversalSearchableDropdown
              label="Status"
              placeholder="All Status"
              options={APPROVAL_STATUS_OPTIONS}
              value={selectedStatus}
              onValueChange={(val) => crud.handleFilterChange('status', val || '')}
              isClearable
            />
          </Col>
        ) : null
      }
      beforeTable={
        <>
          {!singleViewMode && hasOverrideAuthority && (
            <Alert variant="info" className="mb-3 py-2 small">
              <div className="d-flex align-items-start gap-2">
                <IconifyIcon icon="solar:shield-star-broken" className="fs-18 mt-1" />
                <div>
                  <strong>Override Authority Detected:</strong> As a highest-layer approver, you can
                  approve already rejected runs, reject already approved runs, and bypass the
                  sequential approval workflow where flagged with the &quot;Highest Layer&quot;
                  badge.
                </div>
              </div>
            </Alert>
          )}
          {singleViewMode && singleNotFound && !crud.tableLoading && (
            <Card className="mb-3">
              <CardBody className="text-center py-5">
                <IconifyIcon icon="solar:file-remove-broken" className="fs-48 text-danger mb-3" />
                <h5 className="text-danger">404 - Approval Not Found</h5>
                <p className="text-muted mb-3">
                  The payroll approval with ID #{singleApprovalId} does not exist or you do not have
                  permission to view it.
                </p>
                <AppButton
                  variant="primary"
                  icon="solar:list-check-broken"
                  onClick={handleSeeAll}
                >
                  View All Approvals
                </AppButton>
              </CardBody>
            </Card>
          )}
        </>
      }
      emptyText={
        crud.searchText || selectedStatus
          ? 'No approvals match your search or filter criteria.'
          : 'No payroll approvals found in the system.'
      }
    >
      <OverrideConfirmModal
        show={overrideModal.open}
        onHide={() => {
          overrideModal.hide();
          setPendingOverride(null);
        }}
        pendingOverride={pendingOverride}
        onConfirm={handleOverrideConfirmed}
      />

      <ApprovalActionModal
        show={actionModal.open}
        onHide={() => {
          actionModal.hide();
          setActiveApproval(null);
        }}
        action={actionType}
        approval={activeApproval}
        onSubmit={(payload) => actionMutation.mutateAsync(payload)}
        submitting={actionMutation.isPending}
      />

      <ApprovalDetailsModal
        show={detailsModal.open}
        onHide={() => {
          detailsModal.hide();
          setDetailsApprovalId(null);
        }}
        approvalId={detailsApprovalId}
        onOpenPayrollRun={handleViewPayrollRun}
      />

      <ViewPayrollRunModal
        show={payrollRunModal.open}
        onHide={() => {
          payrollRunModal.hide();
          setViewRunId(null);
        }}
        payrollRunId={viewRunId}
      />
    </CrudListPage>
  );
}
