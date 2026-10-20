'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Row, Col, Badge } from 'react-bootstrap';
import { useParams, useRouter, useSearchParams } from 'next/navigation';

import PageAccessGuard from '@/components/guards/PageAccessGuard';
import PageTitle from '@/components/ui/PageTitle';
import LoadingComponent from '@/components/ui/LoadingComponent';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

import useModulePermissions from '@/hooks/useModulePermissions';
import { useModal } from '@/hooks/useModalView';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import { showToast } from '@/utils/toast';
import formatDate from '@/utils/formatDate';
import { leaveManagementApi } from '../utils/leaveManagementApi';
import EditLeaveModal from '../modals/EditLeaveModal';
import LeaveSignatoryModal from '../modals/LeaveSignatoryModal';
import LeaveDocumentPreviewModal from '../modals/LeaveDocumentPreviewModal';
import LeaveHistorySection from '../components/LeaveHistorySection';
import LeaveAvailabilitySection from '../components/LeaveAvailabilitySection';
import AppButton from '@/components/ui/AppButton';
import { guideAnchor } from '@/guidance/anchor';

const FEATURE_NAME = 'employee-leave-management';
const LIST_URL = '/leave-management/employee-leave-management';

// Documents arrive as { id, name } only; the file itself is streamed on preview.
const getDocInfo = (doc, idx) => {
    const docName = doc?.name || `Document #${idx + 1}`;

    const ext = docName.split('.').pop()?.toLowerCase() || '';
    const isImage = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg'].includes(ext);

    let icon = 'solar:document-text-bold-duotone';
    let iconBg = 'bg-primary-subtle text-primary';
    let badgeBg = 'primary-subtle';
    let badgeText = 'primary';

    if (['pdf'].includes(ext)) {
        icon = 'solar:file-text-bold-duotone';
        iconBg = 'bg-danger-subtle text-danger';
        badgeBg = 'danger-subtle';
        badgeText = 'danger';
    } else if (isImage) {
        icon = 'solar:gallery-bold-duotone';
        iconBg = 'bg-info-subtle text-info';
        badgeBg = 'info-subtle';
        badgeText = 'info';
    } else if (['doc', 'docx'].includes(ext)) {
        icon = 'solar:document-bold-duotone';
        iconBg = 'bg-primary-subtle text-primary';
        badgeBg = 'primary-subtle';
        badgeText = 'primary';
    } else if (['xls', 'xlsx', 'csv'].includes(ext)) {
        icon = 'solar:table-bold-duotone';
        iconBg = 'bg-success-subtle text-success';
        badgeBg = 'success-subtle';
        badgeText = 'success';
    } else if (['zip', 'rar', '7z'].includes(ext)) {
        icon = 'solar:archive-bold-duotone';
        iconBg = 'bg-warning-subtle text-warning';
        badgeBg = 'warning-subtle';
        badgeText = 'warning';
    }

    return { docName, ext: ext ? ext.toUpperCase() : 'FILE', icon, iconBg, badgeBg, badgeText };
};

