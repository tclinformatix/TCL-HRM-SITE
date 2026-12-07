'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Badge, Card, CardBody, CardHeader, Col, Row, Table } from 'react-bootstrap';
import { showToast } from '@/utils/toast';
import formatDate from '@/utils/formatDate';
import formatDateText from '@/utils/formatDateText';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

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
import { guideAnchor } from '@/guidance/anchor';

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

    const leaveRequests = details?.leave_requests || [];
    const sumDays = (status) =>
        leaveRequests.filter((lr) => lr.status === status).reduce((total, lr) => total + (lr.days_in_year || 0), 0);
    const approvedDays = sumDays('Approved');
    const pendingDays = sumDays('Pending');
    const resolvedCompanyId = details?.company_id || details?.company?.id || companyIdFromUrl;
    const leaveRequestHref = (leaveId) =>
        `/leave-management/employee-leave-management/${leaveId}${resolvedCompanyId ? `?company_id=${resolvedCompanyId}` : ''}`;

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
                        canDelete={false}
                        guideKey="leave-balance/detail"
                        guideId="leave-balance/detail.header"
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
                        <Col {...guideAnchor('leave-balance/detail.overview')} xl={12}>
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
                                    label="Carry Forward"
                                    value={
                                        details?.leave_policy?.max_carry_forward_percentage !== undefined
                                            ? `${details.leave_policy.max_carry_forward_percentage}% of unused days`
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
                        <Col {...guideAnchor('leave-balance/detail.metrics')} xl={12}>
                            <DetailsCard title="Leave Balance Metrics">
                                {/* This year's allocation, not the remaining balance:
                                    `leave_balance` is the stored remainder, so showing it
                                    here made "allocated" and "available" the same number.
                                    Earned leave has no yearly allowance; it shows what
                                    attendance has earned so far this year, before the cap. */}
                                {details?.leave_policy?.include_earned_leave ? (
                                    <DetailsField label="Earned This Year" xl={3} lg={3} md={6} sm={12}>
                                        <span className="font-monospace fs-13 fw-semibold text-primary">
                                            {details.earned_days ?? 0} Days
                                        </span>
                                    </DetailsField>
                                ) : (
                                    <DetailsField label="Annual Entitlement" xl={3} lg={3} md={6} sm={12}>
                                        <span className="font-monospace fs-13 fw-semibold text-primary">
                                            {details?.leave_policy?.leave_days_per_year ?? 0} Days
                                        </span>
                                    </DetailsField>
                                )}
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

                        {/* 3. Leave requests drawing on this balance */}
                        <Col {...guideAnchor('leave-balance/detail.leaves_taken')} xl={12}>
                            <Card className="border">
                                <CardHeader className="py-2.5 d-flex flex-wrap align-items-center justify-content-between gap-2 border-bottom">
                                    <div className="d-flex align-items-center gap-2">
                                        <IconifyIcon icon="solar:calendar-mark-broken" className="text-primary fs-18" />
                                        <span className="fw-semibold text-dark fs-14">Leaves Taken</span>
                                        <Badge bg="primary" pill className="fs-11">
                                            {leaveRequests.length}
                                        </Badge>
                                    </div>
                                    <div className="d-flex align-items-center gap-3 fs-12">
                                        <span className="text-success fw-semibold">Approved: {approvedDays} Days</span>
                                        <span className="text-warning fw-semibold">Pending: {pendingDays} Days</span>
                                    </div>
                                </CardHeader>
                                <CardBody className="p-0">
                                    {leaveRequests.length === 0 ? (
                                        <div className="text-center py-5 text-muted">
                                            <IconifyIcon icon="solar:calendar-minimalistic-broken" className="fs-32 mb-2 text-secondary" />
                                            <div>No approved or pending leave for this balance in {details.year}.</div>
                                        </div>
                                    ) : (
                                        <div className="table-responsive">
                                            <Table hover className="align-middle mb-0 text-nowrap">
                                                <thead className="table-light">
                                                    <tr>
                                                        <th style={{ width: '45px' }} className="text-center">#</th>
                                                        <th>Leave Period</th>
                                                        <th className="text-center">Days</th>
                                                        <th className="text-center">Counted in {details.year}</th>
                                                        <th className="text-center">Status</th>
                                                        <th>Return Date</th>
                                                        <th>Replacement</th>
                                                        <th>Reason</th>
                                                        <th>Applied On</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {leaveRequests.map((lr, idx) => (
                                                        <tr
                                                            key={lr.id}
                                                            role="button"
                                                            onClick={() => router.push(leaveRequestHref(lr.id))}
                                                        >
                                                            <td className="text-center text-muted fs-12">{idx + 1}</td>
                                                            <td>
                                                                <Link
                                                                    href={leaveRequestHref(lr.id)}
                                                                    className="fw-semibold text-primary fs-13"
                                                                    onClick={(e) => e.stopPropagation()}
                                                                >
                                                                    {lr.leave_start_date === lr.leave_end_date
                                                                        ? formatDate(lr.leave_start_date)
                                                                        : `${formatDate(lr.leave_start_date)} – ${formatDate(lr.leave_end_date)}`}
                                                                </Link>
                                                            </td>
                                                            <td className="text-center font-monospace fs-13">{lr.leave_days}</td>
                                                            <td className="text-center font-monospace fs-13 fw-semibold">
                                                                {lr.days_in_year}
                                                            </td>
                                                            <td className="text-center">
                                                                <StatusBadge value={lr.status} />
                                                            </td>
                                                            <td className="text-secondary fs-13">{formatDate(lr.return_date, '—')}</td>
                                                            <td className="text-secondary fs-13">{lr.replacement_employee || '—'}</td>
                                                            <td
                                                                className="text-secondary fs-13 text-truncate"
                                                                style={{ maxWidth: '260px' }}
                                                                title={lr.leave_reason || ''}
                                                            >
                                                                {lr.leave_reason || '—'}
                                                            </td>
                                                            <td className="text-secondary fs-13">
                                                                {formatDate(lr.created_at, '—')}
                                                                {lr.created_by_hr && (
                                                                    <Badge bg="info" className="bg-opacity-10 text-info border border-info border-opacity-25 ms-2 fs-11">
                                                                        By HR
                                                                    </Badge>
                                                                )}
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </Table>
                                        </div>
                                    )}
                                </CardBody>
                            </Card>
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
