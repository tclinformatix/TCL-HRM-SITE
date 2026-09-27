'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Col, Row, Badge } from 'react-bootstrap';
import { useParams, useRouter } from 'next/navigation';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import PageTitle from '@/components/ui/PageTitle';
import LoadingComponent from '@/components/ui/LoadingComponent';
import useModulePermissions from '@/hooks/useModulePermissions';
import { useModal } from '@/hooks/useModalView';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import SignatoryCard from '@/components/signatory/SignatoryCard';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import StatusBadge from '@/components/ui/StatusBadge';
import formatDateText from '@/utils/formatDateText';
import { formatCurrency } from '@/utils/numberFormatter';
import { showToast } from '@/utils/toast';

import { resignationApi } from '../utils/resignationApi';
import EditResignationModal from '../modals/EditResignationModal';

const FEATURE_NAME = 'employee-resignation-management';

export default function ResignationDetailsPage() {
    const params = useParams();
    const router = useRouter();
    const recordId = params?.id;

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view', 'update', 'cancel', 'submit', 'audit-view',
    ]);

    // 2. States & Modals
    const [details, setDetails] = useState(null);
    const [pageLoading, setPageLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [actionLoading, setActionLoading] = useState(false);
    const editModal = useModal();

    // 3. Dropdown Options for Edit Modal
    const [staticUtils, setStaticUtils] = useState({
        reasonOptions: [],
        noticePeriodOptions: [],
    });

    const loadDetails = useCallback(async () => {
        if (!recordId) return;
        setPageLoading(true);
        try {
            const data = await resignationApi.getById(recordId);
            setDetails(data);
        } catch (err) {
            showToast(err.message || 'Failed to load resignation details.', 'danger');
        } finally {
            setPageLoading(false);
        }
    }, [recordId]);

    const loadUtils = useCallback(async () => {
        try {
            const res = await resignationApi.getUtils({ static: 'true' }).catch(() => ({}));
            const reasonOptions = Object.entries(res?.resignation_reason || {}).map(([val, lbl]) => ({
                value: val,
                label: lbl,
            }));
            const noticePeriodOptions = Object.entries(res?.notice_period || {}).map(([val, lbl]) => ({
                value: val,
                label: lbl,
            }));
            setStaticUtils({ reasonOptions, noticePeriodOptions });
        } catch (_) {}
    }, []);

    useEffect(() => {
        loadDetails();
        loadUtils();
    }, [loadDetails, loadUtils]);

    // 4. Action Handlers (Edit, Submit, Cancel)
    const handleUpdate = async (formData) => {
        setSubmitting(true);
        try {
            await resignationApi.update(recordId, formData);
            showToast('Resignation request updated successfully.', 'success');
            editModal.hide();
            await loadDetails();
        } catch (err) {
            showToast(err.message || 'Failed to update resignation request.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const handleSubmitWorkflow = async () => {
        setActionLoading(true);
        try {
            await resignationApi.submit(recordId);
            showToast('Resignation request submitted for approval successfully.', 'success');
            await loadDetails();
        } catch (err) {
            showToast(err.message || 'Failed to submit resignation request.', 'danger');
        } finally {
            setActionLoading(false);
        }
    };

    const handleCancelWorkflow = async () => {
        if (!window.confirm('Are you sure you want to cancel this resignation request?')) return;
        setActionLoading(true);
        try {
            await resignationApi.cancel(recordId);
            showToast('Resignation request cancelled successfully.', 'success');
            await loadDetails();
        } catch (err) {
            showToast(err.message || 'Failed to cancel resignation request.', 'danger');
        } finally {
            setActionLoading(false);
        }
    };

    const recordActions = useRecordActions({
        modelName: 'Resignation Request',
        basePath: '/offboarding/resignations',
        historyApiFn: resignationApi.getHistory,
        recordLabel: (row) =>
            row?.employee_details?.employee_full_name || row?.employee_details?.name || 'Resignation Request',
    });

    if (permissionsLoading || pageLoading || !details) {
        return (
            <LoadingComponent
                subName="Offboarding"
                title="Resignation Details"
                message="Loading resignation details..."
            />
        );
    }

    const employee = details?.employee_details || {};
    const isDraft = String(details?.status || '').toLowerCase() === 'draft';
    const isPending = String(details?.status || '').toLowerCase() === 'pending';

    const canEdit = can.update && (details?.can_edit !== false && (isDraft || details?.can_edit === true));
    const canCancel = can.cancel && (details?.can_cancel !== false && (isDraft || isPending || details?.can_cancel === true));
    const canSubmit = can.submit && (details?.can_submit !== false && (isDraft || details?.can_submit === true));

    const extraActions = [];
    if (canSubmit) {
        extraActions.push({
            key: 'submit',
            label: 'Submit Resignation',
            icon: 'solar:plain-2-bold-duotone',
            variant: 'soft-primary',
            onClick: handleSubmitWorkflow,
            loading: actionLoading,
        });
    }
    if (canCancel) {
        extraActions.push({
            key: 'cancel',
            label: 'Cancel Resignation',
            icon: 'solar:close-circle-broken',
            variant: 'soft-danger',
            onClick: handleCancelWorkflow,
            loading: actionLoading,
        });
    }

    const fullName = employee?.employee_full_name || employee?.name || 'Employee';
    const employeeId = employee?.employee_id || '';

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <DetailsPageHeader
                record={details}
                title={`${fullName} - Resignation`}
                subTitle={`ID: ${employeeId || '—'} | Submitted: ${details?.submission_date ? formatDateText(details.submission_date) : '—'}`}
                can={can}
                canUpdate={canEdit}
                canDelete={false}
                showDelete={false}
                api={resignationApi}
                modelName="Resignation Request"
                setIsEditing={editModal.show}
                fallbackUrl="/offboarding/resignations"
                historyFetchData={() => resignationApi.getHistory(recordId)}
                extraActions={extraActions}
            />

            <Row className="g-3">
                {/* 1. Employee Profile Summary Card */}
                <Col xl={12}>
                    <DetailsCard
                        title="Employee Profile"
                        titleIcon="solar:user-id-broken"
                    >
                        <DetailsField label="Full Name" value={fullName} />
                        <DetailsField label="Employee ID" value={employeeId} fontMonospace />
                        <DetailsField label="Department" value={employee?.employee_department_name || employee?.department || '—'} />
                        <DetailsField label="Designation" value={employee?.employee_designation_name || employee?.designation || '—'} />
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
                            value={details?.standard_notice_period_days !== null && details?.standard_notice_period_days !== undefined ? `${details.standard_notice_period_days} Days` : '—'}
                            fontMonospace
                        />
                        <DetailsField
                            label="Actual Notice Period"
                            value={details?.actual_notice_period_days !== null && details?.actual_notice_period_days !== undefined ? `${details.actual_notice_period_days} Days` : '—'}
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

                {/* 3. Reason Details & Remarks Card */}
                <Col xl={12}>
                    <DetailsCard
                        title="Statement & Comments"
                        titleIcon="solar:document-text-broken"
                    >
                        <DetailsField
                            label="Reason Details"
                            xl={12}
                            lg={12}
                            md={12}
                            sm={12}
                        >
                            {details?.reason_details ? (
                                <div style={{ whiteSpace: 'pre-wrap', lineHeight: '1.6' }} className="text-body fs-13">
                                    {details.reason_details}
                                </div>
                            ) : (
                                <span className="text-muted fs-12">No detailed reason statement provided.</span>
                            )}
                        </DetailsField>

                        <DetailsField
                            label="Employee Comments"
                            xl={12}
                            lg={12}
                            md={12}
                            sm={12}
                        >
                            {details?.employee_comments ? (
                                <div style={{ whiteSpace: 'pre-wrap', lineHeight: '1.6' }} className="text-body fs-13">
                                    {details.employee_comments}
                                </div>
                            ) : (
                                <span className="text-muted fs-12">No remarks provided.</span>
                            )}
                        </DetailsField>

                        <DetailsField
                            label="Attached Resignation Letter"
                            xl={12}
                            lg={12}
                            md={12}
                            sm={12}
                        >
                            {details?.resignation_letter ? (
                                <a
                                    href={details.resignation_letter}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="btn btn-sm btn-soft-primary d-inline-flex align-items-center gap-1.5"
                                >
                                    <IconifyIcon icon="solar:file-download-broken" className="fs-16" />
                                    <span>Download Resignation Letter</span>
                                </a>
                            ) : (
                                <span className="text-muted fs-12">No document attached</span>
                            )}
                        </DetailsField>
                    </DetailsCard>
                </Col>

                {/* 4. Signatory / Approvals Section */}
                {details?.signatory_details && (
                    <Col xl={12}>
                        <SignatoryCard
                            signatoryDetails={details.signatory_details}
                            signatoryHistory={details.signatory_history}
                        />
                    </Col>
                )}
            </Row>

            {/* Edit Modal (Active exclusively on Details Page) */}
            <EditResignationModal
                show={editModal.open}
                onHide={editModal.hide}
                onSubmit={handleUpdate}
                record={details}
                reasonOptions={staticUtils.reasonOptions}
                noticePeriodOptions={staticUtils.noticePeriodOptions}
                submitting={submitting}
            />

            {/* Global Record History Modals */}
            <ModuleActionModals recordActions={recordActions} />
        </PageAccessGuard>
    );
}
