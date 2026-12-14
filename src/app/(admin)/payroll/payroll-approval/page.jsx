'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { Alert, Card, CardBody, Col, Row } from 'react-bootstrap';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AppButton,
  IconifyIcon,
  ModuleGuard,
  PageTitle,
  SmartTableSection,
  UniversalSearchableDropdown,
  showToast,
  useFeaturePermissions,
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

  const { loading: permissionsLoading, can } = useFeaturePermissions(PAYROLL_APPROVAL_CONFIG);

  const singleApprovalId = searchParams.get('id');
  const singleViewMode = Boolean(singleApprovalId);

  const [selectedStatus, setSelectedStatus] = useState('');
  const [searchText, setSearchText] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [activeApproval, setActiveApproval] = useState(null);
  const [actionType, setActionType] = useState('approve');
  const [pendingOverride, setPendingOverride] = useState(null);
  const [detailsApprovalId, setDetailsApprovalId] = useState(null);
  const [viewRunId, setViewRunId] = useState(null);

  const actionModal = useModal();
  const overrideModal = useModal();
  const detailsModal = useModal();
  const payrollRunModal = useModal();

  const canLoad = Boolean(can.view && !permissionsLoading);

  const {
    data: allApprovals = [],
    isLoading: listLoading,
    error: listError,
    refetch: refetchList,
  } = useQuery({
    queryKey: ['payroll-approval', 'list'],
    queryFn: payrollApprovalApi.getAll,
    enabled: Boolean(canLoad && !singleViewMode),
    staleTime: 30 * 1000,
  });

  const {
    data: singleApproval = null,
    isLoading: singleLoading,
    isError: singleNotFound,
    refetch: refetchSingle,
  } = useQuery({
    queryKey: ['payroll-approval', 'single', singleApprovalId],
    queryFn: () => payrollApprovalApi.getById(singleApprovalId),
    enabled: Boolean(canLoad && singleViewMode),
    retry: false,
    staleTime: 30 * 1000,
  });

  const filteredApprovals = useMemo(() => {
    if (singleViewMode) {
      return singleApproval ? [singleApproval] : [];
    }

    const q = searchText.trim().toLowerCase();
    return allApprovals
      .filter((item) => {
        const matchesStatus = !selectedStatus || item.status === selectedStatus;
        const matchesSearch =
          !q ||
          item.payroll_run_name?.toLowerCase().includes(q) ||
          item.company_name?.toLowerCase().includes(q) ||
          item.pay_period_name?.toLowerCase().includes(q);
        return matchesStatus && matchesSearch;
      })
      .sort((a, b) => (STATUS_SORT_ORDER[a.status] ?? 2) - (STATUS_SORT_ORDER[b.status] ?? 2));
  }, [singleViewMode, singleApproval, allApprovals, searchText, selectedStatus]);

  const totalRecords = filteredApprovals.length;
  const totalPage = Math.max(1, Math.ceil(totalRecords / pageSize));
  const safePage = Math.min(page, totalPage);
  const pagedApprovals = useMemo(() => {
    if (singleViewMode) return filteredApprovals;
    const start = (safePage - 1) * pageSize;
    return filteredApprovals.slice(start, start + pageSize);
  }, [singleViewMode, filteredApprovals, safePage, pageSize]);

  const pagination = useMemo(
    () => ({
      currentPage: safePage,
      totalPage,
      totalRecords,
      pageSize,
    }),
    [safePage, totalPage, totalRecords, pageSize]
  );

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

  const handleClearFilters = () => {
    setSelectedStatus('');
    setSearchText('');
    setPage(1);
  };

  const { columns, actions } = usePayrollApprovalTableConfig({
    can,
    onViewDetails: handleViewDetails,
    onViewPayrollRun: handleViewPayrollRun,
    onApprove: (row) => handleOpenAction('approve', row),
    onReject: (row) => handleOpenAction('reject', row),
  });

  const hasOverrideAuthority = useMemo(
    () => filteredApprovals.some((item) => item.can_override),
    [filteredApprovals]
  );

  return (
    <ModuleGuard
      featureName={PAYROLL_APPROVAL_CONFIG.featureName}
      requiredAction="view"
      apiError={!singleViewMode ? listError?.message || null : null}
      initLoading={permissionsLoading}
      title="Payroll Approvals"
      subName="Payroll"
      onRetry={singleViewMode ? refetchSingle : refetchList}
    >
      <PageTitle
        title={
          singleViewMode
            ? `Payroll Approval Details - #${singleApprovalId}`
            : 'Payroll Approvals'
        }
        subName="Payroll"
        actions={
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
      />

      {!singleViewMode && (
        <Card className="mb-3">
          <CardBody className="py-2">
            <Row className="g-2 align-items-end">
              <Col md={4}>
                <UniversalSearchableDropdown
                  label="Status"
                  placeholder="All Status"
                  options={APPROVAL_STATUS_OPTIONS}
                  value={selectedStatus}
                  onValueChange={(val) => {
                    setSelectedStatus(val || '');
                    setPage(1);
                  }}
                  isClearable
                />
              </Col>
              <Col md={2}>
                <AppButton
                  variant="outline-secondary"
                  className="w-100"
                  icon="solar:refresh-broken"
                  onClick={handleClearFilters}
                  disabled={!selectedStatus && !searchText}
                >
                  Clear
                </AppButton>
              </Col>
            </Row>

            {hasOverrideAuthority && (
              <Alert variant="info" className="mt-3 mb-0 py-2 small">
                <div className="d-flex align-items-start gap-2">
                  <IconifyIcon icon="solar:shield-star-broken" className="fs-18 mt-1" />
                  <div>
                    <strong>Override Authority Detected:</strong> As a highest-layer approver, you
                    can approve already rejected runs, reject already approved runs, and bypass the
                    sequential approval workflow where flagged with the &quot;Highest Layer&quot;
                    badge.
                  </div>
                </div>
              </Alert>
            )}
          </CardBody>
        </Card>
      )}

      {singleViewMode && singleNotFound && !singleLoading ? (
        <Card>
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
      ) : (
        <SmartTableSection
          title={
            singleViewMode
              ? `Payroll Approval #${singleApprovalId}`
              : 'Payroll Approvals Management'
          }
          titleIcon="solar:checklist-minimalistic-broken"
          data={pagedApprovals}
          columns={columns}
          actions={actions}
          can={can}
          isNavigation={false}
          onRowClick={handleViewDetails}
          tableLoading={singleViewMode ? singleLoading : listLoading}
          pagination={singleViewMode ? undefined : pagination}
          searchText={singleViewMode ? undefined : searchText}
          onSearchChange={
            singleViewMode
              ? undefined
              : (val) => {
                  setSearchText(val);
                  setPage(1);
                }
          }
          searchPlaceholder={PAYROLL_APPROVAL_CONFIG.search.placeholder}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setPage(1);
          }}
          emptyText={
            searchText || selectedStatus
              ? 'No approvals match your search or filter criteria.'
              : 'No payroll approvals found in the system.'
          }
        />
      )}

      <OverrideConfirmModal
        show={overrideModal.visible}
        onHide={() => {
          overrideModal.hide();
          setPendingOverride(null);
        }}
        pendingOverride={pendingOverride}
        onConfirm={handleOverrideConfirmed}
      />

      <ApprovalActionModal
        show={actionModal.visible}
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
        show={detailsModal.visible}
        onHide={() => {
          detailsModal.hide();
          setDetailsApprovalId(null);
        }}
        approvalId={detailsApprovalId}
        onOpenPayrollRun={handleViewPayrollRun}
      />

      <ViewPayrollRunModal
        show={payrollRunModal.visible}
        onHide={() => {
          payrollRunModal.hide();
          setViewRunId(null);
        }}
        payrollRunId={viewRunId}
      />
    </ModuleGuard>
  );
}
