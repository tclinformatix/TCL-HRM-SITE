'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Col, Row, Badge, Table, Card } from 'react-bootstrap';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import PageTitle from '@/components/ui/PageTitle';
import LoadingComponent from '@/components/ui/LoadingComponent';
import useModulePermissions from '@/hooks/useModulePermissions';
import { useModal } from '@/hooks/useModalView';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import StatusBadge from '@/components/ui/StatusBadge';
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import formatDateText from '@/utils/formatDateText';
import { formatCurrency } from '@/utils/numberFormatter';
import { showToast } from '@/utils/toast';

import { employeeSalaryIncrementRequestApi } from '../utils/employeeSalaryIncrementRequestApi';
import EditSalaryIncrementRequestModal from '../modals/EditSalaryIncrementRequestModal';

const FEATURE_NAME = 'employee-salary-increment-request';

export default function EmployeeSalaryIncrementRequestDetailsPage() {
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
        'cancel',
        'audit-view',
        'audit-view-model',
    ]);

    // 2. States & Modals
    const [details, setDetails] = useState(null);
    const [pageLoading, setPageLoading] = useState(true);
    const [fetchError, setFetchError] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    const editModal = useModal();

    // 3. Load Details Record
    const loadDetails = useCallback(async () => {
        if (!recordId) return;
        setPageLoading(true);
        setFetchError(null);
        try {
            const data = await employeeSalaryIncrementRequestApi.getById(recordId);
            setDetails(data);
        } catch (err) {
            setFetchError(err.message || 'Failed to load salary increment request details.');
            showToast(err.message || 'Failed to load details.', 'danger');
        } finally {
            setPageLoading(false);
        }
    }, [recordId]);

    useEffect(() => {
        loadDetails();
    }, [loadDetails]);

    // 4. Update Handler
    const handleUpdate = async (id, formData) => {
        setSubmitting(true);
        try {
            await employeeSalaryIncrementRequestApi.update(id, formData);
            showToast('Salary increment request updated successfully.', 'success');
            editModal.hide();
            await loadDetails();
        } catch (err) {
            showToast(err.message || 'Failed to update salary increment request.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    if (permissionsLoading || pageLoading) {
        return (
            <LoadingComponent
                subName="Promotion and Appraisal"
                title="Increment Request Details"
                message="Loading salary increment request..."
            />
        );
    }

    if (fetchError || !details) {
        return (
            <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
                <div className="card my-3">
                    <div className="card-body text-center py-5">
                        <IconifyIcon
                            icon="solar:danger-triangle-broken"
                            className="text-warning mb-3"
                            style={{ fontSize: '48px' }}
                        />
                        <h5>Salary Increment Request Not Found</h5>
                        <p className="text-muted">
                            {fetchError || 'The requested salary increment request record could not be loaded.'}
                        </p>
                        <AppButton
                            variant="primary"
                            onClick={() =>
                                router.push('/salary-appraisal/employee-salary-increment-request')
                            }
                        >
                            Back to Increment Requests
                        </AppButton>
                    </div>
                </div>
            </PageAccessGuard>
        );
    }

    const employee = details?.employee_details;
    const currentBaseSalary = details?.current_salary ? parseFloat(details.current_salary) : 0;
    const incrementPct = details?.increment_percentage ? parseFloat(details.increment_percentage) : 0;
    const incrementAmt = details?.final_increment ? parseFloat(details.final_increment) : 0;
    const finalSalary = details?.final_salary ? parseFloat(details.final_salary) : 0;

    // Assignment comparisons
    const currentDesignation =
        details?.current_designation_details?.title ||
        employee?.employee_designation_name ||
        '—';
    const proposedDesignation = details?.final_designation_details?.title || '—';
    const isDesignationChanged =
        details?.final_designation &&
        details?.current_designation_details?.id &&
        details.final_designation !== details.current_designation_details.id;

    const currentStructure =
        details?.current_salary_structure_details?.structure_name || '—';
    const proposedStructure =
        details?.final_salary_structure_details?.structure_name || '—';
    const isStructureChanged =
        details?.final_salary_structure &&
        details?.current_salary_structure_details?.id &&
        details.final_salary_structure !== details.current_salary_structure_details.id;

    const currentLocation =
        details?.current_working_location_details?.name || '—';
    const proposedLocation = details?.final_working_location_details?.name || '—';
    const isLocationChanged =
        details?.final_working_location &&
        details?.current_working_location_details?.id &&
        details.final_working_location !== details.current_working_location_details.id;

    const currentDepartment =
        details?.current_department_details?.name ||
        employee?.employee_department_name ||
        '—';
    const proposedDepartment = details?.final_department_details?.name || '—';
    const isDepartmentChanged =
        details?.final_department &&
        details?.current_department_details?.id &&
        details.final_department !== details.current_department_details.id;

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <PageTitle title="Salary Increment Request Details" />

            {/* Standard Details Page Header with Auto-Calculated Actions */}
            <DetailsPageHeader
                record={details}
                title={employee?.employee_full_name || 'Salary Increment Request'}
                subTitle={`Request #${details.id} • Employee ID: ${employee?.employee_id || '—'}`}
                can={can}
                canUpdate={can.update && !!details.can_edit}
                canSubmit={can.submit && !!details.can_submit}
                canCancel={can.cancel && !!details.can_cancel}
                showDelete={false}
                api={employeeSalaryIncrementRequestApi}
                modelName="Salary Increment Request"
                isHrm={true}
                enableWorkflow={true}
                onWorkflowSuccess={loadDetails}
                setIsEditing={editModal.show}
                fallbackUrl="/salary-appraisal/employee-salary-increment-request"
                historyFetchData={() => employeeSalaryIncrementRequestApi.getHistory(recordId)}
            />

            {/* 1. Key Metrics & Financial Summary Cards */}
            <Row className="g-3 mb-3">
                <Col xs={12} sm={6} lg={3}>
                    <Card className="border h-100 mb-0 shadow-none">
                        <Card.Body className="p-3">
                            <span className="text-muted fs-12 text-uppercase fw-semibold d-block mb-1">
                                Current Base Salary
                            </span>
                            <h4 className="fw-bold text-dark font-monospace mb-1">
                                {formatCurrency(currentBaseSalary)}
                            </h4>
                            <span className="text-muted fs-11">
                                Structure: {currentStructure}
                            </span>
                        </Card.Body>
                    </Card>
                </Col>

                <Col xs={12} sm={6} lg={3}>
                    <Card className="border h-100 mb-0 shadow-none">
                        <Card.Body className="p-3">
                            <span className="text-muted fs-12 text-uppercase fw-semibold d-block mb-1">
                                Increment Percentage
                            </span>
                            <h4 className="fw-bold text-success font-monospace mb-1">
                                +{incrementPct.toFixed(2)}%
                            </h4>
                            <span className="text-muted fs-11">
                                Monthly adjustment: +{formatCurrency(incrementAmt)}
                            </span>
                        </Card.Body>
                    </Card>
                </Col>

                <Col xs={12} sm={6} lg={3}>
                    <Card className="border border-primary-subtle bg-primary-subtle bg-opacity-10 h-100 mb-0 shadow-none">
                        <Card.Body className="p-3">
                            <span className="text-primary fs-12 text-uppercase fw-semibold d-block mb-1">
                                Proposed Final Salary
                            </span>
                            <h4 className="fw-bold text-primary font-monospace mb-1">
                                {formatCurrency(finalSalary)}
                            </h4>
                            <span className="text-muted fs-11">
                                Net revised base
                            </span>
                        </Card.Body>
                    </Card>
                </Col>

                <Col xs={12} sm={6} lg={3}>
                    <Card className="border h-100 mb-0 shadow-none">
                        <Card.Body className="p-3">
                            <span className="text-muted fs-12 text-uppercase fw-semibold d-block mb-1">
                                Effective Date
                            </span>
                            <h5 className="fw-bold text-dark font-monospace mb-1">
                                {details.effective_from ? formatDateText(details.effective_from) : '—'}
                            </h5>
                            <span className="text-muted fs-11">
                                {details.effective_to
                                    ? `Until ${formatDateText(details.effective_to)}`
                                    : 'Ongoing effective duration'}
                            </span>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>

            {/* 2. Side-by-Side Assignment Comparison Table */}
            <Row className="g-3 mb-3">
                <Col xl={12}>
                    <Card className="border h-100 mb-0 shadow-none">
                        <Card.Header className="bg-transparent border-bottom py-3">
                            <div className="d-flex align-items-center justify-content-between">
                                <div className="d-flex align-items-center gap-2">
                                    <IconifyIcon
                                        icon="solar:transfer-horizontal-bold"
                                        className="text-primary fs-18"
                                    />
                                    <h5 className="card-title mb-0 fs-14">Assignment Comparison</h5>
                                </div>
                                <span className="text-muted fs-11">Current vs Proposed</span>
                            </div>
                        </Card.Header>
                        <Card.Body className="p-0">
                            <div className="table-responsive">
                                <Table className="table table-align-middle table-nowrap mb-0">
                                    <thead className="table-light fs-12 text-muted">
                                        <tr>
                                            <th style={{ width: '25%' }}>Parameter</th>
                                            <th style={{ width: '37.5%' }}>Current Assignment</th>
                                            <th style={{ width: '37.5%' }}>Proposed Assignment</th>
                                        </tr>
                                    </thead>
                                    <tbody className="fs-13">
                                        {/* Designation */}
                                        <tr>
                                            <td className="fw-semibold text-muted">Designation</td>
                                            <td>{currentDesignation}</td>
                                            <td>
                                                <span className={isDesignationChanged ? 'fw-bold text-primary' : ''}>
                                                    {proposedDesignation}
                                                </span>
                                                {isDesignationChanged && (
                                                    <Badge bg="primary-subtle" className="text-primary ms-2 fs-10">
                                                        Changed
                                                    </Badge>
                                                )}
                                            </td>
                                        </tr>

                                        {/* Salary Structure */}
                                        <tr>
                                            <td className="fw-semibold text-muted">Salary Structure</td>
                                            <td>{currentStructure}</td>
                                            <td>
                                                <span className={isStructureChanged ? 'fw-bold text-primary' : ''}>
                                                    {proposedStructure}
                                                </span>
                                                {isStructureChanged && (
                                                    <Badge bg="primary-subtle" className="text-primary ms-2 fs-10">
                                                        Changed
                                                    </Badge>
                                                )}
                                            </td>
                                        </tr>

                                        {/* Working Location */}
                                        <tr>
                                            <td className="fw-semibold text-muted">Working Location</td>
                                            <td>{currentLocation}</td>
                                            <td>
                                                <span className={isLocationChanged ? 'fw-bold text-primary' : ''}>
                                                    {proposedLocation}
                                                </span>
                                                {isLocationChanged && (
                                                    <Badge bg="primary-subtle" className="text-primary ms-2 fs-10">
                                                        Changed
                                                    </Badge>
                                                )}
                                            </td>
                                        </tr>

                                        {/* Department */}
                                        <tr>
                                            <td className="fw-semibold text-muted">Department</td>
                                            <td>{currentDepartment}</td>
                                            <td>
                                                <span className={isDepartmentChanged ? 'fw-bold text-primary' : ''}>
                                                    {proposedDepartment}
                                                </span>
                                                {isDepartmentChanged && (
                                                    <Badge bg="primary-subtle" className="text-primary ms-2 fs-10">
                                                        Changed
                                                    </Badge>
                                                )}
                                            </td>
                                        </tr>

                                        {/* Base Salary */}
                                        <tr>
                                            <td className="fw-semibold text-muted">Base Salary</td>
                                            <td className="font-monospace text-muted">{formatCurrency(currentBaseSalary)}</td>
                                            <td>
                                                <span className="font-monospace fw-bold text-success">
                                                    {formatCurrency(finalSalary)}
                                                </span>
                                                <Badge bg="success-subtle" className="text-success ms-2 fs-10">
                                                    +{incrementPct.toFixed(2)}%
                                                </Badge>
                                            </td>
                                        </tr>
                                    </tbody>
                                </Table>
                            </div>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>

            {/* 3. Request Status & Employee Profile Overview (Separate Row) */}
            <Row className="g-3">
                <Col xl={12}>
                    <DetailsCard
                        title="Request Information"
                        titleIcon="solar:info-circle-broken"
                    >
                        <DetailsField label="Status">
                            <StatusBadge
                                value={details.status}
                                status_display={details.status_display}
                            />
                        </DetailsField>

                        <DetailsField label="Increment Percentage">
                            <span className="badge bg-success-subtle text-success border border-success-subtle px-2 py-1 fs-12 fw-semibold">
                                +{incrementPct.toFixed(2)}%
                            </span>
                        </DetailsField>

                        <DetailsField label="Origin / Submitter">
                            <span className="fw-medium text-dark">
                                {details.created_by_hr ? 'Created by HR' : 'Self-Requested'}
                            </span>
                        </DetailsField>

                        <DetailsField label="Application State">
                            <span className="badge bg-light text-dark border px-2 py-1 fs-12">
                                {details.is_applied ? 'Applied to Payroll' : 'Pending Payroll Application'}
                            </span>
                        </DetailsField>

                        {details.is_applied && details.applied_at && (
                            <DetailsField
                                label="Applied At"
                                value={formatDateText(details.applied_at)}
                                fontMonospace
                            />
                        )}

                        <DetailsField label="Remarks / Rationale">
                            <p className="mb-0 text-muted fs-12" style={{ whiteSpace: 'pre-wrap' }}>
                                {details.remarks || 'No remarks provided.'}
                            </p>
                        </DetailsField>
                    </DetailsCard>
                </Col>
            </Row>

            {/* 4. Edit Modal */}
            <EditSalaryIncrementRequestModal
                show={editModal.open}
                onHide={editModal.hide}
                onSubmit={handleUpdate}
                record={details}
                submitting={submitting}
            />
        </PageAccessGuard>
    );
}
