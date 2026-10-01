'use client';

import { useCallback, useEffect, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useParams, useSearchParams } from 'next/navigation';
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

import { hrEncashmentApi } from '../utils/hrEncashmentApi';
import EditHREncashmentModal from '../modals/EditHREncashmentModal';

const FEATURE_NAME = 'hr-encashment';

export default function HREncashmentDetailsPage() {
    const params = useParams();
    const searchParams = useSearchParams();
    const recordId = params?.id;
    const companyQuery = searchParams.get('company') || searchParams.get('company_id') || '';

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view', 'create', 'update', 'cancel', 'submit', 'audit-view',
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
            const queryParams = companyQuery ? { company_id: companyQuery } : {};
            const data = await hrEncashmentApi.getById(recordId, queryParams);
            setDetails(data);

            // Fetch employee's current encashable calculations for edit modal
            const empId = data?.employee_details?.employee_id;
            const compId = companyQuery || data?.company_id || data?.company;
            if (empId) {
                try {
                    const encRes = await hrEncashmentApi.getEncashable({
                        company_id: compId,
                        employee_id: empId,
                    });
                    setEncashable(encRes?.encashable || null);
                } catch (_) {}
            }
        } catch (err) {
            showToast(err.message || 'Failed to load encashment details.', 'danger');
        } finally {
            setPageLoading(false);
        }
    }, [recordId, companyQuery]);

    useEffect(() => {
        loadDetails();
    }, [loadDetails]);

    // 3. Edit Handler (Lifecycle updates live on Details page header)
    const handleUpdate = async (formData) => {
        setSubmitting(true);
        try {
            await hrEncashmentApi.update(recordId, formData);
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
                title="Employee Encashment Details"
                message="Loading encashment request details..."
            />
        );
    }

    const employee = details?.employee_details || {};

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            {/* Standard Header with Back button, Status badge, Submit, Cancel, Edit, and Audit History */}
            <DetailsPageHeader
                record={details}
                title={`Encashment Request #${details?.id}`}
                subTitle={`Employee: ${employee.employee_full_name || '—'} (${employee.employee_id || ''}) • Requested: ${details?.created_at ? formatDateText(details.created_at) : '—'}`}
                can={can}
                api={hrEncashmentApi}
                modelName="Encashment Request"
                isHrm={true}
                enableWorkflow={true}
                onWorkflowSuccess={loadDetails}
                setIsEditing={editModal.show}
                fallbackUrl="/leave-management/employee-encashment"
                canSubmit={Boolean(details?.can_submit && can?.submit !== false)}
                canCancel={Boolean(details?.can_cancel && can?.cancel !== false)}
                canUpdate={Boolean(details?.can_edit && can?.update !== false)}
                historyFetchData={() => hrEncashmentApi.getHistory(recordId)}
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

                {/* 3. Remarks & Comments Card */}
                <Col xl={12}>
                    <DetailsCard
                        title="Remarks & Comments"
                        titleIcon="solar:document-text-broken"
                    >
                        <DetailsField
                            label="Comments / Notes"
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

            {/* Edit Modal (Triggered via DetailsPageHeader Edit Action) */}
            <EditHREncashmentModal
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