const LeaveManagementDetailsPage = () => {
    const params = useParams();
    const router = useRouter();
    const searchParams = useSearchParams();
    const leaveId = params?.id;

    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view',
        'update',
        'export',
        'audit-view',
        'audit-view-model',
    ]);

    const [details, setDetails] = useState(null);
    const [pageLoading, setPageLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [formErrors, setFormErrors] = useState({});
    const [previewDoc, setPreviewDoc] = useState(null);

    const editModal = useModal();
    const signatoryModal = useModal();

    const loadDetails = useCallback(async () => {
        if (!leaveId) return;
        setPageLoading(true);
        try {
            const data = await leaveManagementApi.getById(leaveId);
            setDetails(data);
        } catch (err) {
            showToast(err.message || 'Failed to load leave request details.', 'danger');
            setDetails(null);
        } finally {
            setPageLoading(false);
        }
    }, [leaveId]);

    useEffect(() => {
        loadDetails();
    }, [loadDetails]);

    const handleUpdate = async (recordId, payload) => {
        setSubmitting(true);
        setFormErrors({});
        try {
            await leaveManagementApi.update(recordId || leaveId, payload);
            showToast('Leave request updated successfully.', 'success');
            editModal.hide();
            await loadDetails();
        } catch (err) {
            showToast(err.message || 'Failed to update leave request.', 'danger');
            try {
                const parsed = JSON.parse(err.message);
                if (parsed && typeof parsed === 'object') {
                    setFormErrors(parsed);
                }
            } catch (e) {
                // Ignore parse errors
            }
        } finally {
            setSubmitting(false);
        }
    };

    const recordActions = useRecordActions({
        modelName: 'Leave Request',
        basePath: LIST_URL,
        historyApiFn: leaveManagementApi.getHistory,
        modelHistoryApiFn: leaveManagementApi.getHistory,
        recordLabel: (row) =>
            row?.employee?.employee_full_name
                ? `${row.employee.employee_full_name} (${row.employee.employee_id}) - ${row.leave_policy?.leave_type || 'Leave'}`
                : `#${row?.id || leaveId}`,
    });

    const companyId = searchParams.get('company_id') || searchParams.get('company') || '';

    const handleBack = () => {
        router.push(`${LIST_URL}${companyId ? `?company=${companyId}` : ''}`);
    };

    if (permissionsLoading || pageLoading) {
        return (
            <LoadingComponent
                subName="Leave Management"
                title="Leave Request Details"
                message={permissionsLoading ? 'Checking Permissions...' : 'Loading Details...'}
            />
        );
    }

    const employee = details?.employee || {};
    const policy = details?.leave_policy || {};
    const approvals = Array.isArray(details?.approvals) ? details.approvals : [];
    const documents = Array.isArray(details?.documents) ? details.documents : [];

    const signatoryButton = (
        <>
            {approvals.length > 0 && (
                <AppButton
                    {...guideAnchor('employee-leave-management/detail.signatories_button')}
                    variant="soft-primary"
                    size="sm"
                    icon="solar:users-group-two-rounded-broken"
                    onClick={signatoryModal.show}
                >
                    Signatory Approvals
                </AppButton>
            )}
        </>
    );

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <PageTitle title={`Leave Request #${leaveId}`} />

            <DetailsPageHeader
                record={{
                    ...details,
                    id: details?.id,
                    can_cancel: details?.can_cancel,
                    can_update: details?.can_update,
                    can_edit: details?.can_update,
                }}
                showSignatory={false}
                standaloneActions={signatoryButton}
                title={policy.leave_type || 'Leave Request'}
                subTitle={
                    details
                        ? `Period: ${formatDate(details.leave_start_date, '—')} to ${formatDate(details.leave_end_date, '—')} (${details.leave_days} ${details.leave_days === 1 ? 'Day' : 'Days'})`
                        : ''
                }
                can={can}
                api={leaveManagementApi}
                modelName="Leave Request"
                fallbackUrl={LIST_URL}
                setIsEditing={editModal.show}
                canUpdate={Boolean(can.update && details?.can_update)}
                canExport={Boolean(can.export)}
                onWorkflowSuccess={loadDetails}
                canDelete={false}
                guideKey="employee-leave-management/detail"
                guideId="employee-leave-management/detail.header"
                historyFetchData={() => leaveManagementApi.getHistory(leaveId)}
            />

            <LeaveSignatoryModal
                show={signatoryModal.open}
                onHide={signatoryModal.hide}
                approvals={approvals}
                leaveId={leaveId}
                status={details?.status}
                onActionSuccess={loadDetails}
            />

            <Row className="g-3">
                {/* Employee Details */}
                <Col {...guideAnchor('employee-leave-management/detail.employee')} lg={6}>
                    <DetailsCard title="Employee Details" className="h-100">
                        <DetailsField label="Employee ID" value={employee.employee_id} xl={6} lg={6} md={6} sm={6} fontMonospace />
                        <DetailsField label="Name" value={employee.employee_full_name} xl={6} lg={6} md={6} sm={6} />
                        <DetailsField label="Designation" value={employee.employee_designation} xl={6} lg={6} md={6} sm={6} />
                        <DetailsField label="Department" value={employee.employee_department} xl={6} lg={6} md={6} sm={6} />
                        <DetailsField label="Location" value={employee.employee_working_location} xl={6} lg={6} md={6} sm={6} />
                    </DetailsCard>
                </Col>

                {/* Leave Details */}
                <Col {...guideAnchor('employee-leave-management/detail.leave')} lg={6}>
                    <DetailsCard title="Leave Details" className="h-100">
                        <DetailsField label="Leave Type" value={policy.leave_type} xl={6} lg={6} md={6} sm={6} />
                        <DetailsField
                            label="Total Days"
                            value={`${details?.leave_days ?? 0} ${details?.leave_days === 1 ? 'Day' : 'Days'}`}
                            xl={6} lg={6} md={6} sm={6}
                        />
                        <DetailsField label="Leave From" value={formatDate(details?.leave_start_date, '—')} xl={6} lg={6} md={6} sm={6} />
                        <DetailsField label="Leave To" value={formatDate(details?.leave_end_date, '—')} xl={6} lg={6} md={6} sm={6} />
                        <DetailsField label="Reason" xl={12} lg={12} md={12} sm={12}>
                            <div className="fs-13 text-body-emphasis" style={{ whiteSpace: 'pre-wrap' }}>
                                {details?.leave_reason || '—'}
                            </div>
                        </DetailsField>
                        <DetailsField label="Documents" xl={12} lg={12} md={12} sm={12}>
                            {documents.length === 0 ? (
                                <span className="text-body-emphasis fs-13 fw-semibold">—</span>
                            ) : (
                                <div className="d-flex flex-column gap-2" {...guideAnchor('employee-leave-management/detail.documents')}>
                                    {documents.map((doc, idx) => {
                                        const { docName, ext, icon, iconBg, badgeBg, badgeText } = getDocInfo(doc, idx);
                                        return (
                                            <div
                                                key={doc?.id ?? idx}
                                                role="button"
                                                tabIndex={0}
                                                className="p-2 rounded-2 border bg-light d-flex align-items-center justify-content-between"
                                                title="Preview document"
                                                onClick={() => setPreviewDoc(doc)}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter' || e.key === ' ') {
                                                        e.preventDefault();
                                                        setPreviewDoc(doc);
                                                    }
                                                }}
                                            >
                                                <div className="d-flex align-items-center gap-2 overflow-hidden me-2">
                                                    <div
                                                        className={`rounded-2 d-flex align-items-center justify-content-center flex-shrink-0 ${iconBg}`}
                                                        style={{ width: '34px', height: '34px' }}
                                                    >
                                                        <IconifyIcon icon={icon} className="fs-18" />
                                                    </div>
                                                    <span className="fw-semibold text-dark text-truncate fs-13" title={docName}>
                                                        {docName}
                                                    </span>
                                                    <Badge bg={badgeBg} text={badgeText} className="px-2 py-0.5 fs-10 fw-semibold text-uppercase flex-shrink-0">
                                                        {ext}
                                                    </Badge>
                                                </div>
                                                <IconifyIcon icon="solar:eye-broken" className="fs-16 text-primary flex-shrink-0" />
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </DetailsField>
                    </DetailsCard>
                </Col>

                {/* Leave History */}
                <Col xs={12}>
                    <LeaveHistorySection leaveId={leaveId} companyId={companyId} />
                </Col>

                {/* Availability */}
                <Col xs={12}>
                    <LeaveAvailabilitySection leaveId={leaveId} refreshKey={details} />
                </Col>
            </Row>

            {/* Edit Leave Request Modal */}
            <EditLeaveModal
                show={editModal.open}
                onHide={editModal.hide}
                onSubmit={handleUpdate}
                record={details}
                submitting={submitting}
                formErrors={formErrors}
            />

            {/* Supporting Document Preview Modal */}
            <LeaveDocumentPreviewModal
                show={Boolean(previewDoc)}
                onHide={() => setPreviewDoc(null)}
                leaveId={leaveId}
                document={previewDoc}
            />

            <ModuleActionModals recordActions={recordActions} />
        </PageAccessGuard>
    );
};

export default LeaveManagementDetailsPage;
