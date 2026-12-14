'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AppButton,
  CrudListPage,
  formatCurrency,
  guideAnchor,
  IconifyIcon,
  makeSelectionColumn,
  showToast,
  useCrudList,
  useModal,
  useRowSelection,
  useUrlFilter,
} from '@/core';
import useModulePermissions from '@/hooks/useModulePermissions';
import DisburseModal from '@/components/accounting/DisburseModal';
import PayrollDisbursementModal from '@/components/payroll/PayrollDisbursementModal';
import usePayrollDisbursementPermissions from '@/hooks/usePayrollDisbursementPermissions';
import { advancePaymentSources } from '@/utils/paymentSourceApi';
import { bankAdviceApi } from '@/utils/bankAdviceApi';
import { payrollDisbursementApi } from '@/app/(admin)/payroll/payroll-disbursement/utils/payrollDisbursementApi';
import { salaryAdvanceApi } from '@/app/(admin)/salary/salary-advance-management/utils/salaryAdvanceApi';

import { EMERGENCY_ADVANCE_PAYOUT_CONFIG } from './config/module.config';
import { emergencyAdvancePayoutApi, errorBody, errorText } from './utils/emergencyAdvancePayoutApi';
import { BULK_ACTIONS, NEXT_ACTION_META, NEXT_ACTION_SHORTCUTS } from './utils/emergencyMeta';
import {
  describeRowErrors,
  nextActionKey,
  partitionByNextStep,
  runIdsOf,
  toAdvanceDisburseRows,
  toAdvanceRaiseRows,
  toPayrollInitialAmounts,
  toPayrollRows,
} from './utils/bulkResolve';
import { useEmergencyAdvancePayoutTableConfig } from './hooks/useEmergencyAdvancePayoutTableConfig';
import EmergencySummaryStrip from './components/EmergencySummaryStrip';
import EmergencyRecordCards from './components/EmergencyRecordCards';
import CreateEmergencyAdvancePayoutModal from './modals/CreateEmergencyAdvancePayoutModal';
import EditEmergencyAdvancePayoutModal from './modals/EditEmergencyAdvancePayoutModal';
import BulkStartAdvanceModal from './modals/BulkStartAdvanceModal';

export default function EmergencyAdvancePayoutsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const patchUrl = useUrlFilter();
  const createModal = useModal();

  const crud = useCrudList(EMERGENCY_ADVANCE_PAYOUT_CONFIG, emergencyAdvancePayoutApi, {
    defaultPageSize: 10,
    recordLabel: EMERGENCY_ADVANCE_PAYOUT_CONFIG.recordLabel,
    onDeleteSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [EMERGENCY_ADVANCE_PAYOUT_CONFIG.queryKey] });
    },
  });

  const company = crud.company;
  const can = crud.can;
  const { can: canDisburse } = usePayrollDisbursementPermissions();
  const { can: canAdvance } = useModulePermissions('salary-advance-management', [
    'create',
    'disburse',
  ]);

  const { data: summary } = useQuery({
    queryKey: [EMERGENCY_ADVANCE_PAYOUT_CONFIG.queryKey, 'summary', company, crud.filterValues],
    queryFn: () =>
      emergencyAdvancePayoutApi.getSummary({
        company_id: company,
        ...crud.filterValues,
      }),
    enabled: Boolean(company && can?.view && !crud.companyLoading),
  });

  const handleSaved = (record) => {
    createModal.hide();
    queryClient.invalidateQueries({ queryKey: [EMERGENCY_ADVANCE_PAYOUT_CONFIG.queryKey] });
    if (Array.isArray(record?.created)) {
      showToast(
        `Recorded ${record.count} requests (${formatCurrency(record.total)}). The people who pay have been notified.`,
        'success'
      );
      crud.refetch();
      return;
    }
    showToast('Recorded — waiting to be resolved. Nothing has been paid yet.', 'success');
    if (record?.id) {
      const recCompanyId =
        record?.company_id ??
        (record?.company && typeof record.company === 'object' ? record.company.id : record?.company);
      const targetCompany = recCompanyId || company;
      router.push(
        `${EMERGENCY_ADVANCE_PAYOUT_CONFIG.basePath}/${record.id}${targetCompany ? `?company_id=${targetCompany}` : ''}`
      );
    } else {
      crud.refetch();
    }
  };

  // Straight into the step: the detail page opens that step's modal when it sees `open=`.
  const handleNextStep = useCallback(
    (row, actionKey) => {
      const flag = NEXT_ACTION_SHORTCUTS[actionKey];
      if (!row?.id || !flag) return;
      const companyPart = company ? `company=${company}&` : '';
      router.push(`${EMERGENCY_ADVANCE_PAYOUT_CONFIG.basePath}/${row.id}?${companyPart}open=${flag}`);
    },
    [router, company]
  );

  const { columns } = useEmergencyAdvancePayoutTableConfig({ onNextStep: handleNextStep });

  // ── Bulk resolve ─────────────────────────────────────────────────────────
  // Offered only while the Next Step filter names a step that can be taken for several
  // records at once; the filter is the action, and only rows on that step can be ticked.
  const bulkKey = crud.filterValues?.next_action || '';
  const bulkAction = BULK_ACTIONS[bulkKey] || null;
  const bulkAllowed = Boolean(
    bulkAction &&
      can?.resolve &&
      {
        PAY_FROM_PAYROLL: canDisburse?.markAsPay,
        START_ADVANCE: canAdvance?.create,
        DISBURSE_ADVANCE: canAdvance?.disburse,
      }[bulkKey]
  );

  const isBulkSelectable = useCallback(
    (row) => nextActionKey(row?.next_action) === bulkKey,
    [bulkKey]
  );
  const selection = useRowSelection(crud.records, isBulkSelectable);

  // Another step is another action: ticks made for the last one must not carry over.
  useEffect(() => {
    if (selection.active) selection.toggle();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bulkKey]);

  const tableColumns = useMemo(
    () =>
      selection.filterColumns([
        makeSelectionColumn(selection, { ineligibleTitle: bulkAction?.ineligibleTitle || '' }),
        ...columns,
      ]),
    [columns, selection, bulkAction]
  );

  // One payroll run is one voucher, and a bank advice is for one run.
  const selectedRunIds = runIdsOf(selection.validRows);
  const spansRuns = bulkKey === 'PAY_FROM_PAYROLL' && selectedRunIds.length > 1;

  const [bulkItems, setBulkItems] = useState([]);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkPayroll, setBulkPayroll] = useState({ runId: null, settings: null, advices: [] });
  const bulkPayrollModal = useModal();
  const bulkAdvanceModal = useModal();
  const bulkDisburseModal = useModal();

  const finishBulk = () => {
    selection.clear();
    crud.refetch();
  };

  // The list row can be stale, so the modals are fed each record's live state.
  const startBulk = async () => {
    if (!bulkAction || !selection.validIds.length) return;
    setBulkBusy(true);
    try {
      const res = await emergencyAdvancePayoutApi.getBulkResolution(company, selection.validIds);
      const { current, stale } = partitionByNextStep(res?.results, bulkKey);
      const dropped = [...stale.map((item) => item.id), ...(res?.missing || [])];
      if (dropped.length) {
        showToast(
          `${dropped.map((id) => `#${id}`).join(', ')} no longer ${dropped.length === 1 ? 'needs' : 'need'} "${NEXT_ACTION_META[bulkKey].label}" and ${dropped.length === 1 ? 'was' : 'were'} left out.`,
          'info'
        );
      }
      if (!current.length) {
        crud.refetch();
        return;
      }
      setBulkItems(current);
      if (bulkKey === 'PAY_FROM_PAYROLL') {
        const runIds = [
          ...new Set(current.map((item) => item.resolution?.payroll?.run?.id).filter(Boolean)),
        ];
        if (runIds.length !== 1) {
          showToast(
            'The selected requests are in more than one payroll run. Filter by one pay period to pay them together.',
            'warning'
          );
          return;
        }
        const [settings, adviceData] = await Promise.all([
          payrollDisbursementApi.settings(company).catch(() => null),
          bankAdviceApi.list({ payroll_run_id: runIds[0] }).catch(() => []),
        ]);
        setBulkPayroll({
          runId: runIds[0],
          settings,
          advices: Array.isArray(adviceData) ? adviceData : [],
        });
        bulkPayrollModal.show();
      } else if (bulkKey === 'START_ADVANCE') {
        bulkAdvanceModal.show();
      } else {
        bulkDisburseModal.show();
      }
    } catch (err) {
      showToast(errorText(err, 'Could not load the selected requests.'), 'danger');
    } finally {
      setBulkBusy(false);
    }
  };

  const payBulkFromPayroll = async (payload) => {
    setBulkBusy(true);
    try {
      const res = await emergencyAdvancePayoutApi.bulkResolveViaPayroll({
        ...payload,
        ids: bulkItems.map((item) => item.id),
      });
      showToast(
        `Paid ${res.count} request${res.count === 1 ? '' : 's'} from ${res.payroll_run} (${formatCurrency(res.total)}) on one voucher.`,
        'success'
      );
      bulkPayrollModal.hide();
      finishBulk();
    } catch (err) {
      const { rows } = errorBody(err);
      const message = errorText(err, 'The payment did not go through. Nothing was paid.');
      showToast(rows?.length ? `${message} ${describeRowErrors(rows)}` : message, 'danger');
    } finally {
      setBulkBusy(false);
    }
  };

  const bulkPayrollRows = useMemo(() => toPayrollRows(bulkItems), [bulkItems]);
  const bulkPayrollAmounts = useMemo(() => toPayrollInitialAmounts(bulkItems), [bulkItems]);
  const bulkRaiseRows = useMemo(() => toAdvanceRaiseRows(bulkItems), [bulkItems]);
  const bulkDisburseRows = useMemo(() => toAdvanceDisburseRows(bulkItems), [bulkItems]);

  const bulkSearchActions =
    company && bulkAllowed ? (
      <AppButton
        variant={selection.active ? 'danger' : 'outline-primary'}
        icon={
          selection.active
            ? 'solar:close-circle-broken'
            : 'solar:checklist-minimalistic-broken'
        }
        onClick={selection.toggle}
      >
        {selection.active ? 'Cancel Selection' : bulkAction.selectLabel}
      </AppButton>
    ) : null;

  const bulkActionsSection =
    bulkAllowed && selection.active ? (
      <div className="d-flex align-items-center gap-2 flex-wrap">
        <span className="fs-13 text-muted">
          {selection.validIds.length} request{selection.validIds.length === 1 ? '' : 's'} selected
        </span>
        {spansRuns && (
          <span className="fs-12 text-warning-emphasis d-inline-flex align-items-center gap-1">
            <IconifyIcon icon="solar:danger-triangle-broken" />
            These are in {selectedRunIds.length} payroll runs. Filter by one pay period to pay them together.
          </span>
        )}
        <AppButton
          variant={bulkAction.variant}
          icon={bulkAction.icon}
          onClick={startBulk}
          loading={bulkBusy}
          disabled={!selection.validIds.length || spansRuns}
        >
          {bulkAction.actionLabel}
        </AppButton>
      </div>
    ) : null;

  const pagination = crud.tableProps?.pagination;
  const pageNo = crud.tableProps?.page || 1;

  return (
    <CrudListPage
      crud={crud}
      columns={tableColumns}
      tableTitle="Emergency Requests"
      titleIcon={EMERGENCY_ADVANCE_PAYOUT_CONFIG.icon}
      EditModal={EditEmergencyAdvancePayoutModal}
      onCreateClick={createModal.show}
      emptyText="No emergency requests found."
      preActions={
        <AppButton
          pill
          variant="outline-secondary"
          size="sm"
          icon="solar:document-text-broken"
          onClick={() =>
            router.push(
              `${EMERGENCY_ADVANCE_PAYOUT_CONFIG.basePath}/reports?company=${company}&report=emergency-payout-register`
            )
          }
          className="shadow-sm transition-all"
          style={{ height: '34px', fontSize: '12px', fontWeight: '600' }}
          {...guideAnchor('emergency-advance-payout.reports')}
        >
          Reports
        </AppButton>
      }
      beforeTable={
        company ? (
          <div {...guideAnchor('emergency-advance-payout.summary')}>
            <EmergencySummaryStrip
              summary={summary}
              activeStatus={crud.filterValues?.status || ''}
              activeNextAction={crud.filterValues?.next_action || ''}
              onFilter={(filter) => patchUrl({ ...filter, page: '1' })}
            />
          </div>
        ) : null
      }
      tableProps={{
        className: 'd-none d-md-block',
        searchActions: bulkSearchActions,
        bulkActionsSection,
      }}
    >
      {/* Phones: cards instead of a sideways-scrolling table, same server paging. */}
      <div className="d-md-none mb-3">
        <input
          type="search"
          className="form-control mb-2"
          placeholder="Search name, ID, period, #record"
          value={crud.tableProps?.search || ''}
          onChange={(e) => crud.tableProps?.onSearchChange?.(e.target.value)}
        />
        <EmergencyRecordCards
          data={crud.records}
          loading={crud.tableProps?.loading}
          onOpen={crud.handleView}
          onNextStep={handleNextStep}
        />
        {pagination?.totalPage > 1 && (
          <div className="d-flex justify-content-between align-items-center mt-2 fs-13">
            <button
              type="button"
              className="btn btn-sm btn-soft-secondary"
              disabled={Number(pageNo) <= 1}
              onClick={() => crud.tableProps?.onPageChange?.(Number(pageNo) - 1)}
            >
              Previous
            </button>
            <span className="text-muted">
              Page {pageNo} of {pagination.totalPage}
            </span>
            <button
              type="button"
              className="btn btn-sm btn-soft-primary"
              disabled={Number(pageNo) >= pagination.totalPage}
              onClick={() => crud.tableProps?.onPageChange?.(Number(pageNo) + 1)}
            >
              Next
            </button>
          </div>
        )}
      </div>

      <CreateEmergencyAdvancePayoutModal
        show={createModal.open}
        onHide={createModal.hide}
        companies={crud.companies}
        preselectedCompany={company}
        onSaved={handleSaved}
        guideId={`${EMERGENCY_ADVANCE_PAYOUT_CONFIG.guideId}.create`}
      />

      <PayrollDisbursementModal
        show={bulkPayrollModal.open}
        onHide={bulkPayrollModal.hide}
        onSubmit={payBulkFromPayroll}
        submitting={bulkBusy}
        title={`Pay ${bulkPayrollRows.length} Emergency Request${bulkPayrollRows.length === 1 ? '' : 's'} from Payroll`}
        employees={bulkPayrollRows}
        roster={bulkPayrollRows}
        initialSelection={bulkPayrollRows.map((row) => row.id)}
        initialAmounts={bulkPayrollAmounts}
        lockSelection
        companyId={company}
        settings={bulkPayroll.settings}
        advices={bulkPayroll.advices}
      />

      <BulkStartAdvanceModal
        show={bulkAdvanceModal.open}
        onHide={bulkAdvanceModal.hide}
        rows={bulkRaiseRows}
        onRaise={emergencyAdvancePayoutApi.bulkStartAdvance}
        onFinished={finishBulk}
      />

      <DisburseModal
        show={bulkDisburseModal.open}
        onHide={bulkDisburseModal.hide}
        rows={bulkDisburseRows}
        onDisburseBatch={salaryAdvanceApi.disburseBatch}
        sources={advancePaymentSources}
        companyId={company}
        noun="advance"
        title="Disburse Selected Emergency Advances"
        defaultMethod="CASH"
        chooseChequePage
        allowPartial
        recoveryNote="Payroll recovers what has been disbursed so far, from each advance's recovery period on."
        onFinished={finishBulk}
      />
    </CrudListPage>
  );
}
