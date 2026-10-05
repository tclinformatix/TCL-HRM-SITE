'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Col, Row, Badge, Table } from 'react-bootstrap';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import LoadingComponent from '@/components/ui/LoadingComponent';
import useModulePermissions from '@/hooks/useModulePermissions';
import { useModal } from '@/hooks/useModalView';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import StatusBadge from '@/components/ui/StatusBadge';
import formatDateText from '@/utils/formatDateText';
import { formatCurrency } from '@/utils/numberFormatter';
import { showToast } from '@/utils/toast';
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { guideAnchor } from '@/guidance/anchor';

import { employeeSalaryStructureApi } from '../utils/employeeSalaryStructureApi';
import EditEmployeeSalaryStructureModal from '../modals/EditEmployeeSalaryStructureModal';

const FEATURE_NAME = 'employee-salary-structures';

export default function EmployeeSalaryStructureDetailsPage() {
    const params = useParams();
    const router = useRouter();
    const searchParams = useSearchParams();
    const recordId = params?.id;
    const companyQuery = searchParams.get('company') || searchParams.get('company_id') || '';

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view', 'create', 'update', 'delete', 'audit-view',
    ]);

    // 2. States & Modals
    const [details, setDetails] = useState(null);
    const [pageLoading, setPageLoading] = useState(true);
    const [fetchError, setFetchError] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const editModal = useModal();

    const loadDetails = useCallback(async () => {
        if (!recordId) return;
        setPageLoading(true);
        setFetchError(null);
        try {
            const queryParams = companyQuery ? { company_id: companyQuery } : {};
            const data = await employeeSalaryStructureApi.getById(recordId, queryParams);
            setDetails(data);
        } catch (err) {
            setFetchError(err.message || 'Failed to load salary structure details.');
            showToast(err.message || 'Failed to load salary structure details.', 'danger');
        } finally {
            setPageLoading(false);
        }
    }, [recordId, companyQuery]);

    useEffect(() => {
        loadDetails();
    }, [loadDetails]);

    // Normalized record for DetailsPageHeader
    const normalizedRecord = useMemo(() => {
        if (!details) return null;
        const empName = details.employee_details?.employee_full_name || details.employee || 'Employee';
        const structName = details.salary_structure_details?.structure_name || 'Salary Structure';
        return {
            ...details,
            name: `${empName} - ${structName}`,
            can_edit: true,
            can_delete: true,
        };
    }, [details]);

    // Update Handler
    const handleUpdate = async (payload) => {
        setSubmitting(true);
        try {
            await employeeSalaryStructureApi.update(recordId, payload);
            showToast('Employee salary structure updated successfully.', 'success');
            editModal.hide();
            await loadDetails();
        } catch (err) {
            showToast(err.message || 'Failed to update salary structure.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const recordActions = useRecordActions({
        modelName: 'Employee Salary Structure',
        basePath: '/employees/employee-salary-structures',
        historyApiFn: employeeSalaryStructureApi.getHistory,
        recordLabel: (row) =>
            row?.employee_details?.employee_full_name
                ? `${row.employee_details.employee_full_name} (${row.salary_structure_details?.structure_name || 'Salary Structure'})`
                : 'Employee Salary Structure',
    });

    if (permissionsLoading || pageLoading) {
        return (
            <LoadingComponent
                subName="Core HR"
                title="Salary Structure Details"
                message="Loading salary structure details..."
            />
        );
    }

    if (fetchError || !details) {
        return (
            <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
                <div className="card my-3">
                    <div className="card-body text-center py-5">
                        <IconifyIcon icon="solar:danger-triangle-broken" className="text-warning mb-3" style={{ fontSize: '48px' }} />
                        <h5>Salary Structure Assignment Not Found</h5>
                        <p className="text-muted">{fetchError || 'The requested salary structure record could not be loaded.'}</p>
                        <AppButton variant="primary" onClick={() => router.push('/employees/employee-salary-structures')}>
                            Back to Salary Structures List
                        </AppButton>
                    </div>
                </div>
            </PageAccessGuard>
        );
    }

    const emp = details?.employee_details || {};
    const struct = details?.salary_structure_details || {};
    const fullName = details?.employee_full_name || emp?.employee_full_name || details?.employee || 'Employee';
    const employeeId = details?.employee_code || emp?.employee_id || details?.employee || '';
    const structureName = details?.structure_name || struct?.structure_name || 'Salary Structure';
    const breakdown = details?.salary_breakdown || {};
    const totals = breakdown?.totals || {};
    const allowances = breakdown?.allowances || [];
    const deductions = breakdown?.deductions || [];

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <DetailsPageHeader
                guideKey="employee-salary-structures/detail"
                guideId="employee-salary-structures/detail.header"
                record={normalizedRecord}
                title={`${fullName} - ${structureName}`}
                subTitle={`ID: ${employeeId} | Effective: ${details?.effective_from ? formatDateText(details.effective_from) : '—'}`}
                can={can}
                api={employeeSalaryStructureApi}
                modelName="Salary Structure Assignment"
                isHrm={true}
                showDelete={can.delete !== false}
                onDeleteSuccess={() => router.push('/employees/employee-salary-structures')}
                setIsEditing={editModal.show}
                fallbackUrl="/employees/employee-salary-structures"
                asDropdown={true}
                showSignatory={false}
                historyFetchData={() => employeeSalaryStructureApi.getHistory(recordId)}
            />

            <Row className="g-3">
                {/* 1. Employee Profile Summary Card */}
                <Col xl={12} {...guideAnchor('employee-salary-structures/detail.employee_profile')}>
                    <DetailsCard
                        title="Employee Profile"
                        titleIcon="solar:user-id-broken"
                    >
                        <DetailsField label="Full Name" value={fullName} />
                        <DetailsField label="Employee ID" value={employeeId} fontMonospace />
                        <DetailsField label="Company" value={emp?.company_name || struct?.company_name || '—'} />
                        <DetailsField label="Department" value={emp?.department || '—'} />
                        <DetailsField label="Designation" value={emp?.designation || '—'} />
                    </DetailsCard>
                </Col>

                {/* 2. Structure & Assignment Specifications Card */}
                <Col xl={12} {...guideAnchor('employee-salary-structures/detail.structure_assignment_specifications')}>
                    <DetailsCard
                        title="Structure & Assignment Specifications"
                        titleIcon="solar:wallet-money-broken"
                    >
                        <DetailsField label="Assignment Status">
                            <StatusBadge value={details?.is_active ? 'active' : 'inactive'} />
                        </DetailsField>
                        <DetailsField label="Structure Name" value={structureName || '—'} />
                        <DetailsField label="Salary Grade" value={struct?.salary_grade_name || '—'} />
                        <DetailsField
                            label="Salary Type"
                            value={(details?.salary_type || struct?.salary_type || 'BASE_SALARY').replace(/_/g, ' ')}
                        />
                        <DetailsField
                            label="Structure Default Base"
                            value={struct?.base_salary !== null && struct?.base_salary !== undefined ? formatCurrency(struct.base_salary) : '—'}
                            fontMonospace
                        />
                        <DetailsField
                            label="Custom Base Salary"
                            value={details?.custom_base_salary !== null && details?.custom_base_salary !== undefined ? formatCurrency(details.custom_base_salary) : 'Not overridden'}
                            fontMonospace
                            fwSemibold={Boolean(details?.custom_base_salary)}
                        />
                        {details?.custom_hourly_rate && (
                            <DetailsField
                                label="Custom Hourly Rate"
                                value={formatCurrency(details.custom_hourly_rate)}
                                fontMonospace
                            />
                        )}
                        <DetailsField
                            label="Effective From"
                            value={details?.effective_from ? formatDateText(details.effective_from) : '—'}
                            fontMonospace
                        />
                        <DetailsField
                            label="Effective To"
                            value={details?.effective_to ? formatDateText(details.effective_to) : 'Present / Open'}
                            fontMonospace
                        />
                    </DetailsCard>
                </Col>

                {/* 3. Salary Breakdown & Components Card */}
                <Col xl={12} {...guideAnchor('employee-salary-structures/detail.salary_breakdown_financial_components')}>
                    <DetailsCard
                        title="Salary Breakdown & Financial Components"
                        titleIcon="solar:calculator-minimalistic-broken"
                    >
                        <DetailsField
                            label="Monthly Base Salary"
                            value={breakdown?.monthly_salary ? formatCurrency(breakdown.monthly_salary) : (details?.base_salary ? formatCurrency(details.base_salary) : '—')}
                            fontMonospace
                            fwSemibold
                        />
                        <DetailsField
                            label="Gross Salary"
                            value={totals?.gross_salary ? formatCurrency(totals.gross_salary) : '—'}
                            fontMonospace
                            fwSemibold
                        />
                        <DetailsField
                            label="Total Allowances"
                            value={totals?.total_allowances ? formatCurrency(totals.total_allowances) : '0.00'}
                            fontMonospace
                        />
                        <DetailsField
                            label="Total Deductions"
                            value={totals?.total_deductions ? formatCurrency(totals.total_deductions) : '0.00'}
                            fontMonospace
                        />
                        <DetailsField
                            label="Net Salary"
                            value={totals?.net_salary ? formatCurrency(totals.net_salary) : '—'}
                            fontMonospace
                            fwSemibold
                        />

                        {/* Allowances List Table (if available) */}
                        {allowances.length > 0 && (
                            <DetailsField label="Allowances Breakdown" xl={12} lg={12} md={12} sm={12}>
                                <div className="table-responsive border rounded mt-1">
                                    <Table size="sm" className="mb-0">
                                        <thead className="table-light">
                                            <tr>
                                                <th className="fs-12">Component</th>
                                                <th className="fs-12 text-end">Amount</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {allowances.map((item, idx) => (
                                                <tr key={idx}>
                                                    <td className="fs-12">{item.name || item.allowance_name}</td>
                                                    <td className="fs-12 text-end font-monospace">{formatCurrency(item.amount)}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </Table>
                                </div>
                            </DetailsField>
                        )}

                        {/* Deductions List Table (if available) */}
                        {deductions.length > 0 && (
                            <DetailsField label="Deductions Breakdown" xl={12} lg={12} md={12} sm={12}>
                                <div className="table-responsive border rounded mt-1">
                                    <Table size="sm" className="mb-0">
                                        <thead className="table-light">
                                            <tr>
                                                <th className="fs-12">Component</th>
                                                <th className="fs-12 text-end">Amount</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {deductions.map((item, idx) => (
                                                <tr key={idx}>
                                                    <td className="fs-12">{item.name || item.deduction_name}</td>
                                                    <td className="fs-12 text-end font-monospace">{formatCurrency(item.amount)}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </Table>
                                </div>
                            </DetailsField>
                        )}
                    </DetailsCard>
                </Col>

                {/* 4. Remarks & Audit Metadata */}
                <Col xl={12} {...guideAnchor('employee-salary-structures/detail.remarks_audit_information')}>
                    <DetailsCard
                        title="Remarks & Audit Information"
                        titleIcon="solar:notes-broken"
                    >
                        <DetailsField
                            label="Remarks"
                            xl={12}
                            lg={12}
                            md={12}
                            sm={12}
                        >
                            {details?.remarks ? (
                                <div style={{ whiteSpace: 'pre-wrap', lineHeight: '1.6' }} className="text-body fs-13">
                                    {details.remarks}
                                </div>
                            ) : (
                                <span className="text-muted fs-12">No remarks provided.</span>
                            )}
                        </DetailsField>

                        <DetailsField
                            label="Assigned At"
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
            </Row>

            {/* Edit Modal */}
            <EditEmployeeSalaryStructureModal
                show={editModal.open}
                onHide={editModal.hide}
                onSubmit={handleUpdate}
                record={details}
                companyId={companyQuery}
                submitting={submitting}
            />

            {/* Global Record History Modals */}
            <ModuleActionModals recordActions={recordActions} />
        </PageAccessGuard>
    );
}
