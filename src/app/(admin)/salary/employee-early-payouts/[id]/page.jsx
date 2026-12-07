'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Row, Col, Card, CardBody, Badge, Table } from 'react-bootstrap';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import ModuleStateGuard from '@/components/guards/ModuleStateGuard';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import PageTitle from '@/components/ui/PageTitle';
import AppButton from '@/components/ui/AppButton';
import LoadingComponent from '@/components/ui/LoadingComponent';
import StatusBadge from '@/components/ui/StatusBadge';
import ActionConfirmModal from '@/components/modals/ActionConfirmModal';
import { useModal } from '@/hooks/useModalView';
import useModulePermissions from '@/hooks/useModulePermissions';
import { showToast } from '@/utils/toast';
import formatDate from '@/utils/formatDate';
import { formatCurrency } from '@/utils/numberFormatter';

import { earlyPayoutApi } from '../utils/earlyPayoutApi';
import EditEarlyPayoutModal from '../modals/EditEarlyPayoutModal';
import PayrollBreakdownView from '@/components/payroll/PayrollBreakdownView';
import EarlyPayoutAutoClosedNotice, { EarlyPayoutStatusBadge } from '@/components/payroll/EarlyPayoutAutoClosedNotice';

const FEATURE_NAME = 'employee-payroll-payment-collection-request';

