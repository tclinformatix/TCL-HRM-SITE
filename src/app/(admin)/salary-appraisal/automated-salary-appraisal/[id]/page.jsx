'use client';

import { useCallback, useEffect, useState, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Card, Col, Row, Badge, Table } from 'react-bootstrap';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import PageTitle from '@/components/ui/PageTitle';
import LoadingComponent from '@/components/ui/LoadingComponent';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import StatusBadge from '@/components/ui/StatusBadge';
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import ActionConfirmModal from '@/components/modals/ActionConfirmModal';
import useModulePermissions from '@/hooks/useModulePermissions';
import { useModal } from '@/hooks/useModalView';
import { showToast } from '@/utils/toast';
import formatDateText from '@/utils/formatDateText';

import { automatedSalaryAppraisalApi } from '../utils/automatedSalaryAppraisalApi';
import ApproveSalaryAppraisalModal from '../modals/ApproveSalaryAppraisalModal';

const FEATURE_NAME = 'auto-created-appraisals';

const formatCurrency = (amount) => {
    if (amount === undefined || amount === null || amount === '') return '—';
    const num = Number(amount);
    if (isNaN(num)) return amount;
    return `৳${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

export default function AutomatedSalaryAppraisalDetailsPage() {
    const params = useParams();
    const router = useRouter();
    const recordId = params?.id;

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view',
        'update',
        'delete',
        'approve',
        'reject',
        'audit-view',
        'audit-view-model',
    ]);

    // 2. Details Record State
    const [details, setDetails] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // 3. Modals & Action States
    const approveModal = useModal();
    const [submittingApprove, setSubmittingApprove] = useState(false);
    const [rejectModalOpen, setRejectModalOpen] = useState(false);
    const [submittingReject, setSubmittingReject] = useState(false);

    const fetchDetails = useCallback(async () => {
        if (!recordId) return;
        setLoading(true);
        setError(null);
        try {
            const data = await automatedSalaryAppraisalApi.getDetails(recordId);
            setDetails(data);
        } catch (err) {
            console.error('[AutomatedSalaryAppraisalDetailsPage] Failed to fetch details:', err);
            setError(err.message || 'Failed to load automated salary appraisal details.');
        } finally {
            setLoading(false);
        }
    }, [recordId]);

    useEffect(() => {
        fetchDetails();
    }, [fetchDetails]);

    // 4. Approval Handler (passes required payload)
    const handleApprove = async (payload) => {
        setSubmittingApprove(true);
        try {
            await automatedSalaryAppraisalApi.approve(recordId, payload);
            showToast('Automated salary appraisal approved successfully.', 'success');
            approveModal.hide();
            await fetchDetails();
        } catch (err) {
            console.error('Failed to approve salary appraisal:', err);
            showToast(err.message || 'Failed to approve salary appraisal.', 'danger');
        } finally {
            setSubmittingApprove(false);
        }
    };

    // 5. Rejection Handler
    const handleReject = async () => {
        setSubmittingReject(true);
        try {
            await automatedSalaryAppraisalApi.reject(recordId);
            showToast('Automated salary appraisal rejected successfully.', 'success');
            setRejectModalOpen(false);
            await fetchDetails();
        } catch (err) {
            console.error('Failed to reject salary appraisal:', err);
            showToast(err.message || 'Failed to reject salary appraisal.', 'danger');
        } finally {
            setSubmittingReject(false);
        }
    };

    // 6. Delete Success Handler
    const handleDeleteSuccess = () => {
        router.push('/salary-appraisal/automated-salary-appraisal');
    };

    // 7. Dynamic Action Flags calculated from RBAC permissions + Details API response
    const canApprove = useMemo(() => {
        return (can.approve !== false) && Boolean(details?.can_approve);
    }, [can.approve, details?.can_approve]);

    const canReject = useMemo(() => {
        return (can.reject !== false) && Boolean(details?.can_reject);
    }, [can.reject, details?.can_reject]);

    const canDelete = useMemo(() => {
        return (can.delete !== false) && Boolean(details?.can_delete);
    }, [can.delete, details?.can_delete]);

    if (loading || permissionsLoading) {
        return <LoadingComponent message="Loading automated salary appraisal details..." />;
    }

    if (error || !details) {
        return (
            <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
                <div className="p-4 text-center">
                    <div className="text-danger mb-3 fs-15">{error || 'Record not found.'}</div>
                    <AppButton
                        variant="secondary"
                        size="sm"
                        icon="solar:arrow-left-linear"
                        onClick={() => router.push('/salary-appraisal/automated-salary-appraisal')}
                    >
                        Back to List
                    </AppButton>
                </div>
            </PageAccessGuard>
        );
    }

    const emp = details.employee_details || {};
    const isIncrement = (details.appraisal_type || '').toLowerCase() === 'increment';
    const isDecrement = (details.appraisal_type || '').toLowerCase() === 'decrement';
    const currentSalaryNum = Number(details.current_salary || 0);
    const finalSalaryNum = Number(details.final_salary || 0);
    const deltaAmount = Math.abs(finalSalaryNum - currentSalaryNum);

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <PageTitle
                title={`Automated Appraisal: ${emp.employee_full_name || emp.employee_id || '#' + details.id}`}
            />

            {/* Standard Details Page Header */}
            <DetailsPageHeader
                record={details}
                can={can}
                api={automatedSalaryAppraisalApi}
                modelName="Automated Salary Appraisal"
                title={`${emp.employee_full_name || 'Employee'} (${emp.employee_id || '—'})`}
                subTitle={details.company_details?.name || ''}
                status={details.auto_created_approval_status || 'Pending'}
                onDeleteSuccess={handleDeleteSuccess}
                historyFetchData={() => automatedSalaryAppraisalApi.getHistory(recordId)}
                fallbackUrl="/salary-appraisal/automated-salary-appraisal"
                canDelete={canDelete}
                canUpdate={false}
                actions={['history', 'delete']}
                standaloneActions={
                    <>
                        {canApprove && (
                            <AppButton
                                variant="success"
                                size="sm"
                                icon="solar:check-circle-broken"
                                onClick={approveModal.show}
                                className="d-inline-flex align-items-center text-nowrap gap-1"
                            >
                                <span>Approve</span>
                            </AppButton>
                        )}
                        {canReject && (
                            <AppButton
                                variant="danger"
                                size="sm"
                                icon="solar:close-circle-broken"
                                onClick={() => setRejectModalOpen(true)}
                                className="d-inline-flex align-items-center text-nowrap gap-1"
                            >
                                <span>Reject</span>
                            </AppButton>
                        )}
                    </>
                }
            />

            {/* Financial Highlights Stat Banner */}
            <Row className="g-3 mb-3">
                <Col xl={3} lg={6} sm={6}>
                    <Card className="h-100 border-0 shadow-sm bg-light">
                        <Card.Body className="p-3">
                            <span className="text-muted fs-12 fw-medium d-block mb-1">Current Base Salary</span>
                            <div className="d-flex align-items-center justify-content-between">
                                <span className="fs-18 fw-bold text-dark font-monospace">
                                    {formatCurrency(details.current_salary)}
                                </span>
                                <span className="avatar-sm rounded bg-secondary-subtle d-flex align-items-center justify-content-center">
                                    <IconifyIcon icon="solar:wallet-money-broken" className="fs-20 text-secondary" />
                                </span>
                            </div>
                        </Card.Body>
                    </Card>
                </Col>

                <Col xl={3} lg={6} sm={6}>
                    <Card className="h-100 border-0 shadow-sm bg-light">
                        <Card.Body className="p-3">
                            <span className="text-muted fs-12 fw-medium d-block mb-1">Appraisal Adjustment</span>
                            <div className="d-flex align-items-center justify-content-between">
                                <div>
                                    <span
                                        className={`fs-18 fw-bold font-monospace ${
                                            isIncrement ? 'text-success' : isDecrement ? 'text-danger' : 'text-primary'
                                        }`}
                                    >
                                        {isIncrement ? '+' : isDecrement ? '-' : ''}
                                        {parseFloat(details.change_by || 0).toFixed(2)}%
                                    </span>
                                    <span className="fs-11 text-muted ms-1 font-monospace">
                                        ({isIncrement ? '+' : '-'}{formatCurrency(deltaAmount)})
                                    </span>
                                </div>
                                <span
                                    className={`avatar-sm rounded ${
                                        isIncrement ? 'bg-success-subtle' : isDecrement ? 'bg-danger-subtle' : 'bg-primary-subtle'
                                    } d-flex align-items-center justify-content-center`}
                                >
                                    <IconifyIcon
                                        icon={
                                            isIncrement
                                                ? 'solar:graph-up-linear'
                                                : isDecrement
                                                ? 'solar:graph-down-linear'
                                                : 'solar:refresh-linear'
                                        }
                                        className={`fs-20 ${
                                            isIncrement ? 'text-success' : isDecrement ? 'text-danger' : 'text-primary'
                                        }`}
                                    />
                                </span>
                            </div>
                        </Card.Body>
                    </Card>
                </Col>

                <Col xl={3} lg={6} sm={6}>
                    <Card className="h-100 border-0 shadow-sm bg-light">
                        <Card.Body className="p-3">
                            <span className="text-muted fs-12 fw-medium d-block mb-1">Final Approved Salary</span>
                            <div className="d-flex align-items-center justify-content-between">
                                <span className="fs-18 fw-bold text-primary font-monospace">
                                    {formatCurrency(details.final_salary)}
                                </span>
                                <span className="avatar-sm rounded bg-primary-subtle d-flex align-items-center justify-content-center">
                                    <IconifyIcon icon="solar:check-circle-broken" className="fs-20 text-primary" />
                                </span>
                            </div>
                        </Card.Body>
                    </Card>
                </Col>

                <Col xl={3} lg={6} sm={6}>
                    <Card className="h-100 border-0 shadow-sm bg-light">
                        <Card.Body className="p-3">
                            <span className="text-muted fs-12 fw-medium d-block mb-1">Workflow Status</span>
                            <div className="d-flex align-items-center justify-content-between">
                                <div className="d-flex align-items-center gap-2">
                                    <StatusBadge value={details.auto_created_approval_status || 'Pending'} />
                                    {details.is_applied && (
                                        <Badge bg="soft-success" className="text-success border border-success border-opacity-25 fs-11">
                                            Applied
                                        </Badge>
                                    )}
                                </div>
                                <span className="avatar-sm rounded bg-info-subtle d-flex align-items-center justify-content-center">
                                    <IconifyIcon icon="solar:shield-check-broken" className="fs-20 text-info" />
                                </span>
                            </div>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>

            {/* Section 1: Employee & Appraisal Overview */}
            <DetailsCard title="Employee & Appraisal Overview" className="mb-3">
                <DetailsField label="Employee Full Name" value={emp.employee_full_name} />
                <DetailsField label="Employee ID" value={emp.employee_id} fontMonospace />
                <DetailsField label="Company" value={details.company_details?.name} />
                <DetailsField label="Employee Status" value={emp.employee_status} />

                <DetailsField label="Appraisal Type">
                    <Badge
                        bg={isIncrement ? 'soft-success' : isDecrement ? 'soft-danger' : 'soft-secondary'}
                        className={`px-2 py-1 fs-12 fw-medium border ${
                            isIncrement
                                ? 'border-success border-opacity-25 text-success'
                                : isDecrement
                                ? 'border-danger border-opacity-25 text-danger'
                                : 'border-secondary border-opacity-25 text-secondary'
                        }`}
                    >
                        {isIncrement ? 'Increment' : isDecrement ? 'Decrement' : (details.appraisal_type_display || '—')}
                    </Badge>
                </DetailsField>
                <DetailsField label="Change By (%)" value={`${parseFloat(details.change_by || 0).toFixed(2)}%`} fontMonospace />
                <DetailsField label="Effective From" value={details.effective_from ? formatDateText(details.effective_from) : '—'} fontMonospace />
                <DetailsField label="Effective To" value={details.effective_to ? formatDateText(details.effective_to) : 'Indefinite'} fontMonospace />

                <DetailsField label="Policy Excluded">
                    <Badge
                        bg={details.is_skipped_from_policy ? 'soft-warning' : 'soft-secondary'}
                        className={`px-2 py-1 fs-11 fw-medium border ${
                            details.is_skipped_from_policy
                                ? 'border-warning border-opacity-25 text-warning'
                                : 'border-secondary border-opacity-25 text-secondary'
                        }`}
                    >
                        {details.is_skipped_from_policy ? 'Yes (Skipped)' : 'No'}
                    </Badge>
                </DetailsField>
                <DetailsField label="Auto Created" value={details.auto_created ? 'Yes (System Generated)' : 'No'} />
            </DetailsCard>

            {/* Section 2: Position & Salary Structure Transition Comparison */}
            <Card className="border shadow-none mb-3">
                <Card.Header className="bg-light py-2 px-3 border-bottom d-flex align-items-center justify-content-between">
                    <span className="fw-semibold text-dark fs-14 d-flex align-items-center gap-2">
                        <IconifyIcon icon="solar:transfer-horizontal-broken" className="text-primary fs-16" />
                        Position & Structure Transition Comparison
                    </span>
                    <span className="text-muted fs-12">Comparison between current and proposed placement</span>
                </Card.Header>
                <Card.Body className="p-0">
                    <div className="table-responsive">
                        <Table hover className="table-nowrap mb-0 align-middle">
                            <thead className="table-light fs-12 text-muted">
                                <tr>
                                    <th style={{ width: '25%' }}>Specification</th>
                                    <th style={{ width: '35%' }}>Current Placement</th>
                                    <th style={{ width: '35%' }}>Final / Proposed Placement</th>
                                    <th style={{ width: '5%' }} className="text-center">Status</th>
                                </tr>
                            </thead>
                            <tbody className="fs-13">
                                <tr>
                                    <td className="fw-medium text-muted">Designation</td>
                                    <td className="text-dark">
                                        {details.current_designation_details?.title || emp.employee_designation_name || '—'}
                                    </td>
                                    <td className="fw-semibold text-primary">
                                        {details.final_designation_details?.title || '—'}
                                    </td>
                                    <td className="text-center">
                                        {details.current_designation_details?.id !== details.final_designation_details?.id ? (
                                            <Badge bg="soft-info" className="text-info border border-info border-opacity-25 fs-11">
                                                Promoted
                                            </Badge>
                                        ) : (
                                            <span className="text-muted fs-12">—</span>
                                        )}
                                    </td>
                                </tr>
                                <tr>
                                    <td className="fw-medium text-muted">Salary Structure</td>
                                    <td className="text-dark">
                                        {details.current_salary_structure_details?.structure_name || '—'}
                                    </td>
                                    <td className="fw-semibold text-primary">
                                        {details.final_salary_structure_details?.structure_name || '—'}
                                    </td>
                                    <td className="text-center">
                                        {details.current_salary_structure_details?.id !== details.final_salary_structure_details?.id ? (
                                            <Badge bg="soft-warning" className="text-warning border border-warning border-opacity-25 fs-11">
                                                Revised
                                            </Badge>
                                        ) : (
                                            <span className="text-muted fs-12">—</span>
                                        )}
                                    </td>
                                </tr>
                                <tr>
                                    <td className="fw-medium text-muted">Working Location</td>
                                    <td className="text-dark">
                                        {details.current_working_location_details?.name || '—'}
                                    </td>
                                    <td className="fw-semibold text-primary">
                                        {details.final_working_location_details?.name || '—'}
                                    </td>
                                    <td className="text-center">
                                        {details.current_working_location_details?.id !== details.final_working_location_details?.id ? (
                                            <Badge bg="soft-primary" className="text-primary border border-primary border-opacity-25 fs-11">
                                                Transferred
                                            </Badge>
                                        ) : (
                                            <span className="text-muted fs-12">—</span>
                                        )}
                                    </td>
                                </tr>
                                <tr>
                                    <td className="fw-medium text-muted">Department</td>
                                    <td className="text-dark">
                                        {details.current_department_details?.name || emp.employee_department_name || '—'}
                                    </td>
                                    <td className="fw-semibold text-primary">
                                        {details.final_department_details?.name || '—'}
                                    </td>
                                    <td className="text-center">
                                        {details.current_department_details?.id !== details.final_department_details?.id ? (
                                            <Badge bg="soft-info" className="text-info border border-info border-opacity-25 fs-11">
                                                Reassigned
                                            </Badge>
                                        ) : (
                                            <span className="text-muted fs-12">—</span>
                                        )}
                                    </td>
                                </tr>
                                <tr>
                                    <td className="fw-medium text-muted">Base Salary</td>
                                    <td className="text-dark font-monospace">
                                        {formatCurrency(details.current_salary)}
                                    </td>
                                    <td className="fw-bold text-success font-monospace">
                                        {formatCurrency(details.final_salary)}
                                    </td>
                                    <td className="text-center">
                                        <Badge
                                            bg={isIncrement ? 'soft-success' : 'soft-danger'}
                                            className={`${isIncrement ? 'text-success' : 'text-danger'} border fs-11`}
                                        >
                                            {isIncrement ? '+' : '-'}{parseFloat(details.change_by || 0).toFixed(2)}%
                                        </Badge>
                                    </td>
                                </tr>
                            </tbody>
                        </Table>
                    </div>
                </Card.Body>
            </Card>

            {/* Approve Modal with transition payload */}
            <ApproveSalaryAppraisalModal
                show={approveModal.open}
                onHide={approveModal.hide}
                onSubmit={handleApprove}
                record={details}
                submitting={submittingApprove}
            />

            {/* Reject Confirmation Modal */}
            {rejectModalOpen && (
                <ActionConfirmModal
                    show={rejectModalOpen}
                    onHide={() => !submittingReject && setRejectModalOpen(false)}
                    onConfirm={handleReject}
                    actionName="Reject"
                    variant="danger"
                    message={`Are you sure you want to reject the automated salary appraisal for ${emp.employee_full_name || emp.employee_id || 'this employee'}?`}
                    icon="solar:close-circle-broken"
                    submitting={submittingReject}
                />
            )}
        </PageAccessGuard>
    );
}
