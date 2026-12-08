'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Col, Row } from 'react-bootstrap';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import ModuleStateGuard from '@/components/guards/ModuleStateGuard';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import PageTitle from '@/components/ui/PageTitle';
import LoadingComponent from '@/components/ui/LoadingComponent';
import StatusBadge from '@/components/ui/StatusBadge';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import DisburseModal from '@/components/accounting/DisburseModal';
import PayrollDisbursementModal from '@/components/payroll/PayrollDisbursementModal';
import { useModal } from '@/hooks/useModalView';
import useModulePermissions from '@/hooks/useModulePermissions';
import usePayrollDisbursementPermissions from '@/hooks/usePayrollDisbursementPermissions';
import { advancePaymentSources } from '@/utils/paymentSourceApi';
import { bankAdviceApi } from '@/utils/bankAdviceApi';
import { showToast } from '@/utils/toast';
import formatDate from '@/utils/formatDate';
import { formatCurrency } from '@/utils/numberFormatter';
import { payrollDisbursementApi } from '@/app/(admin)/payroll/payroll-disbursement/utils/payrollDisbursementApi';
import { salaryAdvanceApi } from '@/app/(admin)/salary/salary-advance-management/utils/salaryAdvanceApi';

import { emergencyAdvancePayoutApi, errorText } from '../utils/emergencyAdvancePayoutApi';
import { NEXT_ACTION_META, NEXT_ACTION_SHORTCUTS, ROUTE_META, STATUS_VARIANT } from '../utils/emergencyMeta';
import EditEmergencyAdvancePayoutModal from '../modals/EditEmergencyAdvancePayoutModal';
import StartAdvanceModal from '../modals/StartAdvanceModal';
import ResolutionStepper from '../components/ResolutionStepper';
import NextStepPanel from '../components/NextStepPanel';
import ActivityTimeline from '../components/ActivityTimeline';

const FEATURE_NAME = 'emergency-advance-payout';
const LIST_PATH = '/salary/emergency-advance-payouts';

const actorName = (info) => info?.employee_full_name || '—';

/**
 * One emergency request, and the place it gets resolved.
 *
 * The server says where the record stands and what the single next step is; this page
 * shows the path (stepper), the step (one button), and how it got here (timeline). The
 * buttons open the real flows — the payroll disbursement wizard locked to this employee,
 * or the salary advance's own create / submit / disburse — so a record is never paid by
 * anything other than payroll or an advance.
 */
