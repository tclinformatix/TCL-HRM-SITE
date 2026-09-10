'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Badge, Col, Row } from 'react-bootstrap';
import { showToast } from '@/utils/toast';
import formatDateText from '@/utils/formatDateText';

// Core Architecture & Guards
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import LoadingComponent from '@/components/ui/LoadingComponent';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import StatusBadge from '@/components/ui/StatusBadge';

// Hooks
import useModulePermissions from '@/hooks/useModulePermissions';
import { useModal } from '@/hooks/useModalView';

// Modals & Api
import EditLeaveBalanceModal from '../modals/EditLeaveBalanceModal';
import { leaveBalanceApi } from '../utils/leaveBalanceApi';

const FEATURE_NAME = 'leave-balance';

const LeaveBalanceDetailsPage = () => {
    const params = useParams();
    const router = useRouter();
    const searchParams = useSearchParams();
    const companyIdFromUrl = searchParams.get('company_id') || searchParams.get('company');

    const id = params?.id;
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view',
        'update',
        'delete',
        'audit-view',
        'audit-view-model',
    ]);

    const [details, setDetails] = useState(null);
    const [pageLoading, setPageLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    const editModal = useModal();

    const fetchDetails = useCallback(async () => {
        if (!id) return;
        setPageLoading(true);
        try {
            const data = await leaveBalanceApi.getById(id);
            setDetails(data);
        } catch (error) {
            console.error('Failed to load leave balance details:', error);
            showToast(error.message || 'Failed to load leave balance details', 'danger');
        } finally {
            setPageLoading(false);
        }
    }, [id]);

    useEffect(() => {
        fetchDetails();
    }, [fetchDetails]);

    const handleBack = () => {
        const resolvedCompId = details?.company_id || details?.company?.id || companyIdFromUrl;
        const query = resolvedCompId ? `?company_id=${resolvedCompId}` : '';
        router.push(`/leave-management/leave-balance${query}`);
    };

    const handleUpdate = async (balanceId, payload) => {
        setSubmitting(true);
        try {
            await leaveBalanceApi.update(balanceId || id, payload);
            showToast('Leave balance updated successfully', 'success');
            editModal.hide();
            fetchDetails();
        } catch (error) {
            console.error('Failed to update leave balance:', error);
            showToast(error.message || 'Failed to update leave balance', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const handleCarryForward = async () => {
        if (!id) return;
        try {
            await leaveBalanceApi.carryForward(id);
            showToast('Leave balance carried forward successfully.', 'success');
            fetchDetails();
        } catch (error) {
            console.error('Failed to carry forward leave balance:', error);
            showToast(error.message || 'Failed to carry forward leave balance', 'danger');
        }
    };

    if (permissionsLoading || pageLoading) {
        return (
            <LoadingComponent
                subName="Leave Management"
                title="Leave Balance Details"
                message={permissionsLoading ? 'Checking Permissions...' : 'Loading Balance Details...'}
            />
        );
    }

    const emp = details?.employee;
    const empName = emp?.employee_full_name || emp?.name || `Employee (${emp?.employee_id || '—'})`;
    const policyName = details?.leave_policy?.leave_type || 'Leave Policy';
    const headerTitle = `${empName} — ${policyName} (${details?.year || ''})`;

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            {details && (
                <>
                    <DetailsPageHeader
                        record={{
                            ...details,
                            name: headerTitle,
                        }}
                        can={can}
                        api={leaveBalanceApi}
                        modelName="Leave Balance"
                        title={headerTitle}
                        subTitle={emp?.employee_department || ''}
                        setIsEditing={editModal.show}
                        onBack={handleBack}
                        onDeleteSuccess={handleBack}
                        deleteItemName={`${empName} - ${policyName} (${details.year})`}
                        historyFetchData={() => leaveBalanceApi.getHistory(id)}
                        extraDropdownItems={
                            can.update
                                ? [
                                      {
                                          id: 'carry-forward',
                                          label: 'Carry Forward',
                                          icon: 'solar:restart-broken',
                                          iconColor: 'text-warning',
                                          variant: 'warning',
                                          onClick: handleCarryForward,
                                      },
                                  ]
                                : []
                        }
                    />

                    <Row className="g-3">
                        {/* 1. Employee & Policy Context Card */}
                        <Col xl={12}>
                            <DetailsCard title="Employee & Policy Overview">
                                <DetailsField
                                    label="Employee Name"
                                    value={empName}
                                    xl={3}
                                    lg={3}
                                    md={6}
                                    sm={12}
                                />
                                <DetailsField
                                    label="Employee ID"
                                    value={emp?.employee_id || '—'}
                                    xl={3}
                                    lg={3}
                                    md={6}
                                    sm={12}
                                />
                                <DetailsField
                                    label="Designation"
                                    value={emp?.employee_designation || '—'}
                                    xl={3}
                                    lg={3}
                                    md={6}
                                    sm={12}
                                />
                                <DetailsField
                                    label="Department"
                                    value={emp?.employee_department || '—'}
                                    xl={3}
                                    lg={3}
                                    md={6}
                                    sm={12}
                                />
                                <DetailsField
                                    label="Leave Policy"
                                    value={policyName}
                                    xl={3}
                                    lg={3}
                                    md={6}
                                    sm={12}
                                />
                                <DetailsField label="Policy Status" xl={3} lg={3} md={6} sm={12}>
                                    <StatusBadge value={details?.leave_policy?.is_active ?? true} />
                                </DetailsField>
                                <DetailsField label="Year" xl={3} lg={3} md={6} sm={12}>
                                    <Badge bg="light" className="text-dark border fw-medium px-2 py-1 font-monospace fs-12">
                                        {details.year || '—'}
                                    </Badge>
                                </DetailsField>
                                <DetailsField
                                    label="Max Carry Forward"
                                    value={
                                        details?.leave_policy?.max_carry_forward_days !== undefined
                                            ? `${details.leave_policy.max_carry_forward_days} Days`
                                            : '—'
                                    }
                                    xl={3}
                                    lg={3}
                                    md={6}
                                    sm={12}
                                />
                            </DetailsCard>
                        </Col>

                        {/* 2. Leave Balance Summary & Metrics Card */}
                        <Col xl={12}>
                            <DetailsCard title="Leave Balance Metrics">
                                {/* This year's allocation, not the remaining balance:
                                    `leave_balance` is the stored remainder, so showing it
                                    here made "allocated" and "available" the same number. */}
                                <DetailsField label="Annual Entitlement" xl={3} lg={3} md={6} sm={12}>
                                    <span className="font-monospace fs-13 fw-semibold text-primary">
                                        {details?.leave_policy?.leave_days_per_year ?? 0} Days
                                    </span>
                                </DetailsField>
                                <DetailsField label="Carried Over From Previous Year" xl={3} lg={3} md={6} sm={12}>
                                    <span className="font-monospace fs-13 fw-medium text-info">
                                        {details.carry_forward_balance ?? 0} Days
                                    </span>
                                </DetailsField>
                                <DetailsField label="Total Used Days" xl={3} lg={3} md={6} sm={12}>
                                    <span className="font-monospace fs-13 fw-semibold text-danger">
                                        {details.total_used_days ?? 0} Days
                                    </span>
                                </DetailsField>
                                <DetailsField label="Available Balance" xl={3} lg={3} md={6} sm={12}>
                                    <Badge
                                        bg="success"
                                        className="bg-opacity-10 text-success border border-success border-opacity-25 px-2.5 py-1.5 fw-bold fs-13"
                                    >
                                        {details.available_balance ?? 0} Days
                                    </Badge>
                                </DetailsField>
                                <DetailsField
                                    label="Created At"
                                    value={details.created_at ? formatDateText(details.created_at) : '—'}
                                    xl={3}
                                    lg={3}
                                    md={6}
                                    sm={12}
                                />
                                {details.updated_at && (
                                    <DetailsField
                                        label="Last Updated At"
                                        value={formatDateText(details.updated_at)}
                                        xl={3}
                                        lg={3}
                                        md={6}
                                        sm={12}
                                    />
                                )}
                            </DetailsCard>
                        </Col>
                    </Row>

                    {/* Edit Modal */}
                    <EditLeaveBalanceModal
                        show={editModal.open}
                        onHide={editModal.hide}
                        onSubmit={handleUpdate}
                        record={details}
                        submitting={submitting}
                    />
                </>
            )}
        </PageAccessGuard>
    );
};

export default LeaveBalanceDetailsPage;
