'use client';

import { useCallback, useEffect, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useParams, useRouter } from 'next/navigation';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import LoadingComponent from '@/components/ui/LoadingComponent';
import useModulePermissions from '@/hooks/useModulePermissions';
import { useModal } from '@/hooks/useModalView';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import SignatoryCard, { hasSignatoryData } from '@/components/signatory/SignatoryCard';
import StatusBadge from '@/components/ui/StatusBadge';
import formatDateText from '@/utils/formatDateText';
import { showToast } from '@/utils/toast';

import { workingLocationTransferManagementApi } from '../utils/workingLocationTransferManagementApi';
import EditWorkingLocationTransferManagementModal from '../modals/EditWorkingLocationTransferManagementModal';

const FEATURE_NAME = 'employee-working-location-transfer-management';

export default function WorkingLocationTransferManagementDetailsPage() {
    const params = useParams();
    const router = useRouter();
    const recordId = params?.id;

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view',
        'create',
        'update',
        'delete',
        'cancel',
        'submit',
        'audit-view',
        'audit-view-model',
    ]);

    // 2. States & Modals
    const [details, setDetails] = useState(null);
    const [companyId, setCompanyId] = useState('');
    const [pageLoading, setPageLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const editModal = useModal();

    const loadDetails = useCallback(async () => {
        if (!recordId) return;
        setPageLoading(true);
        try {
            const data = await workingLocationTransferManagementApi.getById(recordId);
            setDetails(data);
            if (data?.company_id || data?.company) {
                setCompanyId(String(data.company_id || data.company));
            }
        } catch (err) {
            showToast(err.message || 'Failed to load transfer details.', 'danger');
        } finally {
            setPageLoading(false);
        }
    }, [recordId]);

    const loadUtils = useCallback(async () => {
        try {
            const res = await workingLocationTransferManagementApi.getUtils({ static: 'true' });
            if (res?.companies?.[0]?.id) {
                setCompanyId((prev) => prev || String(res.companies[0].id));
            }
        } catch (_) {
            // Silently handle utils fetch error
        }
    }, []);

    useEffect(() => {
        loadDetails();
        loadUtils();
    }, [loadDetails, loadUtils]);

    // 3. Action Handlers (Edit & Delete)
    const handleUpdate = async (formData) => {
        setSubmitting(true);
        try {
            await workingLocationTransferManagementApi.update(recordId, formData);
            showToast('Transfer record updated successfully.', 'success');
            editModal.hide();
            await loadDetails();
        } catch (err) {
            showToast(err.message || 'Failed to update transfer record.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const handleDeleteSuccess = () => {
        showToast('Transfer record deleted successfully.', 'success');
        router.push('/employees/employee-working-location-transfer-management');
    };

    if (permissionsLoading || pageLoading || !details) {
        return (
            <LoadingComponent
                subName="Employees"
                title="Working Location Transfer Details"
                message="Loading location transfer details..."
            />
        );
    }

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <DetailsPageHeader
                record={details}
                title="Working Location Transfer"
                subTitle={`Employee: ${details?.employee_details?.employee_full_name || '—'} (${details?.employee_details?.employee_id || '—'}) | Effective Date: ${details?.transfer_date ? formatDateText(details.transfer_date) : '—'} | Status: ${details?.status_display || details?.status || '—'}`}
                can={can}
                api={workingLocationTransferManagementApi}
                modelName="Working Location Transfer"
                isHrm={true}
                enableWorkflow={true}
                onWorkflowSuccess={loadDetails}
                setIsEditing={editModal.show}
                canUpdate={details?.can_edit !== false && can.update}
                canDelete={details?.can_delete !== false && can.delete}
                canCancel={details?.can_cancel !== false}
                canSubmit={details?.can_submit !== false}
                signatory_details={details?.signatory_details}
                signatory_history={details?.signatory_history}
                onDeleteSuccess={handleDeleteSuccess}
                fallbackUrl="/employees/employee-working-location-transfer-management"
            />

            <Row className="g-3">
                {/* 1. Transfer Route & Schedule Card */}
                <Col xl={12}>
                    <DetailsCard
                        title="Transfer Route & Schedule"
                        titleIcon="solar:routing-2-broken"
                    >
                        <DetailsField label="Status">
                            <StatusBadge value={details?.status_display || details?.status} />
                        </DetailsField>

                        <DetailsField label="Transfer Applied">
                            {details?.transfer_applied ? (
                                <span className="badge bg-success-subtle text-success border border-success-subtle px-2 py-1 fs-12">
                                    Applied
                                </span>
                            ) : (
                                <span className="badge bg-secondary-subtle text-secondary border border-secondary-subtle px-2 py-1 fs-12">
                                    Pending / Not Applied
                                </span>
                            )}
                        </DetailsField>

                        <DetailsField
                            label="Transfer Effective Date"
                            value={details?.transfer_date ? formatDateText(details.transfer_date) : '—'}
                            fontMonospace
                        />

                        <DetailsField label="Current Location">
                            {details?.current_location_details ? (
                                <div>
                                    <div className="fw-semibold text-dark">
                                        {details.current_location_details.name}
                                    </div>
                                    {details.current_location_details.location_code && (
                                        <div className="text-muted fs-11 font-monospace">
                                            {details.current_location_details.location_code}
                                        </div>
                                    )}
                                </div>
                            ) : (
                                '—'
                            )}
                        </DetailsField>

                        <DetailsField label="Destination Location">
                            {details?.transferred_location_details ? (
                                <div>
                                    <div className="fw-semibold text-primary">
                                        {details.transferred_location_details.name}
                                    </div>
                                    {details.transferred_location_details.location_code && (
                                        <div className="text-muted fs-11 font-monospace">
                                            {details.transferred_location_details.location_code}
                                        </div>
                                    )}
                                </div>
                            ) : (
                                '—'
                            )}
                        </DetailsField>

                        <DetailsField
                            label="Requested At"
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

                {/* 2. Reason & Justification Card */}
                <Col xl={12}>
                    <DetailsCard
                        title="Transfer Reason & Justification"
                        titleIcon="solar:document-text-broken"
                    >
                        <DetailsField
                            label="Reason Statement"
                            xl={12}
                            lg={12}
                            md={12}
                            sm={12}
                        >
                            {details?.reason ? (
                                <div
                                    style={{ whiteSpace: 'pre-wrap', lineHeight: '1.6' }}
                                    className="text-body fs-13"
                                >
                                    {details.reason}
                                </div>
                            ) : (
                                <span className="text-muted fs-12">No specific reason statement provided.</span>
                            )}
                        </DetailsField>
                    </DetailsCard>
                </Col>

                {/* 3. Employee & Initiator Profile Card */}
                <Col xl={12}>
                    <DetailsCard
                        title="Employee & Initiator Profile"
                        titleIcon="solar:user-id-broken"
                    >
                        <DetailsField
                            label="Employee Name"
                            value={details?.employee_details?.employee_full_name || '—'}
                        />

                        <DetailsField
                            label="Employee ID"
                            value={details?.employee_details?.employee_id || '—'}
                            fontMonospace
                        />

                        <DetailsField
                            label="Department"
                            value={details?.employee_details?.employee_department_name || '—'}
                        />

                        <DetailsField
                            label="Designation"
                            value={details?.employee_details?.employee_designation_name || '—'}
                        />

                        <DetailsField
                            label="Employment Status"
                            value={details?.employee_details?.employee_status || '—'}
                        />

                        <DetailsField
                            label="Initiated By"
                            value={
                                details?.initiated_by_details?.employee_full_name
                                    ? `${details.initiated_by_details.employee_full_name} (${details.initiated_by_details.employee_id || '—'})`
                                    : '—'
                            }
                        />
                    </DetailsCard>
                </Col>

                {/* 4. Signatory Approval Workflow Card (if present) */}
                {hasSignatoryData(details?.signatory_details) && (
                    <Col xl={12}>
                        <SignatoryCard
                            signatoryData={details.signatory_details}
                            isHrm={true}
                            onActionSuccess={loadDetails}
                        />
                    </Col>
                )}
            </Row>

            {/* Edit Transfer Record Modal */}
            <EditWorkingLocationTransferManagementModal
                show={editModal.open}
                onHide={editModal.hide}
                onSubmit={handleUpdate}
                record={details}
                companyId={companyId}
                submitting={submitting}
            />
        </PageAccessGuard>
    );
}
