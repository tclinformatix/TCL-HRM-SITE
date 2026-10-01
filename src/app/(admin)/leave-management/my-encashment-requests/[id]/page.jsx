'use client';

import { useCallback, useEffect, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useParams } from 'next/navigation';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import LoadingComponent from '@/components/ui/LoadingComponent';
import useModulePermissions from '@/hooks/useModulePermissions';
import { useModal } from '@/hooks/useModalView';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import StatusBadge from '@/components/ui/StatusBadge';
import formatDateText from '@/utils/formatDateText';
import { formatCurrency } from '@/utils/numberFormatter';
import { showToast } from '@/utils/toast';

import { employeeEncashmentApi } from '../utils/employeeEncashmentApi';
import EditEncashmentRequestModal from '../modals/EditEncashmentRequestModal';

const FEATURE_NAME = 'employee-encashment';

export default function EncashmentRequestDetailsPage() {
    const params = useParams();
    const recordId = params?.id;

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view', 'create', 'update', 'cancel', 'submit',
    ]);

    // 2. States & Modals
    const [details, setDetails] = useState(null);
    const [encashable, setEncashable] = useState(null);
    const [pageLoading, setPageLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const editModal = useModal();

    const loadDetails = useCallback(async () => {
        if (!recordId) return;
        setPageLoading(true);
        try {
            const data = await employeeEncashmentApi.getById(recordId);
            setDetails(data);
        } catch (err) {
            showToast(err.message || 'Failed to load encashment details.', 'danger');
        } finally {
            setPageLoading(false);
        }
    }, [recordId]);

    const loadEncashable = useCallback(async () => {
        try {
            const res = await employeeEncashmentApi.getEncashable().catch(() => ({}));
            setEncashable(res?.encashable || null);
        } catch (_) { }
    }, []);

    useEffect(() => {
        loadDetails();
        loadEncashable();
    }, [loadDetails, loadEncashable]);

    // 3. Edit Handler (Lifecycle updates live on Details page header)
    const handleUpdate = async (formData) => {
        setSubmitting(true);
        try {
            await employeeEncashmentApi.update(recordId, formData);
            showToast('Encashment request updated successfully.', 'success');
            editModal.hide();
            await loadDetails();
        } catch (err) {
            let errorText = err.message || 'Failed to update encashment request.';
            try {
                const parsed = JSON.parse(err.message);
                if (parsed.non_field_errors) {
                    errorText = Array.isArray(parsed.non_field_errors)
                        ? parsed.non_field_errors.join('; ')
                        : parsed.non_field_errors;
                } else if (parsed.detail || parsed.error) {
                    errorText = parsed.detail || parsed.error;
                }
            } catch (_) {}
            showToast(errorText, 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    if (permissionsLoading || pageLoading || !details) {
        return (
            <LoadingComponent
                subName="Leave Management"
                title="Encashment Request Details"
                message="Loading encashment request details..."
            />
        );
    }

    const employee = details?.employee_details || {};

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            {/* Header with Back button, Status badge, Submit, Cancel, and Edit Actions */}
            <DetailsPageHeader
                record={details}
                title={`Encashment Request #${details?.id}`}
                subTitle={`Requested: ${details?.created_at ? formatDateText(details.created_at) : '—'}`}
                can={can}
                api={employeeEncashmentApi}
                modelName="Encashment Request"
                isHrm={true}
                enableWorkflow={true}
                onWorkflowSuccess={loadDetails}
                setIsEditing={editModal.show}
                fallbackUrl="/leave-management/my-encashment-requests"
                canSubmit={Boolean(details?.can_submit && can?.submit !== false)}
                canCancel={Boolean(details?.can_cancel && can?.cancel !== false)}
                canUpdate={Boolean(details?.can_edit && can?.update !== false)}
                showDelete={false}
            />

            <Row className="g-3">
                {/* 1. Request Overview Card */}
                <Col xl={12}>
                    <DetailsCard
                        title="Encashment Request Overview"
                        titleIcon="solar:wallet-money-broken"
                    >
                        <DetailsField label="Status">
                            <StatusBadge value={details?.status_display || details?.status} />
                        </DetailsField>

                        <DetailsField
                            label="Days Requested"
                            value={
                                details?.number_of_days_requested !== null && details?.number_of_days_requested !== undefined
                                    ? `${details.number_of_days_requested} ${Number(details.number_of_days_requested) === 1 ? 'Day' : 'Days'}`
                                    : '—'
                            }
                            fontMonospace
                        />

                        <DetailsField
                            label="Total Amount Encashed"
                            value={formatCurrency(details?.total_amount_encashed ?? 0)}
                            fontMonospace
                        />

                        <DetailsField
                            label="Request Origin"
                            value={
                                details?.created_by_hr ? (
                                    <span className="badge bg-warning-subtle text-warning border border-warning-subtle fs-11">
                                        HR Initiated
                                    </span>
                                ) : (
                                    <span className="badge bg-info-subtle text-info border border-info-subtle fs-11">
                                        Employee Self-Service
                                    </span>
                                )
                            }
                        />

                        <DetailsField
                            label="Submission Date"
                            value={details?.created_at ? formatDateText(details.created_at) : '—'}
                            fontMonospace
                        />

                        <DetailsField
                            label="Last Updated"
                            value={details?.updated_at ? formatDateText(details.updated_at) : '—'}
                            fontMonospace
                        />
                    </DetailsCard>
                </Col>

                {/* 2. Employee Profile Card */}
                <Col xl={12}>
                    <DetailsCard
                        title="Employee Information"
                        titleIcon="solar:user-id-broken"
                    >
                        <DetailsField
                            label="Employee ID"
                            value={employee.employee_id || '—'}
                            fontMonospace
                        />
                        <DetailsField
                            label="Full Name"
                            value={employee.employee_full_name || '—'}
                        />
                        <DetailsField
                            label="Department"
                            value={employee.employee_department_name || '—'}
                        />
                        <DetailsField
                            label="Designation"
                            value={employee.employee_designation_name || '—'}
                        />
                        <DetailsField
                            label="Employment Status"
                            value={
                                employee.employee_status ? (
                                    <span className="badge bg-success-subtle text-success border border-success-subtle fs-11">
                                        {employee.employee_status}
                                    </span>
                                ) : '—'
                            }
                        />
                    </DetailsCard>
                </Col>

                {/* 3. Employee Remarks & Comments Card */}
                <Col xl={12}>
                    <DetailsCard
                        title="Employee Comments & Remarks"
                        titleIcon="solar:document-text-broken"
                    >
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
                                <span className="text-muted fs-12">No comments or remarks provided.</span>
                            )}
                        </DetailsField>
                    </DetailsCard>
                </Col>
            </Row>

            {/* Edit Modal (Controlled via DetailsPageHeader Edit Action) */}
            <EditEncashmentRequestModal
                show={editModal.open}
                onHide={editModal.hide}
                onSubmit={handleUpdate}
                record={details}
                encashable={encashable}
                submitting={submitting}
            />
        </PageAccessGuard>
    );
}