const EmployeeEarlyPayoutDetailsPage = () => {
    const params = useParams();
    const router = useRouter();
    const id = params?.id;

    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view',
        'create',
        'update',
        'delete',
        'submit',
        'mark-as-pay',
        'audit-view-model',
    ]);

    const [details, setDetails] = useState(null);
    const [loading, setLoading] = useState(true);
    const [submittingWorkflow, setSubmittingWorkflow] = useState(false);
    const [submittingEdit, setSubmittingEdit] = useState(false);
    const [submittingMarkAsPaid, setSubmittingMarkAsPaid] = useState(false);
    const [showMarkAsPaidConfirm, setShowMarkAsPaidConfirm] = useState(false);
    const [apiError, setApiError] = useState(null);

    const editModal = useModal();

    const fetchRecord = useCallback(async () => {
        if (!id) return;
        setLoading(true);
        setApiError(null);
        try {
            const data = await earlyPayoutApi.getById(id);
            setDetails(data);
        } catch (err) {
            setApiError(err);
            showToast(err.message || 'Failed to load early payout details.', 'danger');
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        fetchRecord();
    }, [fetchRecord]);

    const handleSubmitForApproval = async () => {
        if (!details?.id) return;
        setSubmittingWorkflow(true);
        try {
            await earlyPayoutApi.submit(details.id);
            showToast('Request submitted for approval.', 'success');
            await fetchRecord();
        } catch (err) {
            showToast(err.message || 'Failed to submit request.', 'danger');
        } finally {
            setSubmittingWorkflow(false);
        }
    };

    const handleMarkAsPaid = async () => {
        if (!details?.id) return;
        setSubmittingMarkAsPaid(true);
        try {
            await earlyPayoutApi.markAsPaid(details.id);
            showToast('Early payout marked as paid successfully.', 'success');
            setShowMarkAsPaidConfirm(false);
            await fetchRecord();
        } catch (err) {
            showToast(err.message || 'Failed to mark early payout as paid.', 'danger');
        } finally {
            setSubmittingMarkAsPaid(false);
        }
    };

    const handleDownloadPdf = async () => {
        if (!details?.id) return;
        try {
            await earlyPayoutApi.downloadPdf(
                details.id,
                `early_payout_${details.employee_id || details.id}.pdf`
            );
            showToast('Application PDF downloaded.', 'success');
        } catch (err) {
            showToast(err.message || 'Failed to download application PDF.', 'danger');
        }
    };

    const handleEditSubmit = async (formData) => {
        if (!details?.id) return;
        setSubmittingEdit(true);
        try {
            await earlyPayoutApi.update(details.id, formData);
            showToast('Early payout request updated successfully.', 'success');
            editModal.hide();
            await fetchRecord();
        } catch (err) {
            showToast(err.message || 'Failed to update request.', 'danger');
        } finally {
            setSubmittingEdit(false);
        }
    };

    const employeeDetails = details?.employee_details || {};

    const submitAction = details?.can_submit ? (
        <AppButton
            variant="success"
            icon="solar:plain-broken"
            loading={submittingWorkflow}
            onClick={handleSubmitForApproval}
        >
            Submit for Approval
        </AppButton>
    ) : null;

    const customExtraActions = (
        <>
            {details?.can_mark_as_paid && can.markAsPay && (
                <AppButton
                    variant="success"
                    icon="solar:check-read-broken"
                    loading={submittingMarkAsPaid}
                    onClick={() => setShowMarkAsPaidConfirm(true)}
                >
                    Mark as Paid
                </AppButton>
            )}
            {details?.can_export && (
                <AppButton
                    variant="light"
                    icon="solar:file-download-broken"
                    onClick={handleDownloadPdf}
                >
                    Download PDF
                </AppButton>
            )}
            {details?.can_edit && (
                <AppButton
                    variant="outline-primary"
                    icon="solar:pen-2-broken"
                    onClick={editModal.show}
                >
                    Edit Request
                </AppButton>
            )}
        </>
    );

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading}
                subName="Salary Advance"
                title="Employee Early Payout Details"
            >
                {loading && !details ? (
                    <LoadingComponent />
                ) : (
                    <>
                        <PageTitle title="Employee Early Payout Details" subName="Salary Advance" />

                        <DetailsPageHeader
                            title={details?.employee_name || details?.employee_details?.employee_full_name || 'Early Payout Request'}
                            subTitle={details ? `${details.employee_id || details.employee} • ${details.payroll_run_name || `Run #${details.payroll_run}`}` : ''}
                            customStatus={details?.status}
                            record={details}
                            can={can}
                            api={earlyPayoutApi}
                            modelName="Employee Early Payout"
                            isHrm={true}
                            signatory_details={details?.signatory_details}
                            signatory_history={details?.signatory_history}
                            taskType={details?.signatory_details?.task_type || 'payroll_payment_collection'}
                            onSignatorySuccess={fetchRecord}
                            onBack={() => router.push('/salary/employee-early-payouts')}
                            onDeleteSuccess={() => router.push('/salary/employee-early-payouts')}
                            standaloneActions={submitAction}
                            extraActions={customExtraActions}
                        />

                        <EarlyPayoutAutoClosedNotice record={details} />

                        <Row className="g-3">
                            {/* 1. Overview Card */}
                            <Col xl={12}>
                                <DetailsCard title="Request & Employee Overview">
                                    <Row className="g-3">
                                        <DetailsField
                                            label="Employee Name"
                                            value={
                                                employeeDetails.employee_full_name ||
                                                details?.employee_name
                                            }
                                        />
                                        <DetailsField
                                            label="Employee ID"
                                            value={
                                                employeeDetails.employee_id || details?.employee_id
                                            }
                                            fontMonospace
                                        />
                                        <DetailsField
                                            label="Designation"
                                            value={employeeDetails.designation}
                                        />
                                        <DetailsField
                                            label="Department"
                                            value={employeeDetails.department}
                                        />

                                        <DetailsField
                                            label="Company"
                                            value={employeeDetails.company_name}
                                        />
                                        <DetailsField
                                            label="Payroll Run"
                                            value={
                                                details?.payroll_run_name ||
                                                `Run #${details?.payroll_run}`
                                            }
                                        />
                                        <DetailsField
                                            label="Pay Period"
                                            value={details?.pay_period_name}
                                        />
                                        <DetailsField
                                            label="Payroll Run Status"
                                            value={details?.payroll_run_status}
                                        >
                                            <StatusBadge value={details?.payroll_run_status} />
                                        </DetailsField>

                                        <DetailsField
                                            label="Payout Amount"
                                            value={formatCurrency(details?.amount)}
                                            fontMonospace
                                        />
                                        <DetailsField
                                            label="Status"
                                            value={details?.status}
                                        >
                                            <EarlyPayoutStatusBadge record={details} />
                                        </DetailsField>
                                        <DetailsField
                                            label="Requested At"
                                            value={formatDate(details?.created_at)}
                                        />
                                        <DetailsField
                                            label="Approved By"
                                            value={details?.approved_by_name || '—'}
                                        />

                                        <DetailsField
                                            label="Reason for Early Payout"
                                            value={details?.reason}
                                            xl={6}
                                            lg={6}
                                            md={12}
                                        />
                                        <DetailsField
                                            label="Remarks"
                                            value={details?.remarks}
                                            xl={6}
                                            lg={6}
                                            md={12}
                                        />
                                    </Row>
                                </DetailsCard>
                            </Col>

                            {/* 2. Premium Payroll Snapshot & Breakdown View */}
                            <Col xl={12}>
                                <PayrollBreakdownView
                                    breakdown={details?.payroll_breakdown}
                                    payrollRunName={details?.payroll_run_name || (details?.payroll_run ? `Run #${details.payroll_run}` : '')}
                                    payPeriodName={details?.pay_period_name}
                                    amount={details?.amount}
                                />
                            </Col>
                        </Row>

                        {/* Edit Modal */}
                        <EditEarlyPayoutModal
                            show={editModal.open}
                            onHide={editModal.hide}
                            onSubmit={handleEditSubmit}
                            record={details}
                            submitting={submittingEdit}
                        />

                        {/* Mark As Paid Confirmation Modal */}
                        <ActionConfirmModal
                            show={showMarkAsPaidConfirm}
                            onHide={() => setShowMarkAsPaidConfirm(false)}
                            onConfirm={handleMarkAsPaid}
                            actionName="Mark as Paid"
                            variant="success"
                            icon="solar:check-read-broken"
                            message={`Are you sure you want to mark this early payout of ${formatCurrency(details?.amount)} for ${details?.employee_name || details?.employee_id} as paid?`}
                            submitting={submittingMarkAsPaid}
                        />
                    </>
                )}
            </ModuleStateGuard>
        </PageAccessGuard>
    );
};

export default EmployeeEarlyPayoutDetailsPage;
