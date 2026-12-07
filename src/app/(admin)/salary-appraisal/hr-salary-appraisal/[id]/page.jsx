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
import useModulePermissions from '@/hooks/useModulePermissions';
import { useModal } from '@/hooks/useModalView';
import { showToast } from '@/utils/toast';
import formatDateText from '@/utils/formatDateText';

import { hrSalaryAppraisalApi } from '../utils/hrSalaryAppraisalApi';
import EditSalaryAppraisalModal from '../modals/EditSalaryAppraisalModal';
import { actionTypeMeta, salaryDirectionMeta, workflowStatusVariant } from '../utils/actionTypes';

const FEATURE_NAME = 'hr-salary-appraisal';

const formatCurrency = (amount) => {
    if (amount === undefined || amount === null || amount === '') return '—';
    const num = Number(amount);
    if (isNaN(num)) return amount;
    return `৳${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

export default function HrSalaryAppraisalDetailsPage() {
    const params = useParams();
    const router = useRouter();
    const recordId = params?.id;

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view',
        'create',
        'update',
        'delete',
        'submit',
        'audit-view',
        'audit-view-model',
    ]);

    // 2. Details Record State
    const [details, setDetails] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // 3. Modals
    const editModal = useModal();
    const [submittingEdit, setSubmittingEdit] = useState(false);

    const fetchDetails = useCallback(async () => {
        if (!recordId) return;
        setLoading(true);
        setError(null);
        try {
            const data = await hrSalaryAppraisalApi.getDetails(recordId);
            setDetails(data);
        } catch (err) {
            console.error('[HrSalaryAppraisalDetailsPage] Failed to fetch details:', err);
            setError(err.message || 'Failed to load salary appraisal details.');
        } finally {
            setLoading(false);
        }
    }, [recordId]);

    useEffect(() => {
        fetchDetails();
    }, [fetchDetails]);

    // Update Handler
    const handleUpdate = async (payload) => {
        setSubmittingEdit(true);
        try {
            await hrSalaryAppraisalApi.update(recordId, payload);
            showToast('Promotion / appraisal updated successfully.', 'success');
            editModal.hide();
            await fetchDetails();
        } catch (err) {
            console.error('Failed to update salary appraisal:', err);
            showToast(err.message || 'Failed to update salary appraisal.', 'danger');
        } finally {
            setSubmittingEdit(false);
        }
    };

    // Delete Success Handler (DetailsActionsRenderer already triggers toast)
    const handleDeleteSuccess = () => {
        router.push('/salary-appraisal/hr-salary-appraisal');
    };

    // Calculated Permissions based on RBAC + Details API response flags
    const canUpdate = useMemo(() => {
        return (can.update !== false) && Boolean(details?.can_edit);
    }, [can.update, details?.can_edit]);

    const canDelete = useMemo(() => {
        return (can.delete !== false) && Boolean(details?.can_delete);
    }, [can.delete, details?.can_delete]);

    if (loading || permissionsLoading) {
        return <LoadingComponent message="Loading salary appraisal details..." />;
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
                        onClick={() => router.push('/salary-appraisal/hr-salary-appraisal')}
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
    const action = actionTypeMeta(details.action_type, details.action_type_display);
    const salaryDirection = salaryDirectionMeta(details.appraisal_type, details.appraisal_type_display);
    const salaryUnchanged = !isIncrement && !isDecrement;
    const designationChanged = details.current_designation_details?.id !== details.final_designation_details?.id;
    const currentSalaryNum = Number(details.current_salary || 0);
    const finalSalaryNum = Number(details.final_salary || 0);
    const deltaAmount = Math.abs(finalSalaryNum - currentSalaryNum);

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <PageTitle
                title={`${action.label}: ${emp.employee_full_name || emp.employee_id || '#' + details.id}`}
            />

            {/* Standard Details Page Header */}
            <DetailsPageHeader
                record={details}
                can={can}
                api={hrSalaryAppraisalApi}
                modelName="Employee Promotion and Appraisal"
                title={`${emp.employee_full_name || 'Employee'} (${emp.employee_id || '—'})`}
                customStatus={details.approval_status || details.workflow_status}
                isHrm
                enableWorkflow
                onWorkflowSuccess={fetchDetails}
                canSubmit={Boolean(can.submit && details.can_submit)}
                signatoryStatus={details.approval_status || ''}
                setIsEditing={editModal.show}
                onDeleteSuccess={handleDeleteSuccess}
                historyFetchData={() => hrSalaryAppraisalApi.getHistory(recordId)}
                fallbackUrl="/salary-appraisal/hr-salary-appraisal"
                canUpdate={canUpdate}
                canDelete={canDelete}
                actions={['submit', 'history', 'edit', 'delete']}
            />

            {/* Financial Highlights Stat Banner */}
            <Row className="g-3 mb-3">
                <Col xl lg={4} sm={6}>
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

                <Col xl lg={4} sm={6}>
                    <Card className="h-100 border-0 shadow-sm bg-light">
                        <Card.Body className="p-3">
                            <span className="text-muted fs-12 fw-medium d-block mb-1">Salary Adjustment</span>
                            <div className="d-flex align-items-center justify-content-between">
                                <div>
                                    {salaryUnchanged ? (
                                        <span className="fs-18 fw-bold text-secondary">No change</span>
                                    ) : (
                                        <>
                                            <span
                                                className={`fs-18 fw-bold font-monospace ${
                                                    isIncrement ? 'text-success' : 'text-danger'
                                                }`}
                                            >
                                                {salaryDirection.sign}
                                                {parseFloat(details.change_by || 0).toFixed(2)}%
                                            </span>
                                            <span className="fs-11 text-muted ms-1 font-monospace">
                                                ({salaryDirection.sign}{formatCurrency(deltaAmount)})
                                            </span>
                                        </>
                                    )}
                                </div>
                                <span
                                    className={`avatar-sm rounded ${
                                        isIncrement ? 'bg-success-subtle' : isDecrement ? 'bg-danger-subtle' : 'bg-secondary-subtle'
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
                                            isIncrement ? 'text-success' : isDecrement ? 'text-danger' : 'text-secondary'
                                        }`}
                                    />
                                </span>
                            </div>
                        </Card.Body>
                    </Card>
                </Col>

                <Col xl lg={4} sm={6}>
                    <Card className="h-100 border-0 shadow-sm bg-light">
                        <Card.Body className="p-3">
                            <span className="text-muted fs-12 fw-medium d-block mb-1">Final Salary</span>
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

                <Col xl lg={4} sm={6}>
                    <Card className="h-100 border-0 shadow-sm bg-light">
                        <Card.Body className="p-3">
                            <span className="text-muted fs-12 fw-medium d-block mb-1">Approval Status</span>
                            <div className="d-flex align-items-center justify-content-between">
                                {details.approval_status ? (
                                    <StatusBadge
                                        value={details.approval_status}
                                        status_display={details.approval_status_display}
                                    />
                                ) : (
                                    <span className="text-muted">—</span>
                                )}
                                <span className="avatar-sm rounded bg-warning-subtle d-flex align-items-center justify-content-center">
                                    <IconifyIcon icon="solar:clipboard-check-broken" className="fs-20 text-warning" />
                                </span>
                            </div>
                        </Card.Body>
                    </Card>
                </Col>

                <Col xl lg={4} sm={6}>
                    <Card className="h-100 border-0 shadow-sm bg-light">
                        <Card.Body className="p-3">
                            <span className="text-muted fs-12 fw-medium d-block mb-1">Workflow Status</span>
                            <div className="d-flex align-items-center justify-content-between">
                                <div className="d-flex align-items-center gap-2">
                                    {details.workflow_status ? (
                                        <StatusBadge
                                            value={details.workflow_status}
                                            variant={workflowStatusVariant(details.workflow_status)}
                                        />
                                    ) : (
                                        <span className="text-muted">—</span>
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
            <DetailsCard title="Employee & Action Overview" className="mb-3">
                <DetailsField label="Employee Full Name" value={emp.employee_full_name} />
                <DetailsField label="Employee ID" value={emp.employee_id} fontMonospace />
                <DetailsField label="Company" value={details.company_details?.name} />
                <DetailsField label="Employee Status" value={emp.employee_status} />

                <DetailsField label="Action Type">
                    <Badge
                        bg={`soft-${action.color}`}
                        className={`px-2 py-1 fs-12 fw-medium border border-${action.color} border-opacity-25 text-${action.color}`}
                    >
                        <IconifyIcon icon={action.icon} className="me-1" />
                        {action.label}
                    </Badge>
                </DetailsField>
                <DetailsField label="Salary Change">
                    <Badge
                        bg={`soft-${salaryDirection.color}`}
                        className={`px-2 py-1 fs-12 fw-medium border border-${salaryDirection.color} border-opacity-25 text-${salaryDirection.color}`}
                    >
                        {salaryDirection.label}
                    </Badge>
                </DetailsField>
                <DetailsField
                    label="Change By (%)"
                    value={salaryUnchanged ? '—' : `${salaryDirection.sign}${parseFloat(details.change_by || 0).toFixed(2)}%`}
                    fontMonospace
                />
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
                <DetailsField label="Auto Created" value={details.auto_created ? 'Yes' : 'Manual'} />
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
                                    <th style={{ width: '5%' }} className="text-center">Change</th>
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
                                        {designationChanged ? (
                                            <Badge
                                                bg={`soft-${details.action_type === 'demotion' ? 'danger' : details.action_type === 'promotion' ? 'success' : 'info'}`}
                                                className={`text-${details.action_type === 'demotion' ? 'danger' : details.action_type === 'promotion' ? 'success' : 'info'} border fs-11`}
                                            >
                                                {details.action_type === 'demotion' ? 'Demoted' : details.action_type === 'promotion' ? 'Promoted' : 'Changed'}
                                            </Badge>
                                        ) : (
                                            <span className="text-muted fs-12">Unchanged</span>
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
                                            <span className="text-muted fs-12">Unchanged</span>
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
                                            <span className="text-muted fs-12">Unchanged</span>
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
                                            <span className="text-muted fs-12">Unchanged</span>
                                        )}
                                    </td>
                                </tr>
                                <tr>
                                    <td className="fw-medium text-muted">Base Salary</td>
                                    <td className="text-dark font-monospace">
                                        {formatCurrency(details.current_salary)}
                                    </td>
                                    <td className={`fw-bold font-monospace text-${salaryDirection.color}`}>
                                        {formatCurrency(details.final_salary)}
                                    </td>
                                    <td className="text-center">
                                        {salaryUnchanged ? (
                                            <span className="text-muted fs-12">Unchanged</span>
                                        ) : (
                                            <Badge
                                                bg={`soft-${salaryDirection.color}`}
                                                className={`text-${salaryDirection.color} border fs-11`}
                                            >
                                                {salaryDirection.sign}{parseFloat(details.change_by || 0).toFixed(2)}%
                                            </Badge>
                                        )}
                                    </td>
                                </tr>
                            </tbody>
                        </Table>
                    </div>
                </Card.Body>
            </Card>

            {/* Edit Promotion / Appraisal Modal */}
            <EditSalaryAppraisalModal
                show={editModal.open}
                onHide={editModal.hide}
                onSubmit={handleUpdate}
                record={details}
                submitting={submittingEdit}
            />
        </PageAccessGuard>
    );
}
