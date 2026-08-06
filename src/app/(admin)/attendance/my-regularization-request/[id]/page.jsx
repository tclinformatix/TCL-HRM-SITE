'use client';

import { useCallback, useEffect, useState, useMemo } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import PageTitle from '@/components/ui/PageTitle';
import LoadingComponent from '@/components/ui/LoadingComponent';
import useModulePermissions from '@/hooks/useModulePermissions';
import SignatoryCard from '@/components/signatory/SignatoryCard';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import AppButton from '@/components/ui/AppButton';
import { useModal } from '@/hooks/useModalView';
import { myRegularizationRequestApi } from '../utils/myRegularizationRequestApi';
import { showToast } from '@/utils/toast';
import EditMyRegularizationRequestModal from '../modals/EditMyRegularizationRequestModal';
import formatDate from '@/utils/formatDate';
import formatTime from '@/utils/formatTime';
import StatusBadge from '@/components/ui/StatusBadge';

const MyRegularizationRequestDetailsPage = () => {
    const params = useParams();
    const router = useRouter();
    const searchParams = useSearchParams();
    const requestId = params?.id;
    const companyId = searchParams.get('company') || searchParams.get('company_id') || '';

    const FEATURE_NAME = 'attendance-regularization-request';
    const customActions = useMemo(() => ['view', 'create', 'update', 'delete', 'audit-view', 'submit'], []);
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, customActions);

    const [details, setDetails] = useState(null);
    const [pageLoading, setPageLoading] = useState(true);
    const [updating, setUpdating] = useState(false);
    const [submittingAction, setSubmittingAction] = useState(false);

    const editModal = useModal();

    const loadRequestDetails = useCallback(async () => {
        if (!requestId) return;
        setPageLoading(true);
        try {
            const data = await myRegularizationRequestApi.getDetail(requestId);
            setDetails(data);
        } catch (err) {
            showToast(err.message || 'Failed to load request details', 'danger');
        } finally {
            setPageLoading(false);
        }
    }, [requestId]);

    useEffect(() => {
        loadRequestDetails();
    }, [loadRequestDetails]);

    const handleBack = () => {
        router.push(`/attendance/my-regularization-request?company_id=${companyId}`);
    };

    const handleUpdate = async (id, payload) => {
        setUpdating(true);
        try {
            await myRegularizationRequestApi.update(id, payload);
            showToast('Regularization request updated successfully', 'success');
            editModal.hide();
            loadRequestDetails();
        } catch (err) {
            showToast(err.message || 'Failed to update request', 'danger');
        } finally {
            setUpdating(false);
        }
    };

    const handleDelete = async () => {
        if (!requestId) return;
        try {
            await myRegularizationRequestApi.delete(requestId);
            showToast('Regularization request deleted successfully', 'success');
            handleBack();
        } catch (err) {
            showToast(err.message || 'Failed to delete request', 'danger');
        }
    };

    const handleSubmitRequest = async () => {
        if (!requestId) return;
        setSubmittingAction(true);
        try {
            await myRegularizationRequestApi.submit(requestId);
            showToast('Regularization request submitted for approval', 'success');
            loadRequestDetails();
        } catch (err) {
            showToast(err.message || 'Failed to submit request', 'danger');
        } finally {
            setSubmittingAction(false);
        }
    };

    const extraActions = useMemo(() => {
        if (details?.can_submit) {
            return (
                <AppButton
                    variant="soft-success"
                    size="sm"
                    onClick={handleSubmitRequest}
                    icon="solar:check-circle-bold"
                    disabled={submittingAction}
                >
                    Submit Request
                </AppButton>
            );
        }
        return null;
    }, [details?.can_submit, submittingAction]);

    const fallbackUrl = `/attendance/my-regularization-request?company_id=${companyId}`;

    if (pageLoading || permissionsLoading) {
        return <LoadingComponent />;
    }

    const reg = details?.regularization_details || {};
    const att = details?.attendance_details || {};
    const emp = details?.employee_details || {};
    const apr = details?.approval_details || {};

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <PageTitle title="Regularization Request Details" />

            <DetailsPageHeader
                record={{
                    ...details,
                    id: details?.id,
                    status: details?.regularization_details?.status,
                }}
                title={emp.employee_full_name || 'Regularization Request'}
                can={can}
                api={myRegularizationRequestApi}
                modelName="My Regularization Request"
                setIsEditing={editModal.show}
                fallbackUrl={fallbackUrl}
                onDelete={handleDelete}
                onDeleteSuccess={handleBack}
                historyFetchData={() => myRegularizationRequestApi.getHistory(requestId)}
                historyModelName={`Regularization Request #${details?.id}`}
                canUpdate={can.update && details?.can_edit}
                canDelete={can.delete && details?.can_delete}
                deleteItemName={reg.date}
                extraActions={extraActions}
                subTitle={details ? `Employee ID: ${emp.employee_id || '—'} | Date: ${formatDate(reg.date || att.date, '—')}` : ''}
            />

            <Row className="g-3">
                {/* Left Side: Employee & Original Attendance Info */}
                <Col lg={6} md={12}>
                    <DetailsCard title="Employee & Current Attendance">
                        <DetailsField
                            label="Employee Name"
                            value={emp.employee_full_name}
                            xl={6} lg={6} md={12} sm={12}
                        />
                        <DetailsField
                            label="Employee ID"
                            value={emp.employee_id}
                            xl={6} lg={6} md={12} sm={12}
                        />
                        <DetailsField
                            label="Department"
                            value={emp.employee_department}
                            xl={6} lg={6} md={12} sm={12}
                        />
                        <DetailsField
                            label="Designation"
                            value={emp.employee_designation}
                            xl={6} lg={6} md={12} sm={12}
                        />
                        <DetailsField
                            label="Attendance Date"
                            value={formatDate(att.date, '—')}
                            xl={6} lg={6} md={12} sm={12}
                        />
                        <DetailsField
                            label="Current Status"
                            value={att.status ? <StatusBadge value={att.status} /> : '—'}
                            xl={6} lg={6} md={12} sm={12}
                        />
                        <DetailsField
                            label="Current Check-in"
                            value={att.check_in_time ? formatTime(att.check_in_time) : '—'}
                            xl={6} lg={6} md={12} sm={12}
                        />
                        <DetailsField
                            label="Current Check-out"
                            value={att.check_out_time ? formatTime(att.check_out_time) : '—'}
                            xl={6} lg={6} md={12} sm={12}
                        />
                        <DetailsField
                            label="Check-in Location"
                            value={att.check_in_location}
                            xl={6} lg={6} md={12} sm={12}
                        />
                        <DetailsField
                            label="Check-out Location"
                            value={att.check_out_location}
                            xl={6} lg={6} md={12} sm={12}
                        />
                    </DetailsCard>
                </Col>

                {/* Right Side: Requested Regularization Changes */}
                <Col lg={6} md={12}>
                    <DetailsCard title="Requested Changes">
                        <DetailsField
                            label="Requested Date"
                            value={formatDate(reg.date, '—')}
                            xl={6} lg={6} md={12} sm={12}
                        />
                        <DetailsField
                            label="Approval Status"
                            value={reg.status ? <StatusBadge value={reg.status} /> : '—'}
                            xl={6} lg={6} md={12} sm={12}
                        />
                        <DetailsField
                            label="Requested Status"
                            value={reg.requested_status ? <StatusBadge value={reg.requested_status} /> : '—'}
                            xl={6} lg={6} md={12} sm={12}
                        />
                        <DetailsField
                            label="Requested Leave Type"
                            value={reg.requested_leave_type?.leave_type || '—'}
                            xl={6} lg={6} md={12} sm={12}
                        />
                        <DetailsField
                            label="Requested Check-in"
                            value={reg.requested_check_in_time ? formatTime(reg.requested_check_in_time) : '—'}
                            xl={6} lg={6} md={12} sm={12}
                        />
                        <DetailsField
                            label="Requested Check-out"
                            value={reg.requested_check_out_time ? formatTime(reg.requested_check_out_time) : '—'}
                            xl={6} lg={6} md={12} sm={12}
                        />
                        <DetailsField
                            label="Created At"
                            value={reg.created_at ? formatDate(reg.created_at, '—', true) : '—'}
                            xl={6} lg={6} md={12} sm={12}
                        />
                        <DetailsField
                            label="Updated At"
                            value={reg.updated_at ? formatDate(reg.updated_at, '—', true) : '—'}
                            xl={6} lg={6} md={12} sm={12}
                        />
                        <DetailsField
                            label="Reason"
                            value={reg.reason || '—'}
                            xl={12} lg={12} md={12} sm={12}
                        />
                    </DetailsCard>
                </Col>

                {/* Approval details block if request is reviewed */}
                {(apr.reviewed_by || apr.reviewer_comments || apr.approved_requested_status) && (
                    <Col md={12}>
                        <DetailsCard title="Approval & Review Details">
                            <DetailsField
                                label="Approved Status"
                                value={apr.approved_requested_status ? <StatusBadge value={apr.approved_requested_status} /> : '—'}
                                xl={4} lg={4} md={6} sm={12}
                            />
                            <DetailsField
                                label="Approved Check-in"
                                value={apr.approved_check_in_time ? formatTime(apr.approved_check_in_time) : '—'}
                                xl={4} lg={4} md={6} sm={12}
                            />
                            <DetailsField
                                label="Approved Check-out"
                                value={apr.approved_check_out_time ? formatTime(apr.approved_check_out_time) : '—'}
                                xl={4} lg={4} md={6} sm={12}
                            />
                            <DetailsField
                                label="Reviewed By"
                                value={apr.reviewed_by}
                                xl={4} lg={4} md={6} sm={12}
                            />
                            <DetailsField
                                label="Reviewed At"
                                value={apr.reviewed_at ? formatDate(apr.reviewed_at, '—', true) : '—'}
                                xl={4} lg={4} md={6} sm={12}
                            />
                            <DetailsField
                                label="Reviewer Comments"
                                value={apr.reviewer_comments || '—'}
                                xl={12} lg={12} md={12} sm={12}
                            />
                        </DetailsCard>
                    </Col>
                )}
            </Row>

            {/* Signatory Progress Flow */}
            <div className="mt-4">
                <SignatoryCard
                    signatory_details={details?.signatory_details || {}}
                    signatory_history={details?.signatory_history || {}}
                    objectId={details?.id}
                    modelName="myregularizationrequest"
                    status={reg.status || details?.status}
                    onActionSuccess={loadRequestDetails}
                    isHrm={true}
                />
            </div>

            <EditMyRegularizationRequestModal
                show={editModal.open}
                onHide={editModal.hide}
                onSubmit={handleUpdate}
                record={details}
                submitting={updating}
            />
        </PageAccessGuard>
    );
};

export default MyRegularizationRequestDetailsPage;
