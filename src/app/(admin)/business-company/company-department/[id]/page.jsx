'use client';

import { useCallback, useEffect, useState, useMemo } from 'react';
import { Badge, Card, CardBody, CardHeader, Col, Form, Row, Table } from 'react-bootstrap';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import PageTitle from '@/components/ui/PageTitle';
import LoadingComponent from '@/components/ui/LoadingComponent';
import useModulePermissions from '@/hooks/useModulePermissions';
import { useModal } from '@/hooks/useModalView';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import AppButton from '@/components/ui/AppButton';
import { guideAnchor } from '@/guidance/anchor';
import StatusBadge from '@/components/ui/StatusBadge';
import ActionConfirmModal from '@/components/modals/ActionConfirmModal';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import formatDateText from '@/utils/formatDateText';
import { showToast } from '@/utils/toast';

import { companyDepartmentApi } from '../utils/companyDepartmentApi';
import EditCompanyDepartmentModal from '../modals/EditCompanyDepartmentModal';
import AssignEmployeeModal from '../modals/AssignEmployeeModal';
import BulkAssignEmployeesModal from '@/components/modals/BulkAssignEmployeesModal';

const FEATURE_NAME = 'company-department';

export default function CompanyDepartmentDetailsPage() {
    const params = useParams();
    const router = useRouter();
    const departmentId = params?.id;

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view', 'update', 'delete', 'assign', 'audit-view',
    ]);

    // 2. States & Modals
    const [details, setDetails] = useState(null);
    const [pageLoading, setPageLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const editModal = useModal();
    const assignModal = useModal();
    const bulkAssignModal = useModal();

    // Employees selected for removal, and the list pending confirmation
    const [selectedIds, setSelectedIds] = useState([]);
    const [removeTargets, setRemoveTargets] = useState([]);

    // 3. Dropdown Utils for Edit & Assignment Modals
    const [companies, setCompanies] = useState([]);

    const loadDetails = useCallback(async () => {
        if (!departmentId) return;
        setPageLoading(true);
        try {
            const data = await companyDepartmentApi.getById(departmentId);
            setDetails(data);
        } catch (err) {
            showToast(err.message || 'Failed to load department details.', 'danger');
        } finally {
            setPageLoading(false);
        }
    }, [departmentId]);

    const loadUtils = useCallback(async () => {
        try {
            const staticRes = await companyDepartmentApi.getUtils({ static: 'true' }).catch(() => ({}));
            setCompanies(staticRes?.companies || []);
        } catch (_) {}
    }, []);

    useEffect(() => {
        loadDetails();
        loadUtils();
    }, [loadDetails, loadUtils]);

    const handleUpdate = async (id, payload) => {
        setSubmitting(true);
        try {
            await companyDepartmentApi.update(id, payload);
            showToast('Department updated successfully.', 'success');
            editModal.hide();
            await loadDetails();
        } catch (err) {
            showToast(err.message || 'Failed to update department.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const handleAssignEmployee = async (payload) => {
        setSubmitting(true);
        try {
            const res = await companyDepartmentApi.assignEmployee(payload);
            showToast(res?.message || 'Employee assigned to department successfully.', 'success');
            assignModal.hide();
            const targetId = payload?.department_id;
            if (targetId && String(targetId) !== String(departmentId)) {
                router.push(`/business-company/company-department/${targetId}`);
            } else {
                await loadDetails();
            }
        } catch (err) {
            showToast(err.message || 'Failed to assign employee.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const handleBulkAssignEmployees = async (payload) => {
        setSubmitting(true);
        try {
            const res = await companyDepartmentApi.bulkAssignEmployees(payload);
            showToast(res?.message || 'Employees assigned to department successfully.', 'success');
            bulkAssignModal.hide();
            const targetId = payload?.department_id;
            if (targetId && String(targetId) !== String(departmentId)) {
                router.push(`/business-company/company-department/${targetId}`);
            } else {
                await loadDetails();
            }
        } catch (err) {
            showToast(err.message || 'Failed to bulk assign employees.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const handleRemoveEmployees = async () => {
        if (removeTargets.length === 0) return;
        setSubmitting(true);
        try {
            const res = await companyDepartmentApi.removeEmployees({
                department_id: Number(departmentId),
                employee_ids: removeTargets.map((emp) => emp.employee_id),
            });
            showToast(res?.message || 'Employees removed from department successfully.', 'success');
            const removed = new Set(removeTargets.map((emp) => emp.employee_id));
            setSelectedIds((prev) => prev.filter((id) => !removed.has(id)));
            setRemoveTargets([]);
            await loadDetails();
        } catch (err) {
            showToast(err.message || 'Failed to remove employees.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const recordActions = useRecordActions({
        modelName: 'Company Department',
        basePath: '/business-company/company-department',
        deleteApiFn: companyDepartmentApi.delete,
        historyApiFn: companyDepartmentApi.getHistory,
        modelHistoryApiFn: companyDepartmentApi.getModelHistory,
        recordLabel: (row) => row?.name || 'Company Department',
        onDeleteSuccess: () => {
            router.push('/business-company/company-department');
        },
    });

    const filteredEmployees = useMemo(() => {
        const list = Array.isArray(details?.employees) ? details.employees : [];
        if (!searchTerm.trim()) return list;
        const term = searchTerm.toLowerCase();
        return list.filter((emp) => {
            const empId = String(emp.employee_id || '').toLowerCase();
            const name = String(emp.name || `${emp.first_name || ''} ${emp.last_name || ''}`).toLowerCase();
            const des = String(emp.designation?.title || '').toLowerCase();
            const loc = String(emp.working_location?.name || '').toLowerCase();
            return empId.includes(term) || name.includes(term) || des.includes(term) || loc.includes(term);
        });
    }, [details?.employees, searchTerm]);

    const allVisibleSelected = filteredEmployees.length > 0
        && filteredEmployees.every((emp) => selectedIds.includes(emp.employee_id));

    const toggleSelectAll = () => {
        const visibleIds = filteredEmployees.map((emp) => emp.employee_id);
        setSelectedIds((prev) => (
            allVisibleSelected
                ? prev.filter((id) => !visibleIds.includes(id))
                : Array.from(new Set([...prev, ...visibleIds]))
        ));
    };

    const toggleSelect = (employeeId) => {
        setSelectedIds((prev) => (
            prev.includes(employeeId) ? prev.filter((id) => id !== employeeId) : [...prev, employeeId]
        ));
    };

    const openBulkRemove = () => {
        const list = Array.isArray(details?.employees) ? details.employees : [];
        setRemoveTargets(list.filter((emp) => selectedIds.includes(emp.employee_id)));
    };

    if (permissionsLoading || pageLoading || !details) {
        return (
            <LoadingComponent
                subName="Business & Company"
                title="Company Department Details"
                message="Loading department details..."
            />
        );
    }

    const typeNames = Array.isArray(details?.department_type_names)
        ? details.department_type_names
        : [];
    const totalEmployees = details?.employee_count ?? (details?.employees?.length || 0);

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <DetailsPageHeader
                record={details}
                title={details?.name || 'Company Department'}
                subTitle={`Company: ${details?.company_name || '—'}${details?.department_code ? ` | Code: ${details.department_code}` : ''}`}
                can={can}
                canUpdate={can.update}
                canDelete={can.delete}
                api={companyDepartmentApi}
                modelName="Company Department"
                setIsEditing={editModal.show}
                guideKey="company-department/detail"
                guideId="company-department/detail.header"
                fallbackUrl="/business-company/company-department"
                showDelete={can.delete}
                onDeleteSuccess={() => router.push('/business-company/company-department')}
                historyFetchData={() => companyDepartmentApi.getHistory(departmentId)}
            />

            <Row className="g-3">
                {/* 1. Department Overview Card */}
                <Col xl={12} {...guideAnchor('company-department/detail.overview')}>
                    <DetailsCard title="Department Overview">
                        <DetailsField label="Department Name" value={details?.name} />
                        <DetailsField label="Department Code" value={details?.department_code || '—'} fontMonospace />
                        <DetailsField
                            label="Department ID Prefix"
                            value={details?.department_id_prefix !== undefined && details?.department_id_prefix !== null ? String(details.department_id_prefix) : '—'}
                            fontMonospace
                        />
                        <DetailsField label="Affiliated Company" value={details?.company_name || '—'} />
                        <DetailsField label="Location" value={details?.location_name || '—'} />
                        <DetailsField label="Parent Department" value={details?.parent_department_name || '—'} />
                        <DetailsField label="Total Assigned Employees">
                            <Badge bg="primary" className="badge-soft-primary fs-12 fw-semibold px-2 py-1">
                                {totalEmployees}
                            </Badge>
                        </DetailsField>
                        <DetailsField label="Department Types">
                            {typeNames.length > 0 ? (
                                <div className="d-flex flex-wrap gap-1">
                                    {typeNames.map((typeName, idx) => (
                                        <Badge key={idx} bg="info" className="badge-soft-info fs-11 fw-normal px-2 py-0.5">
                                            {typeName}
                                        </Badge>
                                    ))}
                                </div>
                            ) : (
                                '—'
                            )}
                        </DetailsField>
                    </DetailsCard>
                </Col>

                {/* 2. Assigned Employees Card & Table */}
                <Col xl={12} {...guideAnchor('company-department/detail.employees')}>
                    <Card className="h-auto details-card-animated border shadow-none mb-0">
                        <CardHeader className="py-2.5 px-3 border-bottom d-flex align-items-center justify-content-between flex-wrap gap-2">
                            <div className="d-flex align-items-center gap-2">
                                <h6 className="mb-0 fw-bold text-dark">
                                    Assigned Employees ({totalEmployees})
                                </h6>
                            </div>
                            <div className="d-flex align-items-center gap-2">
                                {Array.isArray(details?.employees) && details.employees.length > 5 && (
                                    <div style={{ minWidth: '200px' }}>
                                        <input
                                            type="text"
                                            className="form-control form-control-sm"
                                            placeholder="Search employees..."
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                        />
                                    </div>
                                )}
                                {can.assign && (
                                    <>
                                        {selectedIds.length > 0 && (
                                            <AppButton
                                                size="sm"
                                                variant="outline-danger"
                                                icon="solar:user-minus-broken"
                                                onClick={openBulkRemove}
                                            >
                                                Remove Selected ({selectedIds.length})
                                            </AppButton>
                                        )}
                                        <AppButton
                                            size="sm"
                                            variant="outline-primary"
                                            icon="solar:users-group-two-rounded-broken"
                                            onClick={bulkAssignModal.show}
                                            {...guideAnchor('company-department/detail.bulk-assign-button')}
                                        >
                                            Bulk Assign
                                        </AppButton>
                                        <AppButton
                                            size="sm"
                                            variant="primary"
                                            icon="solar:user-plus-broken"
                                            onClick={assignModal.show}
                                            {...guideAnchor('company-department/detail.assign-button')}
                                        >
                                            Assign Employee
                                        </AppButton>
                                    </>
                                )}
                            </div>
                        </CardHeader>
                        <CardBody className="p-0">
                            {filteredEmployees.length > 0 ? (
                                <div className="table-responsive">
                                    <Table hover className="align-middle mb-0 fs-13">
                                        <thead className="table-light text-uppercase fs-11 text-muted">
                                            <tr>
                                                {can.assign && (
                                                    <th scope="col" style={{ width: '40px' }}>
                                                        <Form.Check
                                                            type="checkbox"
                                                            aria-label="Select all employees"
                                                            checked={allVisibleSelected}
                                                            onChange={toggleSelectAll}
                                                        />
                                                    </th>
                                                )}
                                                <th scope="col" style={{ width: '160px' }}>Employee ID</th>
                                                <th scope="col">Employee Name</th>
                                                <th scope="col">Designation</th>
                                                <th scope="col">Working Location</th>
                                                <th scope="col" style={{ width: '130px' }}>Status</th>
                                                <th scope="col" style={{ width: '150px' }}>Joining Date</th>
                                                {can.assign && (
                                                    <th scope="col" className="text-end" style={{ width: '90px' }}>Action</th>
                                                )}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {filteredEmployees.map((emp, index) => {
                                                const fullName = emp.name || [emp.first_name, emp.last_name].filter(Boolean).join(' ') || '—';
                                                return (
                                                    <tr key={emp.employee_id || index}>
                                                        {can.assign && (
                                                            <td>
                                                                <Form.Check
                                                                    type="checkbox"
                                                                    aria-label={`Select ${fullName}`}
                                                                    checked={selectedIds.includes(emp.employee_id)}
                                                                    onChange={() => toggleSelect(emp.employee_id)}
                                                                />
                                                            </td>
                                                        )}
                                                        <td>
                                                            <Link
                                                                href={`/employees/${emp.employee_id}`}
                                                                className="font-monospace fw-semibold text-primary px-2 py-1 rounded bg-primary-subtle text-decoration-none d-inline-block fs-12"
                                                            >
                                                                {emp.employee_id}
                                                            </Link>
                                                        </td>
                                                        <td>
                                                            <span className="fw-bold text-dark">{fullName}</span>
                                                        </td>
                                                        <td>
                                                            <span className="text-body-secondary">
                                                                {emp.designation?.title || '—'}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <span className="text-body-secondary">
                                                                {emp.working_location?.name || '—'}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <StatusBadge value={emp.status || 'Active'} />
                                                        </td>
                                                        <td className="font-monospace text-muted fs-12">
                                                            {emp.joining_date ? formatDateText(emp.joining_date) : '—'}
                                                        </td>
                                                        {can.assign && (
                                                            <td className="text-end">
                                                                <AppButton
                                                                    size="sm"
                                                                    variant="outline-danger"
                                                                    icon="solar:user-minus-broken"
                                                                    title="Remove from department"
                                                                    onClick={() => setRemoveTargets([emp])}
                                                                />
                                                            </td>
                                                        )}
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </Table>
                                </div>
                            ) : (
                                <div className="text-center py-5 px-3">
                                    <div className="avatar-md mx-auto mb-3 text-muted d-flex align-items-center justify-content-center">
                                        <IconifyIcon icon="solar:users-group-two-rounded-broken" className="fs-48 text-muted opacity-50" />
                                    </div>
                                    <h6 className="text-dark fw-semibold mb-1">
                                        {searchTerm ? 'No matching employees found' : 'No employees assigned to this department yet.'}
                                    </h6>
                                    <p className="text-muted fs-13 mb-3">
                                        {searchTerm
                                            ? `No employees match "${searchTerm}". Try another search term.`
                                            : 'Assign employees to this department to track headcounts, designations, and hierarchy.'}
                                    </p>
                                    {!searchTerm && can.assign && (
                                        <div className="d-flex justify-content-center gap-2">
                                            <AppButton
                                                size="sm"
                                                variant="primary"
                                                icon="solar:user-plus-broken"
                                                onClick={assignModal.show}
                                            >
                                                Assign Employee
                                            </AppButton>
                                            <AppButton
                                                size="sm"
                                                variant="outline-primary"
                                                icon="solar:users-group-two-rounded-broken"
                                                onClick={bulkAssignModal.show}
                                            >
                                                Bulk Assign
                                            </AppButton>
                                        </div>
                                    )}
                                </div>
                            )}
                        </CardBody>
                    </Card>
                </Col>

                {/* 3. Description & Responsibilities Card */}
                <Col xl={12} {...guideAnchor('company-department/detail.description')}>
                    <DetailsCard title="Description & Responsibilities">
                        <DetailsField
                            label="Description"
                            xl={12}
                            lg={12}
                            md={12}
                            sm={12}
                            value={details?.description || '—'}
                        />
                    </DetailsCard>
                </Col>

                {/* 4. System & Audit Information Card */}
                <Col xl={12}>
                    <DetailsCard title="System & Audit Information">
                        <DetailsField
                            label="Created At"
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
            <EditCompanyDepartmentModal
                show={editModal.open}
                onHide={editModal.hide}
                onSubmit={handleUpdate}
                record={details}
                companies={companies}
                submitting={submitting}
            />

            {/* Assign Employee Modal */}
            <AssignEmployeeModal
                guideId="company-department/detail.assign"
                show={assignModal.open}
                onHide={assignModal.hide}
                onSubmit={handleAssignEmployee}
                targetDepartment={details}
                companies={companies}
                preselectedCompany={details?.company}
                submitting={submitting}
            />

            {/* Bulk Assign Employees Modal */}
            <BulkAssignEmployeesModal
                guideId="company-department/detail.bulk-assign"
                show={bulkAssignModal.open}
                onHide={bulkAssignModal.hide}
                onSubmit={handleBulkAssignEmployees}
                targetType="department"
                targetEntity={details}
                fetchUtils={companyDepartmentApi.getUtils}
                companies={companies}
                preselectedCompany={details?.company}
                submitting={submitting}
            />

            {/* Remove Employee(s) Confirm Modal */}
            <ActionConfirmModal
                show={removeTargets.length > 0}
                onHide={() => !submitting && setRemoveTargets([])}
                onConfirm={handleRemoveEmployees}
                actionName="Remove"
                actionTimeName="Removing"
                variant="danger"
                icon="solar:user-minus-broken"
                irreversible={false}
                submitting={submitting}
                message={
                    removeTargets.length === 1
                        ? `Remove this employee from ${details?.name}? They will be left without a department.`
                        : `Remove ${removeTargets.length} employees from ${details?.name}? They will be left without a department.`
                }
                itemName={
                    removeTargets.length === 1
                        ? `${removeTargets[0].name || [removeTargets[0].first_name, removeTargets[0].last_name].filter(Boolean).join(' ')} (${removeTargets[0].employee_id})`
                        : ''
                }
            />

            {/* Global Action Modals (Delete Confirm / Record History / Model History) */}
            <ModuleActionModals recordActions={recordActions} />
        </PageAccessGuard>
    );
}
