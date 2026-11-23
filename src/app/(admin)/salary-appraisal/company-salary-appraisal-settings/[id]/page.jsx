'use client';

import React, { useCallback, useEffect, useState, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Col, Row, Badge, Table, Form } from 'react-bootstrap';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import PageTitle from '@/components/ui/PageTitle';
import LoadingComponent from '@/components/ui/LoadingComponent';
import useModulePermissions from '@/hooks/useModulePermissions';
import { useModal } from '@/hooks/useModalView';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import ActionConfirmModal from '@/components/modals/ActionConfirmModal';
import { showToast } from '@/utils/toast';

import {
    companySalaryAppraisalSettingsApi,
    getMonthName,
} from '../utils/companySalaryAppraisalSettingsApi';
import EditCompanySalaryAppraisalSettingModal from '../modals/EditCompanySalaryAppraisalSettingModal';
import AddExemptEmployeesModal from '../modals/AddExemptEmployeesModal';
import { useExemptEmployeesTableConfig } from '../hooks/useExemptEmployeesTableConfig';

const FEATURE_NAME = 'company-salary-appraisal-settings';

export default function CompanySalaryAppraisalSettingDetailsPage() {
    const params = useParams();
    const router = useRouter();
    const recordId = params?.id;

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view',
        'create',
        'update',
        'delete',
        'audit-view',
        'audit-view-model',
    ]);

    // 2. States & Modals
    const [details, setDetails] = useState(null);
    const [pageLoading, setPageLoading] = useState(true);
    const [fetchError, setFetchError] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [exemptSearch, setExemptSearch] = useState('');
    const [selectedEmployeeIds, setSelectedEmployeeIds] = useState([]);
    const [employeeToRemove, setEmployeeToRemove] = useState(null); // single or null
    const [removingBulk, setRemovingBulk] = useState(false); // boolean for bulk remove

    const editModal = useModal();
    const addEmployeesModal = useModal();
    const removeConfirmModal = useModal();

    // 3. Load Details Record
    const loadDetails = useCallback(async () => {
        if (!recordId) return;
        setPageLoading(true);
        setFetchError(null);
        try {
            const data = await companySalaryAppraisalSettingsApi.getById(recordId);
            setDetails(data);
            setSelectedEmployeeIds([]);
        } catch (err) {
            setFetchError(err.message || 'Failed to load salary appraisal setting details.');
            showToast(err.message || 'Failed to load details.', 'danger');
        } finally {
            setPageLoading(false);
        }
    }, [recordId]);

    useEffect(() => {
        loadDetails();
    }, [loadDetails]);

    // 4. Update Handlers
    const handleUpdate = async (id, formData) => {
        setSubmitting(true);
        try {
            await companySalaryAppraisalSettingsApi.update(id, formData);
            showToast('Salary appraisal setting updated successfully.', 'success');
            editModal.hide();
            await loadDetails();
        } catch (err) {
            showToast(err.message || 'Failed to update salary appraisal setting.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const handleAddExemptEmployees = async (id, formData) => {
        setSubmitting(true);
        try {
            await companySalaryAppraisalSettingsApi.update(id, formData);
            showToast('Exempt employees added successfully.', 'success');
            addEmployeesModal.hide();
            await loadDetails();
        } catch (err) {
            showToast(err.message || 'Failed to add exempt employees.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // Removal Handler (Single or Selected Bulk)
    const handleConfirmRemove = async () => {
        if (!details || !recordId) return;
        setSubmitting(true);
        try {
            const currentList = Array.isArray(details.skip_employees)
                ? details.skip_employees.map(String)
                : [];

            let updatedList = [];
            if (removingBulk) {
                const toRemoveSet = new Set(selectedEmployeeIds.map(String));
                updatedList = currentList.filter((id) => !toRemoveSet.has(id));
            } else if (employeeToRemove) {
                const targetId = String(employeeToRemove.employee_id);
                updatedList = currentList.filter((id) => id !== targetId);
            }

            await companySalaryAppraisalSettingsApi.update(recordId, {
                policy: String(parseFloat(details.policy || 0).toFixed(2)),
                date: Number(details.date || 1),
                month: Number(details.month || 7),
                skip_employees: updatedList,
            });

            showToast('Exemption removed successfully.', 'success');
            removeConfirmModal.hide();
            setEmployeeToRemove(null);
            setRemovingBulk(false);
            setSelectedEmployeeIds([]);
            await loadDetails();
        } catch (err) {
            showToast(err.message || 'Failed to remove exemption.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // Filter exempt employees list
    const filteredExemptEmployees = useMemo(() => {
        const list = details?.skip_employees_details || [];
        if (!exemptSearch.trim()) return list;
        const q = exemptSearch.toLowerCase();
        return list.filter(
            (item) =>
                item.employee_id?.toLowerCase().includes(q) ||
                item.employee_full_name?.toLowerCase().includes(q)
        );
    }, [details?.skip_employees_details, exemptSearch]);

    // Checkbox toggles
    const handleToggleSelectRow = (empId) => {
        const idStr = String(empId);
        setSelectedEmployeeIds((prev) =>
            prev.includes(idStr) ? prev.filter((id) => id !== idStr) : [...prev, idStr]
        );
    };

    const handleToggleSelectAll = () => {
        if (
            filteredExemptEmployees.length > 0 &&
            selectedEmployeeIds.length === filteredExemptEmployees.length
        ) {
            setSelectedEmployeeIds([]);
        } else {
            setSelectedEmployeeIds(
                filteredExemptEmployees.map((e) => String(e.employee_id)).filter(Boolean)
            );
        }
    };

    const allRowsSelected =
        filteredExemptEmployees.length > 0 &&
        selectedEmployeeIds.length === filteredExemptEmployees.length;

    // Table Configuration for Exempted Employees (Must be called before any early returns to obey React Rules of Hooks)
    const { columns: exemptTableColumns } = useExemptEmployeesTableConfig({
        selectedEmployeeIds,
        onToggleSelectRow: handleToggleSelectRow,
        onToggleSelectAll: handleToggleSelectAll,
        allRowsSelected,
        canUpdate: Boolean(can.update),
        onRemove: (emp) => {
            setEmployeeToRemove(emp);
            setRemovingBulk(false);
            removeConfirmModal.show();
        },
    });

    if (permissionsLoading || pageLoading) {
        return (
            <LoadingComponent
                subName="Promotion and Appraisal"
                title="Setting Details"
                message="Loading salary appraisal setting..."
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
                        <h5>Salary Appraisal Setting Not Found</h5>
                        <p className="text-muted">
                            {fetchError || 'The requested appraisal setting record could not be loaded.'}
                        </p>
                        <AppButton
                            variant="primary"
                            onClick={() =>
                                router.push('/salary-appraisal/company-salary-appraisal-settings')
                            }
                        >
                            Back to Settings List
                        </AppButton>
                    </div>
                </div>
            </PageAccessGuard>
        );
    }

    const companyName = details?.company_details?.name || 'Company Setting';
    const companyId = details?.company || details?.company_details?.id;
    const policyPercentage = details?.policy ? `${parseFloat(details.policy).toFixed(2)}%` : '0.00%';
    const monthName = getMonthName(details?.month);
    const day = details?.date || '—';
    const totalExemptCount = details?.skip_employees?.length || details?.skip_employees_details?.length || 0;

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <PageTitle title="Salary Appraisal Setting Details" />

            <DetailsPageHeader
                record={details}
                title={companyName}
                subTitle={`Policy: ${policyPercentage} | Schedule: Day ${day} of ${monthName}`}
                can={can}
                canUpdate={can.update}
                canDelete={can.delete}
                api={companySalaryAppraisalSettingsApi}
                modelName="Salary Appraisal Setting"
                setIsEditing={editModal.show}
                onDeleteSuccess={() => {
                    router.push('/salary-appraisal/company-salary-appraisal-settings');
                }}
                fallbackUrl="/salary-appraisal/company-salary-appraisal-settings"
                historyFetchData={() => companySalaryAppraisalSettingsApi.getHistory(recordId)}
            />

            <Row className="g-3">
                {/* 1. Policy & Schedule Overview Card */}
                <Col xl={12}>
                    <DetailsCard
                        title="Appraisal Policy & Schedule"
                        titleIcon="solar:settings-minimalistic-broken"
                    >
                        <DetailsField label="Company" value={companyName} />
                        <DetailsField label="Appraisal Policy">
                            <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-2 py-1 fs-13 fw-semibold">
                                {policyPercentage}
                            </span>
                        </DetailsField>
                        <DetailsField
                            label="Execution Day of Month"
                            value={`Day ${day}`}
                            fontMonospace
                        />
                        <DetailsField
                            label="Execution Month"
                            value={monthName}
                        />
                    </DetailsCard>
                </Col>

                {/* 2. Exempt Employees List Card */}
                <Col xl={12}>
                    <DetailsCard
                        title={
                            <div className="d-flex align-items-center gap-2">
                                <span>Exempted Employees</span>
                                <Badge bg="primary" className="badge-soft-primary border border-primary border-opacity-25 fs-12 fw-normal">
                                    {totalExemptCount} {totalExemptCount === 1 ? 'record' : 'records'}
                                </Badge>
                            </div>
                        }
                        titleTrailing={
                            can.update && (
                                <div className="d-flex align-items-center gap-2">
                                    {selectedEmployeeIds.length > 0 && (
                                        <AppButton
                                            size="sm"
                                            variant="soft-danger"
                                            icon="solar:trash-bin-trash-broken"
                                            onClick={() => {
                                                setRemovingBulk(true);
                                                setEmployeeToRemove(null);
                                                removeConfirmModal.show();
                                            }}
                                        >
                                            Remove Selected ({selectedEmployeeIds.length})
                                        </AppButton>
                                    )}
                                    <AppButton
                                        size="sm"
                                        variant="primary"
                                        icon="solar:user-plus-broken"
                                        onClick={addEmployeesModal.show}
                                    >
                                        Add Exempt Employees
                                    </AppButton>
                                </div>
                            )
                        }
                    >
                        <div className="w-100 py-1">
                            {details?.skip_employees_details && details.skip_employees_details.length > 0 ? (
                                <div>
                                    <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                                        <p className="text-muted fs-12 mb-0">
                                            The following employees are exempted from automatic appraisal runs under this policy:
                                        </p>
                                        <div style={{ maxWidth: '280px' }} className="w-100">
                                            <Form.Control
                                                type="search"
                                                size="sm"
                                                placeholder="Filter exempt employees..."
                                                value={exemptSearch}
                                                onChange={(e) => setExemptSearch(e.target.value)}
                                            />
                                        </div>
                                    </div>

                                    <div className="table-responsive border rounded">
                                        <Table hover className="table-sm align-middle mb-0">
                                            <thead className="table-light">
                                                <tr>
                                                    {exemptTableColumns.map((col) => (
                                                        <th
                                                            key={col.key}
                                                            style={col.width ? { width: col.width } : undefined}
                                                            className={col.headerClassName}
                                                        >
                                                            {col.headerRender ? col.headerRender() : col.label}
                                                        </th>
                                                    ))}
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {filteredExemptEmployees.length > 0 ? (
                                                    filteredExemptEmployees.map((emp, idx) => {
                                                        const isSelected = selectedEmployeeIds.includes(String(emp.employee_id));
                                                        return (
                                                            <tr key={emp.employee_id || idx} className={isSelected ? 'table-active' : ''}>
                                                                {exemptTableColumns.map((col) => (
                                                                    <td
                                                                        key={col.key}
                                                                        className={col.className}
                                                                    >
                                                                        {col.render
                                                                            ? col.render(emp[col.key], emp, idx)
                                                                            : (emp[col.key] ?? '—')}
                                                                    </td>
                                                                ))}
                                                            </tr>
                                                        );
                                                    })
                                                ) : (
                                                    <tr>
                                                        <td colSpan={exemptTableColumns.length} className="text-center py-4 text-muted fs-12">
                                                            No exempted employees match &quot;{exemptSearch}&quot;
                                                        </td>
                                                    </tr>
                                                )}
                                            </tbody>
                                        </Table>
                                    </div>
                                </div>
                            ) : (
                                <div className="text-center py-4 text-muted">
                                    <IconifyIcon
                                        icon="solar:check-circle-broken"
                                        className="text-success mb-2"
                                        style={{ fontSize: '32px' }}
                                    />
                                    <p className="mb-0 fs-13 fw-medium text-dark">
                                        No Exempted Employees
                                    </p>
                                    <p className="text-muted fs-12 mb-3">
                                        All eligible employees under this company will receive appraisals according to this policy.
                                    </p>
                                    {can.update && (
                                        <AppButton
                                            size="sm"
                                            variant="primary"
                                            icon="solar:user-plus-broken"
                                            onClick={addEmployeesModal.show}
                                        >
                                            Add Exempt Employees
                                        </AppButton>
                                    )}
                                </div>
                            )}
                        </div>
                    </DetailsCard>
                </Col>
            </Row>

            {/* Edit Setting Modal */}
            <EditCompanySalaryAppraisalSettingModal
                show={editModal.open}
                onHide={editModal.hide}
                onSubmit={handleUpdate}
                record={details}
                submitting={submitting}
            />

            {/* Add Exempt Employees Modal */}
            <AddExemptEmployeesModal
                show={addEmployeesModal.open}
                onHide={addEmployeesModal.hide}
                onSubmit={handleAddExemptEmployees}
                record={details}
                submitting={submitting}
            />

            {/* Confirmation Modal for Removing Exempt Employee(s) */}
            <ActionConfirmModal
                show={removeConfirmModal.open}
                onHide={() => {
                    removeConfirmModal.hide();
                    setEmployeeToRemove(null);
                    setRemovingBulk(false);
                }}
                onConfirm={handleConfirmRemove}
                actionName="Remove"
                variant="danger"
                icon="solar:trash-bin-trash-broken"
                submitting={submitting}
                itemName={
                    removingBulk
                        ? `${selectedEmployeeIds.length} Selected Employee(s)`
                        : employeeToRemove
                        ? `${employeeToRemove.employee_full_name || 'Employee'} (${employeeToRemove.employee_id})`
                        : ''
                }
                message={
                    removingBulk
                        ? `Are you sure you want to remove appraisal exemptions for the selected employees? They will become eligible for future appraisal runs.`
                        : `Are you sure you want to remove the appraisal exemption for this employee?`
                }
            />
        </PageAccessGuard>
    );
}
