'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Row, Col, Card, Form, Spinner } from 'react-bootstrap';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ActionConfirmModal,
  AppButton,
  AppModal,
  CardTabs,
  DetailsCard,
  DetailsPageHeader,
  IconifyIcon,
  ModuleGuard,
  PageTitle,
  showToast,
  useFeaturePermissions,
  useModal,
  useTabState,
} from '@/core';
import PayrollVouchersCard from '@/components/accounting/PayrollVouchersCard';
import BankAdvicesCard from '@/components/accounting/BankAdvicesCard';
import PayrollDocumentTrace from '@/components/accounting/PayrollDocumentTrace';
import TableView from '@/components/table/TableView';
import TableSearch from '@/components/table/TableSearch';
import useActionConfirm from '@/hooks/useActionConfirm';
import usePayrollDisbursementPermissions from '@/hooks/usePayrollDisbursementPermissions';
import PayrollSyncIssuesBanner from '@/components/payroll/PayrollSyncIssuesBanner';
import PayrollCalculationSkipsBanner from '@/components/payroll/PayrollCalculationSkipsBanner';
import EmergencyRecordsBanner from '@/components/payroll/EmergencyRecordsBanner';
import { useLayoutContext } from '@/context/useLayoutContext';
import { formatCurrency } from '@/utils/numberFormatter';
import bankAdviceApi from '@/utils/bankAdviceApi';
import { payrollPaymentSources } from '@/utils/paymentSourceApi';

import { PAYROLL_RUN_MANAGEMENT_CONFIG } from '../config/module.config';
import { payrollRunApi } from '../utils/payrollRunApi';
import RunLifecycleStepper from '../components/RunLifecycleStepper';
import { DisbursementCard, PayFlowCard, StatCard } from '../components/RunSummaryCards';
import MoneyInsightsCard from '../components/MoneyInsightsCard';
import RunProfileCard from '../components/RunProfileCard';
import CostCenterAssignmentAlert from '../components/CostCenterAssignmentAlert';
import AssignCostCentersModal from '../modals/AssignCostCentersModal';
import { CalculateModal } from '../modals/CalculateModal';
import GenerateBankAdviceModal from '../modals/GenerateBankAdviceModal';
import { EditPayrollRunModal } from '../modals/EditPayrollRunModal';
import { ExportPayrollDataModal } from '../modals/ExportPayrollDataModal';
import { useDetailsTableConfig } from '../hooks/useDetailsTableConfig';

const DETAILS_ACTIONS = [
  'view',
  'create',
  'update',
  'delete',
  'audit-view',
  'audit-view-model',
  'approve',
  'reject',
  'export',
  'excel_export',
  'export-system-generated',
  'mark-as-pay',
];

