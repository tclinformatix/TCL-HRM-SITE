'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useParams, usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import {
  CrudDetailsPage,
  DetailsCard,
  IconifyIcon,
  guideAnchor,
  showToast,
  useFeaturePermissions,
  useModal,
} from '@/core';
import DisburseModal from '@/components/accounting/DisburseModal';
import PayrollDisbursementModal from '@/components/payroll/PayrollDisbursementModal';
import usePayrollDisbursementPermissions from '@/hooks/usePayrollDisbursementPermissions';
import { advancePaymentSources } from '@/utils/paymentSourceApi';
import { bankAdviceApi } from '@/utils/bankAdviceApi';
import { payrollDisbursementApi } from '@/app/(admin)/payroll/payroll-disbursement/utils/payrollDisbursementApi';
import { salaryAdvanceApi } from '@/app/(admin)/salary/salary-advance-management/utils/salaryAdvanceApi';

import { EMERGENCY_ADVANCE_PAYOUT_CONFIG } from '../config/module.config';
import { EMERGENCY_ADVANCE_PAYOUT_DETAIL_CONFIG } from '../config/detail.config';
import { emergencyAdvancePayoutApi, errorText } from '../utils/emergencyAdvancePayoutApi';
import {
  NEXT_ACTION_META,
  NEXT_ACTION_SHORTCUTS,
  ROUTE_META,
} from '../utils/emergencyMeta';
import EditEmergencyAdvancePayoutModal from '../modals/EditEmergencyAdvancePayoutModal';
import StartAdvanceModal from '../modals/StartAdvanceModal';
import ResolutionStepper from '../components/ResolutionStepper';
import NextStepPanel from '../components/NextStepPanel';
import ActivityTimeline from '../components/ActivityTimeline';

/**
 * Arriving from a Next Step chip on the list (`?open=pay-from-payroll|start-advance|
 * disburse-advance`): once the record is ready, open that step's modal if it is still
 * the record's next step and the user may take it, then strip `?open=` from the URL.
 */
