'use client';

import { useCallback, useEffect, useState, useMemo } from 'react';
import { Badge, Card, CardBody, CardHeader, Col, Row, Table } from 'react-bootstrap';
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
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import formatDateText from '@/utils/formatDateText';
import { showToast } from '@/utils/toast';

import { companyDesignationApi } from '../utils/companyDesignationApi';
import EditCompanyDesignationModal from '../modals/EditCompanyDesignationModal';
import AssignEmployeeModal from '../modals/AssignEmployeeModal';
import BulkAssignEmployeesModal from '@/components/modals/BulkAssignEmployeesModal';
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal';

const FEATURE_NAME = 'designation';

export default function CompanyDesignationDetailsPage() {
    const params = useParams();
    const router = useRouter();
    const designationId = params?.id;

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view', 'update', 'delete', 'assign', 'audit-view',
    ]);

    // 2. States & Modals
    const [details, setDetails] = useState(null);
    const [pageLoading, setPageLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [employeeToRemove, setEmployeeToRemove] = useState(null);
    const [removingEmployee, setRemovingEmployee] = useState(false);

    const editModal = useModal();
    const assignModal = useModal();
    const bulkAssignModal = useModal();

    // 3. Dropdown Utils for Edit & Assignment Modals
    const [companies, setCompanies] = useState([]);

    const loadDetails = useCallback(async () => {
        if (!designationId) return;
        setPageLoading(true);
        try {
            const data = await companyDesignationApi.getById(designationId);
            setDetails(data);
        } catch (err) {
            showToast(err.message || 'Failed to load designation details.', 'danger');
        } finally {
            setPageLoading(false);
        }
    }, [designationId]);

    const loadUtils = useCallback(async () => {
        try {
            const staticRes = await companyDesignationApi.getUtils({ static: 'true' }).catch(() => ({}));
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
            await companyDesignationApi.update(id, payload);
            showToast('Designation updated successfully.', 'success');
            editModal.hide();
            await loadDetails();
        } catch (err) {
            showToast(err.message || 'Failed to update designation.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const handleAssignEmployee = async (payload) => {
        setSubmitting(true);
        try {
            const res = await companyDesignationApi.assignEmployee(payload);
            showToast(res?.message || 'Employee assigned to designation successfully.', 'success');
            assignModal.hide();
            const targetId = payload?.designation_id;
            if (targetId && String(targetId) !== String(designationId)) {
                router.push(`/business-company/designation/${targetId}`);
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
            const res = await companyDesignationApi.bulkAssignEmployees(payload);
            showToast(res?.message || 'Employees assigned to designation successfully.', 'success');
            bulkAssignModal.hide();
            const targetId = payload?.designation_id;
            if (targetId && String(targetId) !== String(designationId)) {
                router.push(`/business-company/designation/${targetId}`);
            } else {
                await loadDetails();
            }
        } catch (err) {
            showToast(err.message || 'Failed to bulk assign employees.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const handleRemoveEmployee = async () => {
        if (!employeeToRemove || !details) return;
        setRemovingEmployee(true);
        try {
            const res = await companyDesignationApi.removeEmployee({
                employee_id: employeeToRemove.employee_id,
                designation_id: Number(designationId),
                company_id: Number(details.company),
            });
            showToast(res?.message || 'Employee removed from designation successfully.', 'success');
            setEmployeeToRemove(null);
            await loadDetails();
        } catch (err) {
            showToast(err.message || 'Failed to remove employee from designation.', 'danger');
        } finally {
            setRemovingEmployee(false);
        }
    };

    const recordActions = useRecordActions({
        modelName: 'Company Designation',
        basePath: '/business-company/designation',
        deleteApiFn: companyDesignationApi.delete,
        historyApiFn: companyDesignationApi.getHistory,
        modelHistoryApiFn: companyDesignationApi.getModelHistory,
        recordLabel: (row) => row?.title || 'Company Designation',
        onDeleteSuccess: () => {
            router.push('/business-company/designation');
        },
    });

    const filteredEmployees = useMemo(() => {
        const list = Array.isArray(details?.employees) ? details.employees : [];
        if (!searchTerm.trim()) return list;
        const term = searchTerm.toLowerCase();
        return list.filter((emp) => {
            const empId = String(emp.employee_id || '').toLowerCase();
            const name = String(emp.name || `${emp.first_name || ''} ${emp.last_name || ''}`).toLowerCase();
            const dept = String(emp.department?.name || '').toLowerCase();
            const loc = String(emp.working_location?.name || '').toLowerCase();
            return empId.includes(term) || name.includes(term) || dept.includes(term) || loc.includes(term);
        });
    }, [details?.employees, searchTerm]);

    if (permissionsLoading || pageLoading || !details) {
        return (
            <LoadingComponent
                subName="Business & Company"
                title="Company Designation Details"
                message="Loading designation details..."
            />
        );
    }

    const totalEmployees = details?.employee_count ?? (details?.employees?.length || 0);

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <DetailsPageHeader
                record={details}
                title={details?.title || 'Company Designation'}
                subTitle={`Company: ${details?.company_name || '—'}${details?.designation_code ? ` | Code: ${details.designation_code}` : ''}`}
                can={can}
                canUpdate={can.update}
                canDelete={can.delete}
                api={companyDesignationApi}
                modelName="Company Designation"
                setIsEditing={editModal.show}
                guideKey="designation/detail"
                guideId="designation/detail.header"
                fallbackUrl="/business-company/designation"
                showDelete={can.delete}
                onDeleteSuccess={() => router.push('/business-company/designation')}
                historyFetchData={() => companyDesignationApi.getHistory(designationId)}
            />

            <Row className="g-3">
                {/* 1. Designation Overview Card */}
                <Col xl={12} {...guideAnchor('designation/detail.overview')}>
                    <DetailsCard title="Designation Overview">
                        <DetailsField label="Designation Title" value={details?.title} />
                        <DetailsField label="Designation Code" value={details?.designation_code || '—'} fontMonospace />
                        <DetailsField label="Company" value={details?.company_name || '—'} />
                        <DetailsField label="Hierarchy Weight">
                            <span className="badge bg-secondary-subtle text-secondary font-monospace fs-12 fw-medium px-2 py-1">
                                {details?.designation_weight !== undefined && details?.designation_weight !== null ? details.designation_weight : 0}
                            </span>
                        </DetailsField>
                        <DetailsField label="Management Level">
                            {details?.is_management ? (
                                <Badge bg="primary" className="badge-soft-primary fs-11 fw-medium px-2 py-1">
                                    Management
                                </Badge>
                            ) : (
                                <span className="text-muted fs-13">Non-Management</span>
                            )}
                        </DetailsField>
                        <DetailsField label="Executive Level">
                            {details?.is_executive ? (
                                <Badge bg="warning" className="badge-soft-warning fs-11 fw-medium px-2 py-1">
                                    Executive
                                </Badge>
                            ) : (
                                <span className="text-muted fs-13">Non-Executive</span>
                            )}
                        </DetailsField>
                        <DetailsField label="Total Assigned Employees">
                            <Badge bg="info" className="badge-soft-info fs-12 fw-semibold px-2 py-1">
                                {totalEmployees}
                            </Badge>
                        </DetailsField>
                    </DetailsCard>
                </Col>

                {/* 2. Assigned Employees Card & Table */}
                <Col xl={12} {...guideAnchor('designation/detail.employees')}>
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
                                        <AppButton
                                            size="sm"
                                            variant="outline-primary"
                                            icon="solar:users-group-two-rounded-broken"
                                            onClick={bulkAssignModal.show}
                                            {...guideAnchor('designation/detail.bulk-assign-button')}
                                        >
                                            Bulk Assign
                                        </AppButton>
                                        <AppButton
                                            size="sm"
                                            variant="primary"
                                            icon="solar:user-plus-broken"
                                            onClick={assignModal.show}
                                            {...guideAnchor('designation/detail.assign-button')}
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
                                                <th scope="col" style={{ width: '160px' }}>Employee ID</th>
                                                <th scope="col">Employee Name</th>
                                                <th scope="col">Department</th>
                                                <th scope="col">Working Location</th>
                                                <th scope="col" style={{ width: '130px' }}>Status</th>
                                                <th scope="col" style={{ width: '150px' }}>Joining Date</th>
                                                {can.assign && <th scope="col" style={{ width: '100px' }} className="text-end">Actions</th>}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {filteredEmployees.map((emp, index) => {
                                                const fullName = emp.name || [emp.first_name, emp.last_name].filter(Boolean).join(' ') || '—';
                                                return (
                                                    <tr key={emp.employee_id || index}>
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
                                                                {emp.department?.name || '—'}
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
                                                                    variant="soft-danger"
                                                                    size="sm"
                                                                    className="p-1 px-2 line-height-1"
                                                                    onClick={() => setEmployeeToRemove(emp)}
                                                                    title="Remove from Designation"
                                                                >
                                                                    <IconifyIcon icon="solar:user-cross-broken" className="fs-15 text-danger" />
                                                                </AppButton>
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
                                        {searchTerm ? 'No matching employees found' : 'No employees assigned to this designation yet.'}
                                    </h6>
                                    <p className="text-muted fs-13 mb-0">
                                        {searchTerm
                                            ? `No employees match "${searchTerm}". Try another search term.`
                                            : 'Assign employees to this designation to track seniority, headcounts, and roles.'}
                                    </p>
                                </div>
                            )}
                        </CardBody>
                    </Card>
                </Col>

                {/* 3. Description & Responsibilities Card */}
                <Col xl={12} {...guideAnchor('designation/detail.description')}>
                    <DetailsCard title="Description & Role Responsibilities">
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
            <EditCompanyDesignationModal
                show={editModal.open}
                onHide={editModal.hide}
                onSubmit={handleUpdate}
                record={details}
                companies={companies}
                submitting={submitting}
            />

            {/* Assign Employee Modal */}
            <AssignEmployeeModal
                guideId="designation/detail.assign"
                show={assignModal.open}
                onHide={assignModal.hide}
                onSubmit={handleAssignEmployee}
                targetDesignation={details}
                companies={companies}
                preselectedCompany={details?.company}
                submitting={submitting}
            />

            {/* Bulk Assign Employees Modal */}
            <BulkAssignEmployeesModal
                guideId="designation/detail.bulk-assign"
                show={bulkAssignModal.open}
                onHide={bulkAssignModal.hide}
                onSubmit={handleBulkAssignEmployees}
                targetType="designation"
                targetEntity={details}
                fetchUtils={companyDesignationApi.getUtils}
                companies={companies}
                preselectedCompany={details?.company}
                submitting={submitting}
            />

            {/* Remove Employee Confirmation Modal */}
            <DeleteConfirmModal
                show={Boolean(employeeToRemove)}
                onHide={() => !removingEmployee && setEmployeeToRemove(null)}
                onConfirm={handleRemoveEmployee}
                title="Remove Employee"
                message={`Are you sure you want to remove this employee from the ${details?.title || ''} designation?`}
                itemName={employeeToRemove?.name || [employeeToRemove?.first_name, employeeToRemove?.last_name].filter(Boolean).join(' ') || employeeToRemove?.employee_id}
                submitting={removingEmployee}
            />

            {/* Global Action Modals (Delete Confirm / Record History / Model History) */}
            <ModuleActionModals recordActions={recordActions} />
        </PageAccessGuard>
    );
}