export default function PayrollRunDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const requestId = params?.id;
  const companyIdParam = searchParams.get('company') || searchParams.get('company_id') || '';

  const { theme } = useLayoutContext();
  const isDark = theme === 'dark';

  const { loading: permissionsLoading, can } = useFeaturePermissions(
    PAYROLL_RUN_MANAGEMENT_CONFIG,
    DETAILS_ACTIONS
  );
  const { can: disbursementCan } = usePayrollDisbursementPermissions();

  const [actionLoading, setActionLoading] = useState(false);
  const [isRecalculate, setIsRecalculate] = useState(false);
  const [calculationNotices, setCalculationNotices] = useState([]);
  const [finalizeLoading, setFinalizeLoading] = useState(false);
  const [exportFormat, setExportFormat] = useState('pdf');
  const [editLoading, setEditLoading] = useState(false);
  const [retryingVouchers, setRetryingVouchers] = useState(false);

  const [activeTab, setActiveTab] = useTabState('tab', 'overview', {
    validTabs: ['overview', 'accounting', 'advices', 'exceptions'],
  });
  const tabsRef = useRef(null);
  const openTab = useCallback(
    (key) => {
      setActiveTab(key);
      requestAnimationFrame(() =>
        tabsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      );
    },
    [setActiveTab]
  );

  const [rebateSearch, setRebateSearch] = useState('');
  const [loanSearch, setLoanSearch] = useState('');
  const [locationSearchQuery, setLocationSearchQuery] = useState('');

  const calculateModal = useModal();
  const editModal = useModal();
  const exportModal = useModal();
  const locationsModal = useModal();
  const bankAdviceModal = useModal();
  const assignCostCentersModal = useModal();
  const { triggerConfirm, confirmModalProps } = useActionConfirm();

  // Primary Run Detail Query (polls automatically every 3s while PROCESSING)
  const {
    data: details = null,
    isLoading: detailsLoading,
    error: detailsError,
    refetch: refetchDetails,
  } = useQuery({
    queryKey: ['payroll-run-management', 'detail', requestId],
    queryFn: () => payrollRunApi.getDetail(requestId),
    enabled: Boolean(requestId && can.view && !permissionsLoading),
    refetchInterval: (query) =>
      query.state.data?.status?.toUpperCase() === 'PROCESSING' ? 3000 : false,
    staleTime: 15 * 1000,
  });

  const companyId = companyIdParam || (details?.company ? String(details.company) : '');
  const runStatus = details?.status?.toUpperCase();
  const isCalculating = runStatus === 'PROCESSING';
  const needsCoverage = runStatus === 'CALCULATED' || runStatus === 'FINALIZED';

  // Supporting Queries (non-blocking — failures gracefully fall back so the run always renders)
  const {
    data: vouchers = null,
    isLoading: vouchersLoading,
    refetch: refetchVouchers,
  } = useQuery({
    queryKey: ['payroll-run-management', 'vouchers', requestId],
    queryFn: () => payrollRunApi.getErpVouchers(requestId).catch(() => null),
    enabled: Boolean(requestId && can.view && !permissionsLoading),
    staleTime: 20 * 1000,
  });

  const {
    data: advices = [],
    isLoading: advicesLoading,
    refetch: refetchAdvices,
  } = useQuery({
    queryKey: ['payroll-run-management', 'advices', requestId],
    queryFn: async () => {
      try {
        const data = await bankAdviceApi.list({ payroll_run_id: requestId });
        return Array.isArray(data) ? data : [];
      } catch {
        return [];
      }
    },
    enabled: Boolean(requestId && can.view && !permissionsLoading),
    staleTime: 20 * 1000,
  });

  const { data: erpReadiness = null } = useQuery({
    queryKey: ['payroll-run-management', 'erp-readiness', companyId],
    queryFn: () => payrollPaymentSources.configStatus(companyId).catch(() => null),
    enabled: Boolean(companyId && can.view && !permissionsLoading),
    staleTime: 60 * 1000,
  });

  const {
    data: coverage = null,
    isLoading: coverageLoading,
    refetch: refetchCoverage,
  } = useQuery({
    queryKey: ['payroll-run-management', 'coverage', requestId],
    queryFn: () => payrollRunApi.getCostCenterCoverage(requestId).catch(() => null),
    enabled: Boolean(requestId && needsCoverage && can.view),
    staleTime: 20 * 1000,
  });

  const unassignedForRun = useMemo(() => coverage?.unassigned_employees || [], [coverage]);
  const skipLoansList = useMemo(
    () => details?.skip_loan_for_employees || details?.skip_loans_for_employees || [],
    [details]
  );

  const { rebateColumns, loanColumns } = useDetailsTableConfig();

  const locationsList = useMemo(() => {
    if (Array.isArray(details?.locations)) {
      return details.locations.map((l) => l.name || l.location_name).filter(Boolean);
    }
    if (typeof details?.location_names === 'string') {
      return details.location_names
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }
    return [];
  }, [details]);

  const filteredLocationsInModal = useMemo(() => {
    const query = locationSearchQuery.trim().toLowerCase();
    if (!query) return locationsList;
    return locationsList.filter((loc) => loc.toLowerCase().includes(query));
  }, [locationsList, locationSearchQuery]);

  const filteredRebateEmployees = useMemo(() => {
    const query = rebateSearch.trim().toLowerCase();
    const list = details?.apply_rebate_for_employees || [];
    if (!query) return list;
    return list.filter(
      (emp) =>
        (emp.employee_id && emp.employee_id.toLowerCase().includes(query)) ||
        (emp.name && emp.name.toLowerCase().includes(query))
    );
  }, [details?.apply_rebate_for_employees, rebateSearch]);

  const filteredSkipLoanEmployees = useMemo(() => {
    const query = loanSearch.trim().toLowerCase();
    if (!query) return skipLoansList;
    return skipLoansList.filter(
      (emp) =>
        (emp.employee_id && emp.employee_id.toLowerCase().includes(query)) ||
        (emp.name && emp.name.toLowerCase().includes(query))
    );
  }, [skipLoansList, loanSearch]);

  const handleRetryVouchers = useCallback(async () => {
    if (!requestId) return;
    setRetryingVouchers(true);
    try {
      const result = await payrollRunApi.retryErpVouchers(requestId);
      showToast(
        result?.message || 'Voucher posting queued.',
        result?.queued?.length ? 'success' : 'warning'
      );
      await refetchVouchers();
    } catch (err) {
      showToast(err?.message || 'Could not retry the voucher posting.', 'danger');
    } finally {
      setRetryingVouchers(false);
    }
  }, [requestId, refetchVouchers]);

  const handleWorkflowSuccess = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ['payroll-run-management'] });
    await Promise.all([refetchDetails(), refetchVouchers(), refetchAdvices()]);
  }, [queryClient, refetchDetails, refetchVouchers, refetchAdvices]);

  const fallbackUrl = `/payroll/payroll-run-management?company_id=${companyId}`;

  const handleDeleteSuccess = async () => {
    showToast('Payroll run deleted successfully.', 'success');
    await queryClient.invalidateQueries({ queryKey: ['payroll-run-management'] });
    router.push(fallbackUrl);
  };

  const handleEditSubmit = async (data) => {
    setEditLoading(true);
    try {
      await payrollRunApi.update(requestId, data);
      showToast('Payroll run updated successfully.', 'success');
      editModal.hide();
      await queryClient.invalidateQueries({ queryKey: ['payroll-run-management'] });
      await refetchDetails();
    } catch (err) {
      showToast(err?.message || 'Failed to update payroll run.', 'danger');
    } finally {
      setEditLoading(false);
    }
  };

  const handleRunCalculation = async (config) => {
    setActionLoading(true);
    try {
      const payload = {
        ...config,
        employee_ids: details?.employee_ids || [],
        apply_rebate_for_employees: config.apply_rebate_for_employees || [],
        skip_loan_for_employees: config.skip_loans_for_employees || [],
        skip_loans_for_employees: config.skip_loans_for_employees || [],
      };
      const res = await payrollRunApi.calculate(requestId, payload);

      const skipped = res?.calculation_errors || [];
      const notices = res?.calculation_warnings || [];
      if (skipped.length > 0 || notices.length > 0) {
        setCalculationNotices(notices);
        const parts = [];
        if (skipped.length > 0) parts.push(`${skipped.length} employee(s) were skipped`);
        if (notices.length > 0) parts.push(`${notices.length} thing(s) need a look`);
        showToast(
          `${isRecalculate ? 'Recalculation' : 'Calculation'} completed, but ${parts.join(' and ')}.`,
          'warning'
        );
        calculateModal.hide();
        await refetchDetails();
        return;
      }

      setCalculationNotices([]);
      showToast(
        `${isRecalculate ? 'Recalculation' : 'Calculation'} initiated successfully.`,
        'success'
      );
      calculateModal.hide();
      await queryClient.invalidateQueries({ queryKey: ['payroll-run-management'] });
      router.push(`/payroll/payroll-run-management/${requestId}/records?company_id=${companyId}`);
    } catch (err) {
      showToast(err?.message || 'Failed to run calculation.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const handleFinalize = () => {
    triggerConfirm({
      actionName: 'Finalize',
      variant: 'success',
      message:
        'Are you sure you want to finalize this payroll run? This action cannot be undone.',
      onConfirm: async () => {
        setFinalizeLoading(true);
        try {
          await payrollRunApi.finalize(requestId);
          showToast('Payroll run finalized successfully.', 'success');
          await queryClient.invalidateQueries({ queryKey: ['payroll-run-management'] });
          await refetchDetails();
        } catch (err) {
          showToast(err?.message || 'Failed to finalize payroll run.', 'danger');
          refetchCoverage();
        } finally {
          setFinalizeLoading(false);
        }
      },
    });
  };

  const goToDisbursement = () => {
    router.push(`/payroll/payroll-disbursement/${requestId}?company_id=${companyId}`);
  };

  const handleGenerateAdvice = () => bankAdviceModal.show();

  const standaloneActions = (
    <>
      {details?.can_view_payroll_records && (
        <AppButton
          variant="soft-secondary"
          size="sm"
          onClick={() =>
            router.push(
              `/payroll/payroll-run-management/${requestId}/records?company_id=${companyId}`
            )
          }
          icon="solar:database-broken"
          disabled={isCalculating || actionLoading}
          loadOnClick={true}
        >
          Payroll Record
        </AppButton>
      )}

      {details?.can_calculate && (
        <AppButton
          variant="soft-primary"
          size="sm"
          onClick={() => {
            setIsRecalculate(false);
            calculateModal.show();
          }}
          icon="solar:play-broken"
          disabled={isCalculating || actionLoading}
        >
          Calculate
        </AppButton>
      )}

      {details?.can_recalculate && (
        <AppButton
          variant="soft-warning"
          size="sm"
          onClick={() => {
            setIsRecalculate(true);
            calculateModal.show();
          }}
          icon="solar:refresh-broken"
          disabled={isCalculating || actionLoading}
        >
          Recalculate
        </AppButton>
      )}
    </>
  );

  const extraActions = (
    <>
      {details?.can_finalize && (
        <AppButton
          variant="soft-success"
          size="sm"
          onClick={handleFinalize}
          icon="solar:check-circle-broken"
          loading={finalizeLoading}
          disabled={isCalculating || actionLoading}
        >
          Finalize
        </AppButton>
      )}
    </>
  );

  const disbursementBlockers = erpReadiness?.disbursement_blockers || [];
  const cannotDisburse = erpReadiness?.disbursement_ready === false;

  const postActions =
    details?.can_mark_as_paid && (can.markAsPay || disbursementCan.markAsPay) ? (
      <AppButton
        variant="primary"
        size="sm"
        onClick={goToDisbursement}
        icon="solar:dollar-minimalistic-broken"
        disabled={isCalculating || actionLoading || cannotDisburse}
        title={
          cannotDisburse
            ? `Payroll cannot be disbursed for this company. ${disbursementBlockers.join(' ')}`
            : undefined
        }
      >
        Disburse
      </AppButton>
    ) : null;

  const netPay = isCalculating ? 0 : parseFloat(details?.total_net_pay) || 0;
  const deductions = isCalculating ? 0 : parseFloat(details?.total_deductions) || 0;
  const grossPay = isCalculating ? 0 : parseFloat(details?.total_gross_pay) || 0;
  const totalPaidAmount = isCalculating
    ? 0
    : parseFloat(details?.total_paid?.total_paid_amount) || 0;
  const totalPaidCount = isCalculating ? 0 : details?.total_paid?.total_paid_count || 0;
  const totalUnpaidAmount = isCalculating
    ? 0
    : parseFloat(details?.total_unpaid?.total_unpaid_amount) || 0;
  const partialCount = isCalculating ? 0 : details?.total_paid?.partially_paid_count || 0;
  const heldCount = isCalculating ? 0 : details?.total_unpaid?.held_count || 0;
  const heldAmount = isCalculating ? 0 : parseFloat(details?.total_unpaid?.held_amount) || 0;
  const inDisbursement = ['APPROVED', 'PAID'].includes(
    String(details?.status || '').toUpperCase()
  );

  const voucherSummary = (() => {
    const raised = (vouchers?.accrual ? 1 : 0) + (vouchers?.disbursements?.length || 0);
    if (vouchers?.has_failure) {
      return {
        value: 'Failed',
        variant: 'danger',
        icon: 'solar:danger-triangle-broken',
        sub: 'a posting was rejected by ERP',
      };
    }
    if (!raised) {
      return {
        value: 'None',
        variant: 'secondary',
        icon: 'solar:document-broken',
        sub: 'accrual posts on approval',
      };
    }
    if (vouchers?.awaiting_posting_count > 0) {
      return {
        value: `${vouchers.awaiting_posting_count} pending`,
        variant: 'warning',
        icon: 'solar:clock-circle-broken',
        sub: `${formatCurrency(vouchers.total_awaiting_posting)} not yet posted`,
      };
    }
    return {
      value: `${raised} posted`,
      variant: 'success',
      icon: 'solar:check-circle-broken',
      sub: formatCurrency(vouchers?.total_posted),
    };
  })();

  return (
    <ModuleGuard
      config={PAYROLL_RUN_MANAGEMENT_CONFIG}
      can={can}
      loading={permissionsLoading || detailsLoading}
      apiError={detailsError}
    >
      <PageTitle title="Payroll Run Details" />

      {isCalculating && (
        <div
          className="alert alert-warning d-flex align-items-center gap-2.5 mb-3 py-2 px-3 border border-warning border-opacity-25 rounded shadow-sm"
          role="alert"
        >
          <Spinner animation="border" size="sm" variant="warning" className="flex-shrink-0" />
          <div className="fs-13 text-warning-emphasis">
            <strong>Calculation in Progress:</strong> The payroll is currently being calculated.
            Action buttons are disabled and financial values are cleared.
          </div>
        </div>
      )}

      <DetailsPageHeader
        record={{
          ...details,
          id: details?.id,
        }}
        title={details?.run_name || 'Payroll Run'}
        can={{
          ...can,
          export: can?.export && !!details?.can_view_payroll_records,
          excel_export: can?.excel_export && !!details?.can_view_payroll_records,
        }}
        api={payrollRunApi}
        modelName="Payroll Run"
        isHrm={true}
        fallbackUrl={fallbackUrl}
        onDeleteSuccess={handleDeleteSuccess}
        onWorkflowSuccess={handleWorkflowSuccess}
        onSignatorySuccess={handleWorkflowSuccess}
        historyFetchData={() => payrollRunApi.getHistory(requestId)}
        historyModelName={`Payroll Run #${details?.id}`}
        standaloneActions={standaloneActions}
        extraActions={extraActions}
        postActions={postActions}
        subTitle={
          details ? `Company: ${details.company_name} | Pay Period: ${details.pay_period_name}` : ''
        }
        setIsEditing={editModal.show}
        onExportPdf={() => {
          setExportFormat('pdf');
          exportModal.show();
        }}
        onExportExcel={() => {
          setExportFormat('excel');
          exportModal.show();
        }}
      />

      {needsCoverage && (
        <CostCenterAssignmentAlert
          scope="run"
          loading={coverageLoading && !coverage}
          unassignedCount={unassignedForRun.length}
          employees={unassignedForRun}
          onAssignClick={assignCostCentersModal.show}
          canAssign={unassignedForRun.some((emp) => emp.reason !== 'EMPLOYEE_NOT_SYNCED')}
        />
      )}
      <AssignCostCentersModal
        show={assignCostCentersModal.open}
        onHide={assignCostCentersModal.hide}
        companyReferenceId={companyId}
        extraEmployees={unassignedForRun}
        onAssigned={refetchCoverage}
      />

      {cannotDisburse && details?.can_mark_as_paid && (
        <div className="alert alert-warning d-flex align-items-start gap-2 mb-3" role="alert">
          <IconifyIcon icon="mdi:alert-outline" className="fs-4 flex-shrink-0" />
          <div className="flex-grow-1">
            <div className="fw-semibold mb-1">
              This company is not ready for payroll disbursement.
            </div>
            <ul className="mb-0 ps-3 small">
              {disbursementBlockers.map((blocker) => (
                <li key={blocker}>{blocker}</li>
              ))}
            </ul>
            <div className="small mt-2">
              Fix it under Accounting &gt; Payroll Accounting Configuration. Approving and accruing
              this run is unaffected — only paying it is blocked.
            </div>
          </div>
        </div>
      )}

      <PayrollCalculationSkipsBanner
        payrollRunId={details?.id}
        refreshKey={`${details?.status}-${details?.updated_at}-${details?.calculation_completed_at}`}
      />

      {calculationNotices.length > 0 && (
        <div className="alert alert-warning d-flex align-items-start gap-2 mb-3" role="alert">
          <IconifyIcon icon="mdi:information-outline" className="fs-4 flex-shrink-0" />
          <div className="flex-grow-1">
            <div className="fw-semibold mb-1">
              Everyone was calculated, but check this before you approve
            </div>
            <ul className="mb-2 ps-3 small">
              {calculationNotices.map((notice, index) => (
                <li key={index}>{notice}</li>
              ))}
            </ul>
            <AppButton
              size="sm"
              variant="outline-secondary"
              onClick={() => setCalculationNotices([])}
            >
              Dismiss
            </AppButton>
          </div>
        </div>
      )}

      <PayrollSyncIssuesBanner
        payrollRunId={details?.id}
        runStatus={details?.status}
        canRecalculate={Boolean(details?.can_recalculate)}
        onRecalculated={() => refetchDetails()}
        refreshKey={`${details?.status}-${details?.updated_at}`}
      />
      <EmergencyRecordsBanner
        payrollRunId={details?.id}
        refreshKey={`${details?.status}-${details?.updated_at}`}
      />

      <div className="mb-3">
        <RunLifecycleStepper run={details} />
      </div>

      {details?.can_view_payroll_records && (
        <>
          <Row className="g-3 mb-3">
            <Col xl={7}>
              <PayFlowCard
                gross={grossPay}
                deductions={deductions}
                net={netPay}
                employees={details?.total_employees}
              />
            </Col>
            <Col xl={5}>
              <DisbursementCard
                isDark={isDark}
                active={inDisbursement && !isCalculating}
                net={netPay}
                paid={totalPaidAmount}
                outstanding={totalUnpaidAmount}
                held={heldAmount}
                heldCount={heldCount}
                paidCount={totalPaidCount}
                partialCount={partialCount}
                employees={details?.total_employees}
                onOpen={can.markAsPay || disbursementCan.view ? goToDisbursement : null}
                openLabel={details?.can_mark_as_paid ? 'Go to Disbursement' : 'View Payments'}
                onOpenHolds={goToDisbursement}
              />
            </Col>
          </Row>

          <Row className="g-3 mb-3">
            <Col xs={12} sm={6} xl={3}>
              <StatCard
                label="Locations"
                value={locationsList.length || '—'}
                icon="solar:map-point-broken"
                variant="info"
                sub={locationsList.slice(0, 2).join(', ') || 'none assigned'}
                title={locationsList.join(', ')}
                onClick={locationsList.length > 2 ? locationsModal.show : undefined}
                actionLabel="All"
              />
            </Col>
            <Col xs={12} sm={6} xl={3}>
              <StatCard
                label="Headcount"
                value={details?.total_employees ?? '—'}
                icon="solar:users-group-rounded-broken"
                variant="secondary"
                sub={details?.pay_period_name || ''}
              />
            </Col>
            <Col xs={12} sm={6} xl={3}>
              <StatCard
                label="Vouchers"
                value={voucherSummary.value}
                icon={voucherSummary.icon}
                variant={voucherSummary.variant}
                sub={voucherSummary.sub}
                onClick={() => openTab('accounting')}
                actionLabel="Accounting"
                title="Open the Accounting tab"
              />
            </Col>
            <Col xs={12} sm={6} xl={3}>
              <StatCard
                label="Bank Advices"
                value={advices.length || '—'}
                icon="solar:letter-broken"
                variant={advices.length ? 'primary' : 'secondary'}
                sub={
                  advices.length
                    ? `${advices.filter((a) => a.status === 'DISBURSED').length} disbursed · ${advices.filter((a) => a.status === 'ISSUED').length} issued`
                    : 'none raised'
                }
                onClick={() => openTab('advices')}
                actionLabel="Advices"
                title="Open the Bank Advices tab"
              />
            </Col>
          </Row>
        </>
      )}

      <Card className="mb-3" ref={tabsRef} style={{ scrollMarginTop: 80 }}>
        <CardTabs
          activeKey={activeTab}
          onSelect={setActiveTab}
          tabs={[
            { eventKey: 'overview', label: 'Overview', icon: 'solar:widget-5-broken' },
            {
              eventKey: 'accounting',
              label: 'Accounting',
              icon: 'solar:document-text-broken',
              badge:
                (vouchers?.accrual ? 1 : 0) + (vouchers?.disbursements?.length || 0) || undefined,
            },
            {
              eventKey: 'advices',
              label: 'Bank Advices',
              icon: 'solar:letter-broken',
              badge: advices.length || undefined,
            },
            {
              eventKey: 'exceptions',
              label: 'Employees & Exceptions',
              icon: 'solar:users-group-rounded-broken',
            },
          ]}
        />
        <Card.Body>
          {activeTab === 'overview' && (
            <Row className="g-3">
              <Col lg={details?.can_view_payroll_records ? 7 : 12}>
                <RunProfileCard
                  details={details}
                  locations={locationsList}
                  onShowLocations={locationsModal.show}
                />
              </Col>
              {details?.can_view_payroll_records && (
                <Col lg={5}>
                  <MoneyInsightsCard
                    isDark={isDark}
                    gross={grossPay}
                    net={netPay}
                    paid={totalPaidAmount}
                    paidCount={totalPaidCount}
                    employees={details?.total_employees || 0}
                    inDisbursement={inDisbursement}
                    insights={isCalculating ? null : details?.insights}
                  />
                </Col>
              )}
            </Row>
          )}

          {activeTab === 'accounting' && (
            <>
              <Row className="g-3">
                <Col md={12}>
                  <PayrollVouchersCard
                    data={vouchers}
                    companyId={companyId}
                    loading={vouchersLoading}
                    onRetry={handleRetryVouchers}
                    retrying={retryingVouchers}
                  />
                </Col>
              </Row>

              <Row className="g-3 mt-1">
                <Col md={12}>
                  <PayrollDocumentTrace
                    vouchers={vouchers}
                    advices={advices}
                    companyId={companyId}
                    payrollRun={details}
                    loading={vouchersLoading || advicesLoading}
                  />
                </Col>
              </Row>
            </>
          )}

          {activeTab === 'advices' && (
            <Row className="g-3">
              <Col md={12}>
                <BankAdvicesCard
                  advices={advices}
                  companyId={companyId}
                  loading={advicesLoading}
                  onGenerate={details?.can_mark_as_paid ? handleGenerateAdvice : null}
                />
              </Col>
            </Row>
          )}

          {activeTab === 'exceptions' && (
            <Row className="g-3">
              <Col md={6} sm={12}>
                <DetailsCard title="Apply Rebate for Employees">
                  {details?.apply_rebate_for_employees?.length > 0 && (
                    <div className="mb-2">
                      <TableSearch
                        placeholder="Search by ID or name..."
                        value={rebateSearch}
                        onChange={setRebateSearch}
                        width="100%"
                        disabled={isCalculating}
                      />
                    </div>
                  )}
                  <div className="w-100 overflow-auto" style={{ maxHeight: '300px' }}>
                    <TableView
                      data={isCalculating ? [] : filteredRebateEmployees}
                      columns={rebateColumns}
                      showSerial={true}
                      striped={true}
                      bordered={true}
                      onRowClick={(row) => router.push(`/employees/${row.employee_id}`)}
                      emptyText={
                        isCalculating
                          ? 'Payroll is currently being calculated.'
                          : details?.apply_rebate_for_employees?.length > 0
                            ? 'No matching employees found.'
                            : 'No employees selected for rebate.'
                      }
                    />
                  </div>
                </DetailsCard>
              </Col>

              <Col md={6} sm={12}>
                <DetailsCard title="Skip Loans for Employees">
                  {skipLoansList.length > 0 && (
                    <div className="mb-2">
                      <TableSearch
                        placeholder="Search by ID or name..."
                        value={loanSearch}
                        onChange={setLoanSearch}
                        width="100%"
                        disabled={isCalculating}
                      />
                    </div>
                  )}
                  <div className="w-100 overflow-auto" style={{ maxHeight: '300px' }}>
                    <TableView
                      data={isCalculating ? [] : filteredSkipLoanEmployees}
                      columns={loanColumns}
                      showSerial={true}
                      striped={true}
                      bordered={true}
                      onRowClick={(row) => router.push(`/employees/${row.employee_id}`)}
                      emptyText={
                        isCalculating
                          ? 'Payroll is currently being calculated.'
                          : skipLoansList.length > 0
                            ? 'No matching employees found.'
                            : 'No employees skipped for loans.'
                      }
                    />
                  </div>
                </DetailsCard>
              </Col>
            </Row>
          )}
        </Card.Body>
      </Card>

      <CalculateModal
        show={calculateModal.open}
        onHide={calculateModal.hide}
        onSubmit={handleRunCalculation}
        initialData={details}
        submitting={actionLoading}
      />

      <GenerateBankAdviceModal
        show={bankAdviceModal.open}
        onHide={bankAdviceModal.hide}
        payrollRun={{ id: requestId, company: companyId }}
        onGenerated={refetchAdvices}
      />

      <ExportPayrollDataModal
        show={exportModal.open}
        onHide={exportModal.hide}
        initialData={details}
        exportFormat={exportFormat}
        canSystemGenerated={can?.exportSystemGenerated}
      />

      <EditPayrollRunModal
        show={editModal.open}
        onHide={editModal.hide}
        onSubmit={handleEditSubmit}
        initialData={details}
        submitting={editLoading}
      />

      <AppModal
        show={locationsModal.open}
        onHide={() => {
          locationsModal.hide();
          setLocationSearchQuery('');
        }}
        title="Locations Covered"
        showSubmit={false}
        cancelLabel="Close"
        size="md"
      >
        <div className="d-flex flex-column gap-3">
          {locationsList.length > 5 && (
            <div className="mb-2">
              <Form.Control
                type="text"
                placeholder="Search locations..."
                value={locationSearchQuery}
                onChange={(e) => setLocationSearchQuery(e.target.value)}
                className="bg-body-tertiary border-0"
                style={{ borderRadius: '8px' }}
              />
            </div>
          )}

          <div
            className="overflow-auto pe-1"
            style={{ maxHeight: '350px', display: 'flex', flexDirection: 'column', gap: '8px' }}
          >
            {filteredLocationsInModal.length === 0 ? (
              <div className="text-center text-muted py-4">No locations match your search.</div>
            ) : (
              filteredLocationsInModal.map((loc, idx) => (
                <div
                  key={idx}
                  className="d-flex align-items-center gap-2.5 p-2.5 rounded border bg-body-tertiary"
                >
                  <div
                    className="d-flex align-items-center justify-content-center rounded-circle"
                    style={{
                      width: '28px',
                      height: '28px',
                      backgroundColor: 'rgba(59, 130, 246, 0.1)',
                      color: '#3b82f6',
                    }}
                  >
                    <IconifyIcon icon="solar:map-point-broken" width="16" />
                  </div>
                  <span className="fw-semibold text-body fs-13">{loc}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </AppModal>

      <ActionConfirmModal {...confirmModalProps} />
    </ModuleGuard>
  );
}