function AutoOpenNextStep({
  record,
  resolverCan,
  permissionsReady,
  onOpenPayroll,
  onOpenStartAdvance,
  onOpenDisburseAdvance,
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const handledRef = useRef(false);

  useEffect(() => {
    const flag = searchParams.get('open');
    const wantedKey = Object.keys(NEXT_ACTION_SHORTCUTS).find(
      (key) => NEXT_ACTION_SHORTCUTS[key] === flag
    );
    if (handledRef.current || !wantedKey || !permissionsReady || !record) return;
    handledRef.current = true;

    const openers = {
      PAY_FROM_PAYROLL: {
        allowed: resolverCan.payFromPayroll,
        open: () => onOpenPayroll(record),
      },
      START_ADVANCE: {
        allowed: resolverCan.startAdvance,
        open: onOpenStartAdvance,
      },
      DISBURSE_ADVANCE: {
        allowed: resolverCan.disburseAdvance,
        open: onOpenDisburseAdvance,
      },
    };

    const nextKey = record?.resolution?.next_action?.key;
    if (nextKey !== wantedKey) {
      showToast(
        `"${NEXT_ACTION_META[wantedKey]?.label || wantedKey}" is no longer the next step for this request.`,
        'info'
      );
    } else if (openers[wantedKey]?.allowed) {
      openers[wantedKey].open();
    }

    const params = new URLSearchParams(searchParams.toString());
    params.delete('open');
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }, [
    searchParams,
    permissionsReady,
    record,
    resolverCan.payFromPayroll,
    resolverCan.startAdvance,
    resolverCan.disburseAdvance,
    onOpenPayroll,
    onOpenStartAdvance,
    onOpenDisburseAdvance,
    pathname,
    router,
  ]);

  return null;
}

export default function EmergencyAdvancePayoutDetailsPage() {
  const { id } = useParams();
  const queryClient = useQueryClient();

  const { loading: disbursePermLoading, can: canDisburse } = usePayrollDisbursementPermissions();
  const { loading: advancePermLoading, can: canAdvance } = useFeaturePermissions(
    'salary-advance-management',
    ['create', 'submit', 'disburse']
  );

  const payrollModal = useModal();
  const advanceModal = useModal();
  const disburseAdvanceModal = useModal();

  const [busy, setBusy] = useState(false);
  const [disbursementSettings, setDisbursementSettings] = useState(null);
  const [advices, setAdvices] = useState([]);
  const [advanceError, setAdvanceError] = useState('');

  const invalidateEmergency = () =>
    queryClient.invalidateQueries({ queryKey: [EMERGENCY_ADVANCE_PAYOUT_CONFIG.queryKey] });

  const openPayroll = async (record) => {
    const companyId = record?.company_id || record?.company;
    const payroll = record?.resolution?.payroll;
    setBusy(true);
    try {
      const runId = payroll?.run?.id;
      const [settings, adviceData] = await Promise.all([
        payrollDisbursementApi.settings(companyId).catch(() => null),
        runId ? bankAdviceApi.list({ payroll_run_id: runId }).catch(() => []) : [],
      ]);
      setDisbursementSettings(settings);
      setAdvices(Array.isArray(adviceData) ? adviceData : []);
      payrollModal.show();
    } finally {
      setBusy(false);
    }
  };

  const payFromPayroll = async (payload, reload) => {
    setBusy(true);
    try {
      const res = await emergencyAdvancePayoutApi.resolveViaPayroll(id, payload);
      const excess = res?.excess_advance || res?.resolution?.advance;
      showToast(
        res?.status === 'RESOLVED'
          ? 'Paid from payroll — the record is resolved.'
          : `Salary paid. Disburse the advance for the rest${excess?.id ? ` (#${excess.id})` : ''} to finish the record.`,
        'success'
      );
      payrollModal.hide();
      invalidateEmergency();
      await reload();
    } catch (err) {
      showToast(errorText(err, 'The payment did not go through. Nothing was paid.'), 'danger');
    } finally {
      setBusy(false);
    }
  };

  const startAdvance = async (payload, reload) => {
    setBusy(true);
    setAdvanceError('');
    try {
      await emergencyAdvancePayoutApi.startAdvance(id, payload);
      advanceModal.hide();
      showToast('Advance raised and approved — disburse it to pay the employee.', 'success');
      invalidateEmergency();
      await reload();
    } catch (err) {
      setAdvanceError(errorText(err, 'Could not raise the advance.'));
    } finally {
      setBusy(false);
    }
  };

  const submitAdvance = async (record, reload) => {
    const advanceId = record?.resolution?.advance?.id;
    if (!advanceId) return;
    setBusy(true);
    try {
      await salaryAdvanceApi.submit(advanceId);
      showToast('Advance sent for approval.', 'success');
      invalidateEmergency();
      await reload();
    } catch (err) {
      showToast(errorText(err, 'Could not submit the advance.'), 'danger');
    } finally {
      setBusy(false);
    }
  };

  const disburseAdvance = async (payload, record, reload) => {
    const advanceId = record?.resolution?.advance?.id;
    if (!advanceId) return;
    setBusy(true);
    try {
      await salaryAdvanceApi.disburse(advanceId, payload);
      showToast('Disbursement recorded.', 'success');
      disburseAdvanceModal.hide();
      invalidateEmergency();
      await reload();
    } catch (err) {
      showToast(errorText(err, 'Disbursement failed. Nothing was paid.'), 'danger');
    } finally {
      setBusy(false);
    }
  };

  const openStartAdvance = () => {
    setAdvanceError('');
    advanceModal.show();
  };

  return (
    <CrudDetailsPage
      config={EMERGENCY_ADVANCE_PAYOUT_CONFIG}
      detailConfig={EMERGENCY_ADVANCE_PAYOUT_DETAIL_CONFIG}
      api={emergencyAdvancePayoutApi}
      EditModal={EditEmergencyAdvancePayoutModal}
      onUpdateSuccess={invalidateEmergency}
      beforeSections={({ record, can, reload }) => {
        const resolution = record?.resolution;
        const route = ROUTE_META[resolution?.route];
        const resolverCan = {
          payFromPayroll: Boolean(can?.resolve && canDisburse.markAsPay),
          startAdvance: Boolean(can?.resolve && canAdvance.create),
          submitAdvance: Boolean(can?.resolve && canAdvance.submit),
          disburseAdvance: Boolean(can?.resolve && canAdvance.disburse),
        };

        return (
          <div className="mb-3" {...guideAnchor('emergency-advance-payout/detail.resolution')}>
            <AutoOpenNextStep
              record={record}
              resolverCan={resolverCan}
              permissionsReady={!disbursePermLoading && !advancePermLoading}
              onOpenPayroll={openPayroll}
              onOpenStartAdvance={openStartAdvance}
              onOpenDisburseAdvance={disburseAdvanceModal.show}
            />
            <DetailsCard
              title="Resolution"
              titleIcon="solar:route-broken"
              titleTrailing={
                route ? (
                  <span
                    className={`badge bg-${route.variant}-subtle text-${route.variant} border border-${route.variant}-subtle d-inline-flex align-items-center gap-1`}
                  >
                    <IconifyIcon icon={route.icon} />
                    {record?.status === 'RESOLVED' ? 'Resolved through' : 'Through'}{' '}
                    {route.label.toLowerCase()}
                  </span>
                ) : null
              }
            >
              <div className="d-flex flex-column gap-3">
                {resolution?.steps?.length > 0 && <ResolutionStepper steps={resolution.steps} />}
                <NextStepPanel
                  details={record}
                  resolution={resolution}
                  can={resolverCan}
                  busy={busy}
                  onPayFromPayroll={() => openPayroll(record)}
                  onStartAdvance={openStartAdvance}
                  onSubmitAdvance={() => submitAdvance(record, reload)}
                  onDisburseAdvance={disburseAdvanceModal.show}
                />
              </div>
            </DetailsCard>
          </div>
        );
      }}
      afterSections={({ record }) => (
        <div className="mb-3" {...guideAnchor('emergency-advance-payout/detail.activity')}>
          <DetailsCard title="Activity" titleIcon="solar:history-broken">
            <ActivityTimeline events={record?.events || []} />
          </DetailsCard>
        </div>
      )}
      extraModals={({ record, reload }) => {
        const resolution = record?.resolution;
        const payroll = resolution?.payroll;
        const advance = resolution?.advance;
        const companyId = record?.company_id || record?.company || '';
        const payrollRows =
          record && payroll
            ? [
                {
                  id: record.employee_id,
                  employee_full_name: record.employee_name,
                  is_paid: payroll.is_paid,
                  net_salary: payroll.net_salary,
                  amount_paid: payroll.amount_paid,
                  outstanding: payroll.outstanding,
                  on_hold: payroll.on_hold,
                  hold_reason: '',
                  location_name: record.employee_details?.company_name || 'Unassigned',
                  payment_method: '',
                },
              ]
            : [];

        return (
          <>
            <PayrollDisbursementModal
              show={payrollModal.open}
              onHide={payrollModal.hide}
              onSubmit={(payload) => payFromPayroll(payload, reload)}
              submitting={busy}
              title={`Pay ${record?.employee_name || ''} from Payroll`}
              employees={payrollRows}
              roster={payrollRows}
              initialSelection={payrollRows.map((row) => row.id)}
              initialAmounts={
                resolution?.pay_amount != null &&
                payroll?.outstanding != null &&
                Number(resolution.pay_amount) < Number(payroll.outstanding)
                  ? { [record.employee_id]: Number(resolution.pay_amount).toFixed(2) }
                  : null
              }
              lockSelection
              companyId={companyId}
              settings={disbursementSettings}
              advices={advices}
            />

            <StartAdvanceModal
              show={advanceModal.open}
              onHide={advanceModal.hide}
              onConfirm={(payload) => startAdvance(payload, reload)}
              submitting={busy}
              record={record}
              headroomEvaluation={resolution?.headroom_evaluation}
              error={advanceError}
            />

            <DisburseModal
              show={disburseAdvanceModal.open}
              onHide={disburseAdvanceModal.hide}
              onConfirm={(payload) => disburseAdvance(payload, record, reload)}
              submitting={busy}
              title="Disburse Salary Advance"
              defaultMethod="CASH"
              chooseChequePage
              recoveryNote="Payroll recovers what has been disbursed so far, from the recovery period on"
              companyId={companyId}
              sources={advancePaymentSources}
              subject={{
                outstanding: advance?.outstanding_to_disburse ?? advance?.advance_amount,
                employeeName: record?.employee_name,
                employeeId: record?.employee_id,
              }}
            />
          </>
        );
      }}
    />
  );
}