const EmergencyAdvancePayoutDetailsPage = () => {
    const { id } = useParams();
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view', 'update', 'delete', 'resolve', 'audit-view', 'audit-view-model',
    ]);
    const { can: canDisburse } = usePayrollDisbursementPermissions();
    const { loading: advancePermissionsLoading, can: canAdvance } = useModulePermissions('salary-advance-management', ['create', 'submit', 'disburse']);

    const [details, setDetails] = useState(null);
    const [loading, setLoading] = useState(true);
    const [apiError, setApiError] = useState(null);
    const [submittingEdit, setSubmittingEdit] = useState(false);
    const [busy, setBusy] = useState(false);
    const [disbursementSettings, setDisbursementSettings] = useState(null);
    const [advices, setAdvices] = useState([]);
    const [advanceError, setAdvanceError] = useState('');
    const editModal = useModal();
    const payrollModal = useModal();
    const advanceModal = useModal();
    const disburseAdvanceModal = useModal();

    const fetchRecord = useCallback(async () => {
        if (!id) return;
        setLoading(true);
        setApiError(null);
        try {
            setDetails(await emergencyAdvancePayoutApi.getById(id));
        } catch (err) {
            setApiError(err);
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        fetchRecord();
    }, [fetchRecord]);

    const resolution = details?.resolution;
    const payroll = resolution?.payroll;
    const advance = resolution?.advance;
    const companyId = details?.company_id;

    const resolverCan = {
        payFromPayroll: can.resolve && canDisburse.markAsPay,
        startAdvance: can.resolve && canAdvance.create,
        submitAdvance: can.resolve && canAdvance.submit,
        disburseAdvance: can.resolve && canAdvance.disburse,
    };

    // Arriving from a Next Step chip on the list (`?open=pay-from-payroll|start-advance|
    // disburse-advance`): once the record is in, open that step's modal — if it is still the
    // record's next step and the user may take it. The flag is then dropped from the URL so a
    // refresh or Back doesn't reopen it.
    const autoOpenHandled = useRef(false);
    useEffect(() => {
        const flag = searchParams.get('open');
        const wantedKey = Object.keys(NEXT_ACTION_SHORTCUTS).find((key) => NEXT_ACTION_SHORTCUTS[key] === flag);
        if (autoOpenHandled.current || !wantedKey) return;
        if (permissionsLoading || advancePermissionsLoading || loading || !details) return;
        autoOpenHandled.current = true;

        const openers = {
            PAY_FROM_PAYROLL: { allowed: resolverCan.payFromPayroll, open: openPayroll },
            START_ADVANCE: {
                allowed: resolverCan.startAdvance,
                open: () => { setAdvanceError(''); advanceModal.show(); },
            },
            DISBURSE_ADVANCE: { allowed: resolverCan.disburseAdvance, open: disburseAdvanceModal.show },
        };
        if (resolution?.next_action?.key !== wantedKey) {
            showToast(`"${NEXT_ACTION_META[wantedKey].label}" is no longer the next step for this request.`, 'info');
        } else if (openers[wantedKey].allowed) {
            openers[wantedKey].open();
        }
        const params = new URLSearchParams(searchParams.toString());
        params.delete('open');
        const query = params.toString();
        router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchParams, permissionsLoading, advancePermissionsLoading, loading, details]);

    // ── payroll ──────────────────────────────────────────────────────────────
    const openPayroll = async () => {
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

    const payrollRows = useMemo(() => (details && payroll ? [{
        id: details.employee_id,
        employee_full_name: details.employee_name,
        is_paid: payroll.is_paid,
        net_salary: payroll.net_salary,
        amount_paid: payroll.amount_paid,
        outstanding: payroll.outstanding,
        on_hold: payroll.on_hold,
        hold_reason: '',
        location_name: details.employee_details?.company_name || 'Unassigned',
        payment_method: '',
    }] : []), [details, payroll]);

    const payFromPayroll = async (payload) => {
        setBusy(true);
        try {
            const res = await emergencyAdvancePayoutApi.resolveViaPayroll(id, payload);
            const excess = res?.excess_advance || res?.resolution?.advance;
            showToast(res?.status === 'RESOLVED'
                ? 'Paid from payroll — the record is resolved.'
                : `Salary paid. Disburse the advance for the rest${excess?.id ? ` (#${excess.id})` : ''} to finish the record.`,
            'success');
            payrollModal.hide();
            fetchRecord();
        } catch (err) {
            showToast(errorText(err, 'The payment did not go through. Nothing was paid.'), 'danger');
        } finally {
            setBusy(false);
        }
    };

    // ── advance ──────────────────────────────────────────────────────────────
    const startAdvance = async (payload) => {
        setBusy(true);
        setAdvanceError('');
        try {
            const res = await emergencyAdvancePayoutApi.startAdvance(id, payload);
            advanceModal.hide();
            showToast('Advance raised and approved — disburse it to pay the employee.', 'success');
            setDetails(res);
        } catch (err) {
            setAdvanceError(errorText(err, 'Could not raise the advance.'));
        } finally {
            setBusy(false);
        }
    };

    const submitAdvance = async () => {
        if (!advance?.id) return;
        setBusy(true);
        try {
            await salaryAdvanceApi.submit(advance.id);
            showToast('Advance sent for approval.', 'success');
            fetchRecord();
        } catch (err) {
            showToast(errorText(err, 'Could not submit the advance.'), 'danger');
        } finally {
            setBusy(false);
        }
    };

    const disburseAdvance = async (payload) => {
        if (!advance?.id) return;
        setBusy(true);
        try {
            await salaryAdvanceApi.disburse(advance.id, payload);
            showToast('Disbursement recorded.', 'success');
            disburseAdvanceModal.hide();
            fetchRecord();
        } catch (err) {
            showToast(errorText(err, 'Disbursement failed. Nothing was paid.'), 'danger');
        } finally {
            setBusy(false);
        }
    };

    const handleEditSubmit = async (data) => {
        setSubmittingEdit(true);
        try {
            await emergencyAdvancePayoutApi.update(id, data);
            showToast('Record updated.', 'success');
            editModal.hide();
            fetchRecord();
        } catch (err) {
            showToast(errorText(err, 'Failed to update the record.'), 'danger');
        } finally {
            setSubmittingEdit(false);
        }
    };

    const employee = details?.employee_details || {};
    const route = ROUTE_META[resolution?.route];

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading}
                subName="Salary Advance"
                title="Emergency Request"
            >
                {loading && !details ? (
                    <LoadingComponent />
                ) : (
                    <>
                        <PageTitle title="Emergency Request" subName="Salary Advance" />

                        <DetailsPageHeader
                            title={details?.employee_name || 'Emergency Request'}
                            subTitle={details ? `#${details.id} • ${details.employee_id} • ${details.pay_period_name}` : ''}
                            customStatus={details?.status}
                            record={{ ...details, status_display: details?.status_display }}
                            can={{ ...can, update: can.update && details?.can_edit, delete: can.delete && details?.can_delete }}
                            api={emergencyAdvancePayoutApi}
                            modelName="Emergency Request"
                            isHrm={true}
                            setIsEditing={details?.can_edit && can.update ? editModal.show : undefined}
                            showDelete={Boolean(details?.can_delete)}
                            onBack={() => router.push(LIST_PATH)}
                            onDeleteSuccess={() => router.push(LIST_PATH)}
                        />

                        <Row className="g-3">
                            <Col xs={12}>
                                <DetailsCard
                                    title="Resolution"
                                    titleTrailing={route ? (
                                        <span className={`badge bg-${route.variant}-subtle text-${route.variant} border border-${route.variant}-subtle d-inline-flex align-items-center gap-1`}>
                                            <IconifyIcon icon={route.icon} />
                                            {details?.status === 'RESOLVED' ? 'Resolved through' : 'Through'} {route.label.toLowerCase()}
                                        </span>
                                    ) : null}
                                >
                                    <div className="d-flex flex-column gap-3">
                                        {resolution?.steps?.length > 0 && <ResolutionStepper steps={resolution.steps} />}
                                        <NextStepPanel
                                            details={details}
                                            resolution={resolution}
                                            can={resolverCan}
                                            busy={busy}
                                            onPayFromPayroll={openPayroll}
                                            onStartAdvance={() => {
                                                setAdvanceError('');
                                                advanceModal.show();
                                            }}
                                            onSubmitAdvance={submitAdvance}
                                            onDisburseAdvance={disburseAdvanceModal.show}
                                        />
                                    </div>
                                </DetailsCard>
                            </Col>

                            <Col xl={8}>
                                <DetailsCard title="Request">
                                    <Row className="g-3">
                                        <DetailsField label="Employee Name" value={employee.employee_full_name || details?.employee_name} />
                                        <DetailsField label="Employee ID" value={details?.employee_id} fontMonospace />
                                        <DetailsField label="Designation" value={employee.designation} />
                                        <DetailsField label="Department" value={employee.department} />

                                        <DetailsField label="Pay Period" value={details?.pay_period_name} />
                                        <DetailsField label="Amount Needed" value={formatCurrency(details?.amount)} fontMonospace />
                                        <DetailsField
                                            label="Payable When Recorded"
                                            value={details?.suggested_amount != null ? formatCurrency(details.suggested_amount) : '—'}
                                            fontMonospace
                                        />
                                        <DetailsField label="Status" value={details?.status}>
                                            <StatusBadge value={details?.status} status_display={details?.status_display}
                                                variant={STATUS_VARIANT[details?.status]} />
                                        </DetailsField>

                                        <DetailsField label="Reason" value={details?.reason} xl={6} lg={6} md={12} />
                                        <DetailsField label="Remarks" value={details?.remarks} xl={6} lg={6} md={12} />
                                    </Row>
                                </DetailsCard>
                            </Col>

                            <Col xl={4}>
                                <DetailsCard title="Payroll for the Period">
                                    <Row className="g-3">
                                        <DetailsField label="Payroll Run" value={payroll?.run?.run_name || 'No payroll run yet'} xl={12} lg={12} />
                                        <DetailsField label="Payroll Status" xl={6} lg={6}>
                                            <StatusBadge value={payroll?.status === 'NO_RUN' ? 'not_calculated' : payroll?.status}
                                                status_display={payroll?.status_display} />
                                        </DetailsField>
                                        <DetailsField label="Payment" xl={6} lg={6}>
                                            {payroll?.payment_status ? <StatusBadge value={payroll.payment_status} /> : '—'}
                                        </DetailsField>
                                        <DetailsField label="Net Salary" value={payroll?.net_salary != null ? formatCurrency(payroll.net_salary) : '—'} xl={6} lg={6} fontMonospace />
                                        <DetailsField label="Left to Pay" value={payroll?.outstanding != null ? formatCurrency(payroll.outstanding) : '—'} xl={6} lg={6} fontMonospace />
                                        {advance && (
                                            <DetailsField label="Salary Advance" xl={12} lg={12}>
                                                <Link href={`/salary/salary-advance-management/${advance.id}`}>
                                                    Advance #{advance.id}
                                                </Link>{' '}
                                                <StatusBadge value={advance.status} status_display={advance.status_display} />
                                            </DetailsField>
                                        )}
                                    </Row>
                                </DetailsCard>
                            </Col>

                            <Col xl={8}>
                                <DetailsCard title="Activity">
                                    <ActivityTimeline events={details?.events || []} />
                                </DetailsCard>
                            </Col>

                            <Col xl={4}>
                                <DetailsCard title="Record">
                                    <Row className="g-3">
                                        <DetailsField label="Recorded By" value={actorName(details?.created_by_info)} xl={6} lg={6} />
                                        <DetailsField label="Recorded At" value={formatDate(details?.created_at, '—')} xl={6} lg={6} />
                                        <DetailsField label="Resolved By" value={actorName(details?.resolved_by_info)} xl={6} lg={6} />
                                        <DetailsField label="Resolved At" value={formatDate(details?.resolved_at, '—')} xl={6} lg={6} />
                                        {/* Children, not value: DetailsField shows "—" for an empty value; this stays blank until paid. */}
                                        <DetailsField label="Disbursement Date" xl={6} lg={6}>
                                            <span className="text-body-emphasis fs-13 fw-semibold">
                                                {formatDate(details?.disbursement_date, '')}
                                            </span>
                                        </DetailsField>
                                    </Row>
                                </DetailsCard>
                            </Col>
                        </Row>

                        <EditEmergencyAdvancePayoutModal
                            show={editModal.open}
                            onHide={editModal.hide}
                            onSubmit={handleEditSubmit}
                            record={details}
                            submitting={submittingEdit}
                        />

                        <PayrollDisbursementModal
                            show={payrollModal.open}
                            onHide={payrollModal.hide}
                            onSubmit={payFromPayroll}
                            submitting={busy}
                            title={`Pay ${details?.employee_name || ''} from Payroll`}
                            employees={payrollRows}
                            roster={payrollRows}
                            initialSelection={payrollRows.map((row) => row.id)}
                            initialAmounts={resolution?.pay_amount != null && payroll?.outstanding != null
                                && Number(resolution.pay_amount) < Number(payroll.outstanding)
                                ? { [details.employee_id]: Number(resolution.pay_amount).toFixed(2) }
                                : null}
                            lockSelection
                            companyId={companyId}
                            settings={disbursementSettings}
                            advices={advices}
                        />

                        <StartAdvanceModal
                            show={advanceModal.open}
                            onHide={advanceModal.hide}
                            onConfirm={startAdvance}
                            submitting={busy}
                            record={details}
                            headroomEvaluation={resolution?.headroom_evaluation}
                            error={advanceError}
                        />

                        <DisburseModal
                            show={disburseAdvanceModal.open}
                            onHide={disburseAdvanceModal.hide}
                            onConfirm={disburseAdvance}
                            submitting={busy}
                            title="Disburse Salary Advance"
                            defaultMethod="CASH"
                            chooseChequePage
                            recoveryNote="Payroll recovers what has been disbursed so far, from the recovery period on"
                            companyId={companyId}
                            sources={advancePaymentSources}
                            subject={{
                                outstanding: advance?.outstanding_to_disburse ?? advance?.advance_amount,
                                employeeName: details?.employee_name,
                                employeeId: details?.employee_id,
                            }}
                        />
                    </>
                )}
            </ModuleStateGuard>
        </PageAccessGuard>
    );
};

export default EmergencyAdvancePayoutDetailsPage;
