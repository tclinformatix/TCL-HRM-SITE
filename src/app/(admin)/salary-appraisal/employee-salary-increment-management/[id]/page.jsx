'use client';

import { useCallback, useEffect, useState } from 'react';
import { Col, Row, Badge, Table } from 'react-bootstrap';
import { useParams, useRouter } from 'next/navigation';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import LoadingComponent from '@/components/ui/LoadingComponent';
import useModulePermissions from '@/hooks/useModulePermissions';
import { useModal } from '@/hooks/useModalView';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import SignatoryCard, { hasSignatoryData } from '@/components/signatory/SignatoryCard';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import StatusBadge from '@/components/ui/StatusBadge';
import AppButton from '@/components/ui/AppButton';
import formatDateText from '@/utils/formatDateText';
import { formatCurrency } from '@/utils/numberFormatter';
import { showToast } from '@/utils/toast';

import { salaryIncrementManagementApi } from '../utils/salaryIncrementManagementApi';
import EditSalaryIncrementModal from '../modals/EditSalaryIncrementModal';

const FEATURE_NAME = 'employee-salary-increment-management';

export default function SalaryIncrementDetailsPage() {
    const params = useParams();
    const router = useRouter();
    const recordId = params?.id;

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view',
        'update',
        'cancel',
        'submit',
        'audit-view',
    ]);

    // 2. State & Modals
    const [details, setDetails] = useState(null);
    const [pageLoading, setPageLoading] = useState(true);
    const [fetchError, setFetchError] = useState(null);
    const [submittingUpdate, setSubmittingUpdate] = useState(false);
    const editModal = useModal();

    const loadDetails = useCallback(async () => {
        if (!recordId) return;
        setPageLoading(true);
        setFetchError(null);
        try {
            const data = await salaryIncrementManagementApi.getById(recordId);
            setDetails(data);
        } catch (err) {
            console.error('Failed to load salary increment details:', err);
            setFetchError(err.message || 'Failed to load salary increment details.');
            showToast(err.message || 'Failed to load details.', 'danger');
        } finally {
            setPageLoading(false);
        }
    }, [recordId]);

    useEffect(() => {
        loadDetails();
    }, [loadDetails]);

    // Update Handler
    const handleUpdate = async (formData) => {
        setSubmittingUpdate(true);
        try {
            await salaryIncrementManagementApi.update(recordId, formData);
            showToast('Salary increment request updated successfully.', 'success');
            editModal.hide();
            await loadDetails();
        } catch (err) {
            console.error('Failed to update salary increment:', err);
            showToast(err.message || 'Failed to update salary increment request.', 'danger');
        } finally {
            setSubmittingUpdate(false);
        }
    };

    if (permissionsLoading || pageLoading) {
        return (
            <LoadingComponent
                subName="Promotion and Appraisal"
                title="Salary Increment Details"
                message="Loading salary increment details..."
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
                        <h5>Salary Increment Record Not Found</h5>
                        <p className="text-muted">
                            {fetchError || 'The requested salary increment record could not be loaded.'}
                        </p>
                        <AppButton
                            variant="primary"
                            onClick={() => router.push('/salary-appraisal/employee-salary-increment-management')}
                        >
                            Back to Increment List
                        </AppButton>
                    </div>
                </div>
            </PageAccessGuard>
        );
    }

    const emp = details?.employee_details || {};
    const fullName = emp.employee_full_name || 'Employee';
    const employeeId = emp.employee_id || '';

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <DetailsPageHeader
                record={details}
                title={`${fullName} - Salary Increment`}
                subTitle={`ID: ${employeeId || '—'} | Submitted: ${details?.created_at ? formatDateText(details.created_at) : '—'}`}
                can={can}
                api={salaryIncrementManagementApi}
                modelName="Salary Increment"
                isHrm={true}
                enableWorkflow={true}
                onWorkflowSuccess={loadDetails}
                setIsEditing={editModal.show}
                fallbackUrl="/salary-appraisal/employee-salary-increment-management"
                historyFetchData={() => salaryIncrementManagementApi.getHistory(recordId)}
            />

            <Row className="g-3">
                {/* 1. Employee Profile Summary Card */}
                <Col xl={12}>
                    <DetailsCard
                        title="Employee Profile"
                        titleIcon="solar:user-id-broken"
                    >
                        <DetailsField label="Full Name" value={fullName} />
                        <DetailsField label="Employee ID" value={employeeId} fontMonospace />
                        <DetailsField
                            label="Department"
                            value={emp.employee_department_name || '—'}
                        />
                        <DetailsField
                            label="Designation"
                            value={emp.employee_designation_name || '—'}
                        />
                        <DetailsField label="Employee Status">
                            <Badge
                                bg={emp.employee_status === 'Active' ? 'success' : 'secondary'}
                                className={`badge-soft-${emp.employee_status === 'Active' ? 'success' : 'secondary'} fs-11 fw-medium px-2 py-0.5 rounded-pill`}
                            >
                                {emp.employee_status || 'Active'}
                            </Badge>
                        </DetailsField>
                    </DetailsCard>
                </Col>

                {/* 2. Salary Appraisal & Increment Breakdown Card */}
                <Col xl={12}>
                    <div className="card shadow-sm border">
                        <div className="card-header bg-transparent border-bottom py-3 d-flex align-items-center gap-2">
                            <IconifyIcon
                                icon="solar:wallet-money-broken"
                                className="text-primary fs-18"
                            />
                            <h6 className="card-title mb-0 fw-semibold fs-14">
                                Salary Appraisal Breakdown
                            </h6>
                        </div>
                        <div className="card-body">
                            <Row className="g-3 text-center">
                                <Col xs={6} md={3}>
                                    <div className="p-3 border rounded bg-light-subtle h-100 d-flex flex-column justify-content-center">
                                        <span className="text-muted fs-12 mb-1">Current Base Salary</span>
                                        <span className="fs-18 fw-bold text-dark font-monospace">
                                            {formatCurrency(details?.current_salary)}
                                        </span>
                                    </div>
                                </Col>
                                <Col xs={6} md={3}>
                                    <div className="p-3 border rounded bg-primary-subtle h-100 d-flex flex-column justify-content-center">
                                        <span className="text-primary fs-12 mb-1">Increment Rate</span>
                                        <span className="fs-18 fw-bold text-primary font-monospace">
                                            +{parseFloat(details?.increment_percentage || 0).toFixed(2)}%
                                        </span>
                                    </div>
                                </Col>
                                <Col xs={6} md={3}>
                                    <div className="p-3 border rounded bg-light-subtle h-100 d-flex flex-column justify-content-center">
                                        <span className="text-muted fs-12 mb-1">Increment Amount</span>
                                        <span className="fs-18 fw-bold text-primary font-monospace">
                                            +{formatCurrency(details?.final_increment)}
                                        </span>
                                    </div>
                                </Col>
                                <Col xs={6} md={3}>
                                    <div className="p-3 border rounded bg-success-subtle h-100 d-flex flex-column justify-content-center">
                                        <span className="text-success fs-12 mb-1">Final Proposed Salary</span>
                                        <span className="fs-18 fw-bold text-success font-monospace">
                                            {formatCurrency(details?.final_salary)}
                                        </span>
                                    </div>
                                </Col>
                            </Row>
                        </div>
                    </div>
                </Col>

                {/* 3. Assignment Progression Comparison (Current vs Proposed) */}
                <Col xl={12}>
                    <div className="card shadow-sm border">
                        <div className="card-header bg-transparent border-bottom py-3 d-flex align-items-center gap-2">
                            <IconifyIcon
                                icon="solar:transfer-horizontal-broken"
                                className="text-primary fs-18"
                            />
                            <h6 className="card-title mb-0 fw-semibold fs-14">
                                Assignment Progression Comparison
                            </h6>
                        </div>
                        <div className="card-body p-0">
                            <div className="table-responsive">
                                <Table hover className="table align-middle mb-0">
                                    <thead className="bg-light-subtle text-muted fs-12">
                                        <tr>
                                            <th style={{ width: '25%' }}>Attribute</th>
                                            <th style={{ width: '37.5%' }}>Current Assignment</th>
                                            <th style={{ width: '37.5%' }}>Proposed Assignment</th>
                                        </tr>
                                    </thead>
                                    <tbody className="fs-13">
                                        <tr>
                                            <td className="fw-semibold text-muted">Designation</td>
                                            <td>
                                                <span className="fw-medium text-body">
                                                    {details?.current_designation_details?.title || '—'}
                                                </span>
                                            </td>
                                            <td>
                                                <span className="fw-bold text-primary">
                                                    {details?.final_designation_details?.title || '—'}
                                                </span>
                                            </td>
                                        </tr>
                                        <tr>
                                            <td className="fw-semibold text-muted">Salary Structure</td>
                                            <td>
                                                <span className="fw-medium text-body">
                                                    {details?.current_salary_structure_details?.structure_name || '—'}
                                                </span>
                                            </td>
                                            <td>
                                                <span className="fw-bold text-primary">
                                                    {details?.final_salary_structure_details?.structure_name || '—'}
                                                </span>
                                            </td>
                                        </tr>
                                        <tr>
                                            <td className="fw-semibold text-muted">Working Location</td>
                                            <td>
                                                <span className="fw-medium text-body">
                                                    {details?.current_working_location_details?.name || '—'}
                                                </span>
                                            </td>
                                            <td>
                                                <span className="fw-bold text-primary">
                                                    {details?.final_working_location_details?.name || '—'}
                                                </span>
                                            </td>
                                        </tr>
                                        <tr>
                                            <td className="fw-semibold text-muted">Department</td>
                                            <td>
                                                <span className="fw-medium text-body">
                                                    {details?.current_department_details?.name || '—'}
                                                </span>
                                            </td>
                                            <td>
                                                <span className="fw-bold text-primary">
                                                    {details?.final_department_details?.name || '—'}
                                                </span>
                                            </td>
                                        </tr>
                                    </tbody>
                                </Table>
                            </div>
                        </div>
                    </div>
                </Col>

                {/* 4. Timeline & Lifecycle Status Card */}
                <Col xl={12}>
                    <DetailsCard
                        title="Timeline & Status Lifecycle"
                        titleIcon="solar:calendar-date-broken"
                    >
                        <DetailsField label="Status">
                            <StatusBadge value={details?.status_display || details?.status} />
                        </DetailsField>
                        <DetailsField label="Applied Status">
                            <Badge
                                bg={details?.is_applied ? 'success' : 'secondary'}
                                className={`badge-soft-${details?.is_applied ? 'success' : 'secondary'} fs-11 px-2 py-0.5 rounded-pill`}
                            >
                                {details?.is_applied
                                    ? `Applied ${details?.applied_at ? `on ${formatDateText(details.applied_at)}` : ''}`
                                    : 'Pending Application'}
                            </Badge>
                        </DetailsField>
                        <DetailsField
                            label="Effective From"
                            value={details?.effective_from ? formatDateText(details.effective_from) : '—'}
                            fontMonospace
                        />
                        <DetailsField
                            label="Effective To"
                            value={details?.effective_to ? formatDateText(details.effective_to) : 'Indefinite / Permanent'}
                            fontMonospace
                        />
                        <DetailsField
                            label="Created By HR"
                            value={details?.created_by_hr ? 'Yes' : 'No'}
                        />
                        <DetailsField
                            label="Remarks"
                            value={details?.remarks || 'No remarks provided.'}
                        />
                    </DetailsCard>
                </Col>

                {/* 5. Signatory Approval Workflow Card (if present) */}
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

            {/* Edit Modal Overlay */}
            <EditSalaryIncrementModal
                show={editModal.open}
                onHide={editModal.hide}
                onSubmit={handleUpdate}
                record={details}
                companyId={details?.current_working_location_details?.company_id}
                submitting={submittingUpdate}
            />
        </PageAccessGuard>
    );
}
