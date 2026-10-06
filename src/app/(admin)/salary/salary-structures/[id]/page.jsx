'use client';

import { useCallback, useEffect, useState, useMemo, useRef } from 'react';
import { Badge, Col, Row, Card, CardBody, Table, Spinner, Form, Collapse } from 'react-bootstrap';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import useUrlFilter from '@/hooks/useUrlFilter';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import PageTitle from '@/components/ui/PageTitle';
import LoadingComponent from '@/components/ui/LoadingComponent';
import useModulePermissions from '@/hooks/useModulePermissions';
import { useModal } from '@/hooks/useModalView';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import StatusBadge from '@/components/ui/StatusBadge';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';
import TableSearch from '@/components/table/TableSearch';
import PaginationBar from '@/components/table/PaginationBar';
import formatDateText from '@/utils/formatDateText';
import { formatCurrency } from '@/utils/numberFormatter';
import { showToast } from '@/utils/toast';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import ActionConfirmModal from '@/components/modals/ActionConfirmModal';
import useAssignedEmployeesTableConfig from '../hooks/useAssignedEmployeesTableConfig';

import { salaryStructureApi } from '../utils/salaryStructureApi';
import EditSalaryStructureModal from '../modals/EditSalaryStructureModal';
import CloneSalaryStructureModal from '../modals/CloneSalaryStructureModal';
import SalaryBreakdownModal from '../modals/SalaryBreakdownModal';
import ValidateSalaryStructureModal from '../modals/ValidateSalaryStructureModal';
import CompareSalaryStructuresModal from '../modals/CompareSalaryStructuresModal';
import RemoveEmployeesModal from '../modals/RemoveEmployeesModal';
import AssignEmployeesModal from '../modals/AssignEmployeesModal';
import ManageStructureComponentsModal from '../modals/ManageStructureComponentsModal';

const FEATURE_NAME = 'salary-structures';

export default function SalaryStructureDetailsPage() {
    const params = useParams();
    const router = useRouter();
    const recordId = params?.id;

    const searchParams = useSearchParams();
    const patchUrl = useUrlFilter();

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
    const [submitting, setSubmitting] = useState(false);
    const [componentLookup, setComponentLookup] = useState({ allowances: [], deductions: [] });

    const editModal = useModal();
    const cloneModal = useModal();
    const breakdownModal = useModal();
    const validateModal = useModal();
    const compareModal = useModal();
    const removeModal = useModal();
    const assignModal = useModal();
    const manageAllowancesModal = useModal();
    const manageDeductionsModal = useModal();
    const [removingComponentId, setRemovingComponentId] = useState(null);
    const [componentToRemove, setComponentToRemove] = useState(null); // { type: 'allowance' | 'deduction', item: object }
    const confirmRemoveModal = useModal();
    const [peerStructures, setPeerStructures] = useState([]);
    const [isComponentsOpen, setIsComponentsOpen] = useState(true);

    const [assignedEmployees, setAssignedEmployees] = useState([]);
    const [employeesLoading, setEmployeesLoading] = useState(false);
    const [employeesToRemove, setEmployeesToRemove] = useState([]);
    const [selectedRowIds, setSelectedRowIds] = useState([]);

    // URL-synced pagination, search, and status filters
    const urlPage = parseInt(searchParams.get('emp_page') || '1', 10);
    const urlPageSize = parseInt(searchParams.get('emp_page_size') || '20', 10);
    const urlSearch = searchParams.get('emp_search') || '';
    const urlStatus = searchParams.get('emp_status') || '';

    const [empSearch, setEmpSearch] = useState(urlSearch);
    const [debouncedEmpSearch, setDebouncedEmpSearch] = useState(urlSearch);
    const [empStatus, setEmpStatus] = useState(urlStatus); // '' | 'true' | 'false'
    const [empPage, setEmpPage] = useState(isNaN(urlPage) || urlPage < 1 ? 1 : urlPage);
    const [empPageSize, setEmpPageSize] = useState(isNaN(urlPageSize) || urlPageSize < 1 ? 20 : urlPageSize);
    const [empPagination, setEmpPagination] = useState({
        count: 0,
        total_pages: 1,
        current_page: isNaN(urlPage) || urlPage < 1 ? 1 : urlPage,
        page_size: isNaN(urlPageSize) || urlPageSize < 1 ? 20 : urlPageSize,
        next: null,
        previous: null,
    });

    const isInitialSearchMount = useRef(true);

    // Keep state in sync if browser navigation (back/forward) occurs
    useEffect(() => {
        const p = parseInt(searchParams.get('emp_page') || '1', 10);
        const ps = parseInt(searchParams.get('emp_page_size') || '20', 10);
        const s = searchParams.get('emp_search') || '';
        const st = searchParams.get('emp_status') || '';

        setEmpPage(isNaN(p) || p < 1 ? 1 : p);
        setEmpPageSize(isNaN(ps) || ps < 1 ? 20 : ps);
        setEmpSearch(s);
        setDebouncedEmpSearch(s);
        setEmpStatus(st);
    }, [searchParams]);

    // Debounce search input and sync to URL (skip on initial load to preserve emp_page)
    useEffect(() => {
        if (isInitialSearchMount.current) {
            isInitialSearchMount.current = false;
            return;
        }

        const handler = setTimeout(() => {
            setDebouncedEmpSearch(empSearch);
            const updates = {
                emp_search: empSearch.trim() || null,
            };
            if (empSearch.trim() !== urlSearch.trim()) {
                updates.emp_page = null;
            }
            patchUrl(updates);
        }, 350);
        return () => clearTimeout(handler);
    }, [empSearch, patchUrl, urlSearch]);

    // Fetch assigned employees using dedicated endpoint:
    // GET /api/service_payroll/salary-structures/{pk}/employees/
    const fetchAssignedEmployees = useCallback(async () => {
        if (!recordId) return;
        setEmployeesLoading(true);
        try {
            const params = {
                page: empPage,
                page_size: empPageSize,
            };
            if (debouncedEmpSearch && debouncedEmpSearch.trim()) {
                params.search = debouncedEmpSearch.trim();
            }
            if (empStatus !== '') {
                params.is_active = empStatus;
            }
            const res = await salaryStructureApi.getEmployees(recordId, params);
            const list = res?.results || res?.data?.results || (Array.isArray(res) ? res : []);
            setAssignedEmployees(Array.isArray(list) ? list : []);
            setEmpPagination({
                count: res?.count ?? (Array.isArray(list) ? list.length : 0),
                total_pages: res?.total_pages ?? 1,
                current_page: res?.current_page ?? empPage,
                page_size: res?.page_size ?? empPageSize,
                next: res?.next ?? null,
                previous: res?.previous ?? null,
            });
        } catch (e) {
            console.warn('Could not fetch assigned employees list:', e);
            setAssignedEmployees([]);
        } finally {
            setEmployeesLoading(false);
        }
    }, [recordId, empPage, empPageSize, debouncedEmpSearch, empStatus]);

    useEffect(() => {
        fetchAssignedEmployees();
    }, [fetchAssignedEmployees]);

    const effectiveEmployeesList = assignedEmployees;

    const handleSearchChange = (val) => {
        setEmpSearch(val);
        setEmpPage(1);
    };

    const handleStatusChange = (val) => {
        setEmpStatus(val);
        setEmpPage(1);
        patchUrl({
            emp_status: val || null,
            emp_page: null,
        });
    };

    const handlePageChange = (newPage) => {
        setEmpPage(newPage);
        patchUrl({
            emp_page: newPage === 1 ? null : newPage,
        });
    };

    const handlePageSizeChange = (newSize) => {
        setEmpPageSize(newSize);
        setEmpPage(1);
        patchUrl({
            emp_page_size: newSize === 20 ? null : newSize,
            emp_page: null,
        });
    };

    const handleOpenRemoveModal = (empList = null) => {
        if (empList && empList.length > 0) {
            setEmployeesToRemove(empList);
        } else if (selectedRowIds.length > 0) {
            const selected = effectiveEmployeesList.filter((e) =>
                selectedRowIds.includes(e.employee_code || e.employee || e.employee_id || e.id)
            );
            setEmployeesToRemove(selected);
        } else {
            setEmployeesToRemove(effectiveEmployeesList);
        }
        removeModal.show();
    };

    const handleRemoveSelected = () => {
        const selected = effectiveEmployeesList.filter((e) =>
            selectedRowIds.includes(e.employee_code || e.employee || e.employee_id || e.id)
        );
        handleOpenRemoveModal(selected);
    };

    const handleToggleSelectRow = (empCode) => {
        setSelectedRowIds((prev) =>
            prev.includes(empCode) ? prev.filter((id) => id !== empCode) : [...prev, empCode]
        );
    };

    const handleToggleSelectAll = () => {
        if (selectedRowIds.length === effectiveEmployeesList.length && effectiveEmployeesList.length > 0) {
            setSelectedRowIds([]);
        } else {
            setSelectedRowIds(
                effectiveEmployeesList
                    .map((e) => e.employee_code || e.employee || e.employee_id || e.id)
                    .filter(Boolean)
            );
        }
    };

    const handleRemoveSuccess = () => {
        loadDetails();
        fetchAssignedEmployees();
        setEmployeesToRemove([]);
        setSelectedRowIds([]);
    };

    const isHourly = details?.salary_type === 'HOURLY';

    // Assigned Employees Table Config Hook
    const { columns: employeeTableColumns } = useAssignedEmployeesTableConfig({
        selectedRowIds,
        onToggleSelectRow: handleToggleSelectRow,
        onToggleSelectAll: handleToggleSelectAll,
        allSelected:
            effectiveEmployeesList.length > 0 &&
            selectedRowIds.length === effectiveEmployeesList.length,
        isHourly,
        details,
        onRemoveEmployee: (emp) => handleOpenRemoveModal([emp]),
    });

    // 3. Load Details
    const loadDetails = useCallback(async (options = {}) => {
        const { silent = false } = options;
        if (!recordId) return;
        if (!silent) {
            setPageLoading(true);
        }
        try {
            const data = await salaryStructureApi.getById(recordId);
            setDetails(data);

            // If company is available, fetch lookup names for allowances & deductions
            const companyId = data?.company_details?.id || data?.company;
            if (companyId) {
                try {
                    const [allowRes, deductRes, peerRes] = await Promise.all([
                        salaryStructureApi.getUtils({ company_id: companyId, allowance_type: 'true' }),
                        salaryStructureApi.getUtils({ company_id: companyId, deduction_type: 'true' }),
                        salaryStructureApi.get({ company_id: companyId, page_size: 50 }).catch(() => null),
                    ]);

                    const allowances =
                        allowRes?.allowance_type?.results ||
                        allowRes?.allowance_types?.results ||
                        [];
                    const deductions =
                        deductRes?.deduction_type?.results ||
                        deductRes?.deduction_types?.results ||
                        deductRes?.allowance_type?.results ||
                        [];

                    setComponentLookup({ allowances, deductions });

                    const peers = peerRes?.results || peerRes?.data?.results || [];
                    setPeerStructures(peers);
                } catch (e) {
                    console.warn('Failed to load lookup components:', e);
                }
            }
        } catch (err) {
            showToast(err.message || 'Failed to load salary structure details.', 'danger');
        } finally {
            if (!silent) {
                setPageLoading(false);
            }
        }
    }, [recordId]);

    useEffect(() => {
        loadDetails();
    }, [loadDetails]);

    // 4. Update Handler
    const handleUpdate = async (payload) => {
        if (!recordId) return;
        setSubmitting(true);
        try {
            await salaryStructureApi.update(recordId, payload);
            showToast('Salary structure updated successfully.', 'success');
            editModal.hide();
            await loadDetails({ silent: true });
        } catch (err) {
            showToast(err.message || 'Failed to update salary structure.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // Prompt removal confirmation modal for allowance or deduction
    const promptRemoveAllowance = (item) => {
        setComponentToRemove({ type: 'allowance', item });
        confirmRemoveModal.show();
    };

    const promptRemoveDeduction = (item) => {
        setComponentToRemove({ type: 'deduction', item });
        confirmRemoveModal.show();
    };

    // Confirmed removal of component
    const handleConfirmRemoveComponent = async () => {
        if (!componentToRemove || !details || !recordId) return;
        const { type, item } = componentToRemove;
        const itemId = item.id;
        const isAllowance = type === 'allowance';

        setRemovingComponentId(`${type}-${itemId}`);
        try {
            let updatedAllowances = (details.allowances || []).map((a) =>
                typeof a === 'object' ? Number(a.id) : Number(a)
            );
            let updatedDeductions = (details.deductions || []).map((d) =>
                typeof d === 'object' ? Number(d.id) : Number(d)
            );

            if (isAllowance) {
                updatedAllowances = updatedAllowances.filter((id) => id !== Number(itemId));
            } else {
                updatedDeductions = updatedDeductions.filter((id) => id !== Number(itemId));
            }

            const payload = {
                structure_name: details.structure_name || '',
                salary_grade: details.salary_grade_details?.id || details.salary_grade,
                base_salary: details.base_salary ? String(details.base_salary) : null,
                hourly_rate: details.hourly_rate ? String(details.hourly_rate) : null,
                allowances: updatedAllowances,
                deductions: updatedDeductions,
                is_active: details.is_active !== undefined ? Boolean(details.is_active) : true,
                description: details.description || '',
            };

            await salaryStructureApi.update(recordId, payload);
            showToast(
                `${isAllowance ? 'Allowance' : 'Deduction'} removed from structure.`,
                'success'
            );
            confirmRemoveModal.hide();
            setComponentToRemove(null);
            await loadDetails({ silent: true });
        } catch (err) {
            showToast(
                err.message || `Failed to remove ${isAllowance ? 'allowance' : 'deduction'}.`,
                'danger'
            );
        } finally {
            setRemovingComponentId(null);
        }
    };

    // 5. Clone Handler
    const handleConfirmClone = async (struct, clonePayload) => {
        setSubmitting(true);
        try {
            const res = await salaryStructureApi.clone(struct.id, clonePayload);
            showToast(`Salary structure cloned successfully.`, 'success');
            cloneModal.hide();
            const newId = res?.id || res?.data?.id || res?.pk;
            if (newId) {
                router.push(`/salary/salary-structures/${newId}`);
            } else {
                router.push('/salary/salary-structures');
            }
        } catch (err) {
            showToast(err.message || 'Failed to clone salary structure.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    if (permissionsLoading || pageLoading || !details) {
        return (
            <LoadingComponent
                subName="Salary"
                title="Salary Structure Details"
                message="Loading salary structure details..."
            />
        );
    }

    const rateOrSalary = isHourly ? details?.hourly_rate : details?.base_salary;
    const numAmount = Number(rateOrSalary);
    const formattedAmount =
        rateOrSalary !== null && rateOrSalary !== undefined && !isNaN(numAmount)
            ? `${formatCurrency(numAmount)}${isHourly ? ' / hr' : ' / month'}`
            : rateOrSalary || '—';

    // Resolve resolved allowances list for display
    const resolvedAllowances = Array.isArray(details?.allowances)
        ? details.allowances.map((item) => {
            if (typeof item === 'object' && item !== null) return item;
            const found = componentLookup.allowances.find((a) => String(a.id) === String(item));
            return found || { id: item, allowance_name: `Allowance #${item}` };
        })
        : [];

    // Resolve resolved deductions list for display
    const resolvedDeductions = Array.isArray(details?.deductions)
        ? details.deductions.map((item) => {
            if (typeof item === 'object' && item !== null) return item;
            const found = componentLookup.deductions.find((d) => String(d.id) === String(item));
            return found || { id: item, allowance_name: `Deduction #${item}`, deduction_name: `Deduction #${item}` };
        })
        : [];

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <PageTitle title="Salary Structure Details" />

            {/* Standard Details Page Header with History-aware back, Actions dropdown (Edit, Delete, Clone, Audit History) */}
            <DetailsPageHeader
                record={{
                    ...details,
                    name: details?.structure_name,
                }}
                title={details?.structure_name || 'Salary Structure'}
                subTitle={`Grade: ${details?.salary_grade_details?.grade_name || '—'
                    } • Company: ${details?.company_details?.name || '—'}`}
                can={can}
                canUpdate={can.update}
                canDelete={can.delete}
                api={salaryStructureApi}
                modelName="Salary Structure"
                setIsEditing={editModal.show}
                fallbackUrl="/salary/salary-structures"
                onDeleteSuccess={() => {
                    router.push('/salary/salary-structures');
                }}
                historyFetchData={() => salaryStructureApi.getHistory(recordId)}
                extraActions={[
                    {
                        key: 'validate',
                        label: 'Validate Structure',
                        icon: 'solar:shield-check-broken',
                        variant: 'outline-info',
                        iconColor: 'text-info',
                        onClick: () => validateModal.show(),
                    },
                    {
                        key: 'compare',
                        label: 'Compare Structure',
                        icon: 'solar:scale-broken',
                        variant: 'outline-primary',
                        iconColor: 'text-primary',
                        onClick: () => compareModal.show(),
                    },
                    {
                        key: 'breakdown',
                        label: 'Salary Breakdown',
                        icon: 'solar:calculator-minimalistic-broken',
                        variant: 'outline-success',
                        iconColor: 'text-success',
                        onClick: () => breakdownModal.show(),
                    },
                    {
                        key: 'clone',
                        label: 'Clone Structure',
                        icon: 'solar:copy-broken',
                        variant: 'outline-warning',
                        iconColor: 'text-warning',
                        onClick: () => cloneModal.show(),
                    },
                ]}
            />

            <Row className="g-3">
                {/* 1. Specifications Card */}
                <Col xl={12}>
                    <DetailsCard
                        title="Structure Specifications"
                        titleIcon="solar:bill-list-broken"
                    >
                        <DetailsField
                            label="Structure Name"
                            value={details?.structure_name}
                        />

                        <DetailsField label="Company">
                            {details?.company_details ? (
                                <span>
                                    {details.company_details.name}{' '}
                                    {details.company_details.short_name && (
                                        <span className="badge bg-light text-dark border ms-1 font-monospace">
                                            {details.company_details.short_name}
                                        </span>
                                    )}
                                </span>
                            ) : (
                                '—'
                            )}
                        </DetailsField>

                        <DetailsField label="Salary Grade">
                            {details?.salary_grade_details ? (
                                <div className="d-flex align-items-center gap-2 flex-wrap">
                                    <span className="fw-semibold text-dark">
                                        {details.salary_grade_details.grade_name}
                                    </span>
                                    {details.salary_grade_details.grade_code && (
                                        <span className="badge bg-light text-dark border font-monospace fs-11 px-2 py-1">
                                            {details.salary_grade_details.grade_code}
                                        </span>
                                    )}
                                    {(details.salary_grade_details.min_salary !== undefined ||
                                        details.salary_grade_details.max_salary !== undefined) && (
                                            <span className="text-muted fs-12">
                                                (Range: {formatCurrency(details.salary_grade_details.min_salary)} –{' '}
                                                {formatCurrency(details.salary_grade_details.max_salary)})
                                            </span>
                                        )}
                                </div>
                            ) : (
                                '—'
                            )}
                        </DetailsField>

                        <DetailsField label="Salary Type">
                            <span
                                className={`badge ${isHourly
                                        ? 'bg-warning-subtle text-warning border border-warning-subtle'
                                        : 'bg-primary-subtle text-primary border border-primary-subtle'
                                    } px-2 py-1 fs-12`}
                            >
                                {isHourly ? 'Hourly Rate' : 'Base Salary (Monthly)'}
                            </span>
                        </DetailsField>

                        <DetailsField label="Compensation Amount">
                            <span className="fs-15 fw-bold text-dark font-monospace">
                                {formattedAmount}
                            </span>
                        </DetailsField>

                        <DetailsField label="Assigned Employees">
                            <span className="badge bg-secondary-subtle text-secondary border border-secondary-subtle px-2 py-1 fs-12">
                                <IconifyIcon
                                    icon="solar:users-group-two-rounded-broken"
                                    className="me-1 fs-14"
                                />
                                {details?.employees_count ?? 0} Employee
                                {details?.employees_count !== 1 ? 's' : ''}
                            </span>
                        </DetailsField>

                        <DetailsField label="Record Status">
                            <StatusBadge status={details?.is_active ? 'ACTIVE' : 'INACTIVE'} />
                        </DetailsField>

                        <DetailsField
                            label="Description"
                            value={details?.description || '—'}
                        />
                    </DetailsCard>
                </Col>

                {/* 2. Components Card: Allowances and Deductions Breakdown */}
                <Col xl={12}>
                    <Card className="border shadow-none mb-3">
                        <div
                            className={`card-header bg-transparent py-2 d-flex align-items-center justify-content-between flex-wrap gap-2 ${
                                isComponentsOpen ? 'border-bottom' : ''
                            }`}
                            style={{ cursor: 'pointer', userSelect: 'none' }}
                            onClick={() => setIsComponentsOpen((prev) => !prev)}
                        >
                            <div className="d-flex align-items-center gap-2">
                                <IconifyIcon icon="solar:wallet-money-broken" className="fs-18 text-primary" />
                                <h5 className="fs-14 fw-semibold mb-0 text-dark">
                                    Components & Structure Adjustments
                                </h5>
                                <div className="d-flex align-items-center gap-1 ms-1">
                                    <Badge bg="success" className="bg-opacity-10 text-success border border-success border-opacity-25 fs-11 fw-normal">
                                        {resolvedAllowances.length} Allowance{resolvedAllowances.length !== 1 ? 's' : ''}
                                    </Badge>
                                    <Badge bg="warning" className="bg-opacity-10 text-warning border border-warning border-opacity-25 fs-11 fw-normal">
                                        {resolvedDeductions.length} Deduction{resolvedDeductions.length !== 1 ? 's' : ''}
                                    </Badge>
                                </div>
                            </div>
                            <div className="d-flex align-items-center gap-2">
                                <span className="text-muted fs-12 d-none d-sm-inline">
                                    {isComponentsOpen ? 'Click to collapse' : 'Click to expand'}
                                </span>
                                <span
                                    className="btn btn-sm btn-ghost-secondary p-0 d-flex align-items-center justify-content-center text-muted"
                                    style={{ width: '26px', height: '26px' }}
                                >
                                    <IconifyIcon
                                        icon={isComponentsOpen ? 'solar:alt-arrow-up-broken' : 'solar:alt-arrow-down-broken'}
                                        className="fs-16"
                                    />
                                </span>
                            </div>
                        </div>
                        <Collapse in={isComponentsOpen}>
                            <div>
                                <CardBody className="p-3">
                                    <Row className="g-3">
                                        {/* Allowances Column */}
                                        <Col md={6}>
                                            <div className="p-3 border rounded bg-light-subtle h-100 d-flex flex-column">
                                                <div className="d-flex align-items-center justify-content-between mb-3 border-bottom pb-2 flex-wrap gap-2">
                                                    <div className="d-flex align-items-center gap-2">
                                                        <IconifyIcon
                                                            icon="solar:add-circle-broken"
                                                            className="text-success fs-16"
                                                        />
                                                        <span className="fw-semibold text-dark fs-13">
                                                            Configured Allowances
                                                        </span>
                                                        <Badge bg="success" className="bg-opacity-10 text-success border border-success border-opacity-25 fs-11">
                                                            {resolvedAllowances.length}
                                                        </Badge>
                                                    </div>
                                                    {can.update && (
                                                        <AppButton
                                                            size="sm"
                                                            variant="outline-success"
                                                            pill
                                                            icon="solar:add-circle-broken"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                manageAllowancesModal.show();
                                                            }}
                                                            style={{ height: '28px', fontSize: '11.5px', padding: '0 10px' }}
                                                        >
                                                            Add Allowances
                                                        </AppButton>
                                                    )}
                                                </div>

                                                {resolvedAllowances.length > 0 ? (
                                                    <div className="d-flex flex-column gap-2 flex-grow-1">
                                                        {resolvedAllowances.map((item, idx) => {
                                                            const allowanceId = item.id || idx;
                                                            const isRemoving = removingComponentId === `allowance-${item.id}`;
                                                            return (
                                                                <div
                                                                    key={allowanceId}
                                                                    className="d-flex align-items-center justify-content-between p-2 bg-white rounded border"
                                                                >
                                                                    <div className="d-flex align-items-center gap-2">
                                                                        <span className="fw-medium text-dark fs-13">
                                                                            {item.allowance_name || item.name || `Allowance #${item.id}`}
                                                                        </span>
                                                                        {item.allowance_code && (
                                                                            <span className="badge bg-light text-dark border font-monospace fs-11 px-2 py-1">
                                                                                {item.allowance_code}
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                    {can.update && (
                                                                        <AppButton
                                                                            size="sm"
                                                                            variant="ghost-danger"
                                                                            className="btn-icon p-1 text-danger border-0"
                                                                            icon="solar:trash-bin-minimalistic-broken"
                                                                            title="Remove this allowance"
                                                                            loading={isRemoving}
                                                                            disabled={isRemoving}
                                                                            onClick={(e) => {
                                                                                e.stopPropagation();
                                                                                promptRemoveAllowance(item);
                                                                            }}
                                                                        />
                                                                    )}
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                ) : (
                                                    <div className="text-center py-4 text-muted fs-12 flex-grow-1 d-flex flex-column justify-content-center">
                                                        <IconifyIcon
                                                            icon="solar:wallet-broken"
                                                            className="fs-28 mb-1 opacity-50 d-block mx-auto"
                                                        />
                                                        <p className="mb-2">No allowances assigned to this structure.</p>
                                                        {can.update && (
                                                            <div>
                                                                <AppButton
                                                                    size="sm"
                                                                    variant="outline-success"
                                                                    pill
                                                                    icon="solar:add-circle-broken"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        manageAllowancesModal.show();
                                                                    }}
                                                                >
                                                                    Add Allowances
                                                                </AppButton>
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </Col>

                                        {/* Deductions Column */}
                                        <Col md={6}>
                                            <div className="p-3 border rounded bg-light-subtle h-100 d-flex flex-column">
                                                <div className="d-flex align-items-center justify-content-between mb-3 border-bottom pb-2 flex-wrap gap-2">
                                                    <div className="d-flex align-items-center gap-2">
                                                        <IconifyIcon
                                                            icon="solar:minus-circle-broken"
                                                            className="text-warning fs-16"
                                                        />
                                                        <span className="fw-semibold text-dark fs-13">
                                                            Configured Deductions
                                                        </span>
                                                        <Badge bg="warning" className="bg-opacity-10 text-warning border border-warning border-opacity-25 fs-11">
                                                            {resolvedDeductions.length}
                                                        </Badge>
                                                    </div>
                                                    {can.update && (
                                                        <AppButton
                                                            size="sm"
                                                            variant="outline-warning"
                                                            pill
                                                            icon="solar:add-circle-broken"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                manageDeductionsModal.show();
                                                            }}
                                                            style={{ height: '28px', fontSize: '11.5px', padding: '0 10px' }}
                                                        >
                                                            Add Deductions
                                                        </AppButton>
                                                    )}
                                                </div>

                                                {resolvedDeductions.length > 0 ? (
                                                    <div className="d-flex flex-column gap-2 flex-grow-1">
                                                        {resolvedDeductions.map((item, idx) => {
                                                            const deductionId = item.id || idx;
                                                            const isRemoving = removingComponentId === `deduction-${item.id}`;
                                                            return (
                                                                <div
                                                                    key={deductionId}
                                                                    className="d-flex align-items-center justify-content-between p-2 bg-white rounded border"
                                                                >
                                                                    <div className="d-flex align-items-center gap-2">
                                                                        <span className="fw-medium text-dark fs-13">
                                                                            {item.deduction_name || item.allowance_name || item.name || `Deduction #${item.id}`}
                                                                        </span>
                                                                        {(item.deduction_code || item.allowance_code) && (
                                                                            <span className="badge bg-light text-dark border font-monospace fs-11 px-2 py-1">
                                                                                {item.deduction_code || item.allowance_code}
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                    {can.update && (
                                                                        <AppButton
                                                                            size="sm"
                                                                            variant="ghost-danger"
                                                                            className="btn-icon p-1 text-danger border-0"
                                                                            icon="solar:trash-bin-minimalistic-broken"
                                                                            title="Remove this deduction"
                                                                            loading={isRemoving}
                                                                            disabled={isRemoving}
                                                                            onClick={(e) => {
                                                                                e.stopPropagation();
                                                                                promptRemoveDeduction(item);
                                                                            }}
                                                                        />
                                                                    )}
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                ) : (
                                                    <div className="text-center py-4 text-muted fs-12 flex-grow-1 d-flex flex-column justify-content-center">
                                                        <IconifyIcon
                                                            icon="solar:hand-money-broken"
                                                            className="fs-28 mb-1 opacity-50 d-block mx-auto"
                                                        />
                                                        <p className="mb-2">No deductions assigned to this structure.</p>
                                                        {can.update && (
                                                            <div>
                                                                <AppButton
                                                                    size="sm"
                                                                    variant="outline-warning"
                                                                    pill
                                                                    icon="solar:add-circle-broken"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        manageDeductionsModal.show();
                                                                    }}
                                                                >
                                                                    Add Deductions
                                                                </AppButton>
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </Col>
                                    </Row>
                                </CardBody>
                            </div>
                        </Collapse>
                    </Card>
                </Col>

                {/* 3. Assigned Employees Card & Table */}
                <Col xl={12}>
                    <Card className="border shadow-none mb-3">
                        <div className="card-header bg-transparent py-2 border-bottom d-flex align-items-center justify-content-between flex-wrap gap-2">
                            <div className="d-flex align-items-center gap-2">
                                <IconifyIcon icon="solar:users-group-two-rounded-broken" className="fs-18 text-primary" />
                                <h5 className="fs-14 fw-semibold mb-0 text-dark">
                                    Assigned Employees
                                </h5>
                                <Badge bg="primary" className="bg-opacity-10 text-primary border border-primary border-opacity-25 fs-11">
                                    {empPagination.count ?? effectiveEmployeesList.length}
                                </Badge>
                            </div>
                            <div className="d-flex align-items-center gap-2 flex-wrap">
                                <TableSearch
                                    value={empSearch}
                                    onChange={handleSearchChange}
                                    placeholder="Search name or ID..."
                                    width={210}
                                />
                                <div style={{ width: '130px' }}>
                                    <UniversalSearchableDropdown
                                        size="sm"
                                        compact={true}
                                        style={{ height: '34px', minHeight: '34px' }}
                                        options={[
                                            { value: '', label: 'All Status' },
                                            { value: 'true', label: 'Active' },
                                            { value: 'false', label: 'Inactive' },
                                        ]}
                                        value={empStatus}
                                        onChange={(e) => handleStatusChange(e.target.value)}
                                        placeholder="All Status"
                                        showIcon={false}
                                        searchable={false}
                                        isClearable={false}
                                    />
                                </div>
                                <AppButton
                                    size="sm"
                                    variant="primary"
                                    pill
                                    icon="solar:user-plus-broken"
                                    onClick={assignModal.show}
                                >
                                    Assign Employees
                                </AppButton>
                                {selectedRowIds.length > 0 && (
                                    <AppButton
                                        size="sm"
                                        variant="danger"
                                        pill
                                        icon="solar:user-minus-broken"
                                        onClick={handleRemoveSelected}
                                    >
                                        Remove Selected ({selectedRowIds.length})
                                    </AppButton>
                                )}
                                {effectiveEmployeesList.length > 0 && (
                                    <AppButton
                                        size="sm"
                                        variant="outline-danger"
                                        pill
                                        icon="solar:user-minus-broken"
                                        onClick={() => handleOpenRemoveModal(effectiveEmployeesList)}
                                    >
                                        Remove All
                                    </AppButton>
                                )}
                            </div>
                        </div>
                        <CardBody className="p-0">
                            {employeesLoading ? (
                                <div className="text-center py-4 text-muted fs-12">
                                    <Spinner size="sm" animation="border" className="me-2 text-primary" />
                                    Loading assigned employees...
                                </div>
                            ) : effectiveEmployeesList.length > 0 ? (
                                <div className="table-responsive">
                                    <Table hover className="align-middle mb-0 fs-13">
                                        <thead className="table-light text-uppercase fs-11 text-muted">
                                            <tr>
                                                {employeeTableColumns.map((col) => (
                                                    <th
                                                        key={col.key}
                                                        scope="col"
                                                        style={col.width ? { width: col.width } : undefined}
                                                        className={col.align === 'end' ? 'text-end' : undefined}
                                                    >
                                                        {col.headerRender ? col.headerRender() : col.label}
                                                    </th>
                                                ))}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {effectiveEmployeesList.map((emp, index) => {
                                                const empCode = emp.employee_code || emp.employee || emp.employee_id || emp.id;
                                                return (
                                                    <tr key={emp.id || empCode || index}>
                                                        {employeeTableColumns.map((col) => (
                                                            <td
                                                                key={col.key}
                                                                className={col.align === 'end' ? 'text-end' : undefined}
                                                            >
                                                                {col.render ? col.render(emp[col.key], emp) : (emp[col.key] ?? '—')}
                                                            </td>
                                                        ))}
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </Table>
                                </div>
                            ) : (
                                <div className="text-center py-5 px-3">
                                    <IconifyIcon
                                        icon="solar:users-group-two-rounded-broken"
                                        className="fs-48 text-muted opacity-50 mb-2 d-block mx-auto"
                                    />
                                    {empSearch || empStatus !== '' ? (
                                        <>
                                            <h6 className="text-dark fw-semibold mb-1">
                                                No matching employees found
                                            </h6>
                                            <p className="text-muted fs-12 mb-3">
                                                Try adjusting your search query or status filter.
                                            </p>
                                            <AppButton
                                                size="sm"
                                                variant="outline-secondary"
                                                pill
                                                icon="solar:restart-broken"
                                                onClick={() => {
                                                    setEmpSearch('');
                                                    setEmpStatus('');
                                                    setEmpPage(1);
                                                }}
                                            >
                                                Clear Filters
                                            </AppButton>
                                        </>
                                    ) : (
                                        <>
                                            <h6 className="text-dark fw-semibold mb-1">
                                                No employees assigned to this structure
                                            </h6>
                                            <p className="text-muted fs-12 mb-3">
                                                Assign employees to this salary structure to configure their compensation.
                                            </p>
                                            <AppButton
                                                size="sm"
                                                variant="primary"
                                                pill
                                                icon="solar:user-plus-broken"
                                                onClick={assignModal.show}
                                            >
                                                Assign Employees
                                            </AppButton>
                                        </>
                                    )}
                                </div>
                            )}
                        </CardBody>
                        {empPagination.count > 0 && (
                            <div className="card-footer py-2 bg-transparent border-top d-flex align-items-center justify-content-between flex-wrap gap-2">
                                <span className="text-muted fs-12">
                                    Showing {assignedEmployees.length > 0 ? ((empPagination.current_page - 1) * empPageSize) + 1 : 0} to{' '}
                                    {Math.min(empPagination.current_page * empPageSize, empPagination.count)} of{' '}
                                    {empPagination.count} employee{empPagination.count !== 1 ? 's' : ''}
                                </span>
                                <PaginationBar
                                    info={{
                                        currentPage: empPagination.current_page || empPage,
                                        totalPage: empPagination.total_pages || 1,
                                        previousPage: empPagination.previous,
                                        nextPage: empPagination.next,
                                    }}
                                    pageSize={empPageSize}
                                    onPage={handlePageChange}
                                    onPageSizeChange={handlePageSizeChange}
                                />
                            </div>
                        )}
                    </Card>
                </Col>
            </Row>

            {/* Edit Salary Structure Modal Dialog */}
            <EditSalaryStructureModal
                show={editModal.open}
                onHide={editModal.hide}
                onSubmit={handleUpdate}
                record={details}
                submitting={submitting}
            />

            {/* Clone Salary Structure Modal Dialog */}
            <CloneSalaryStructureModal
                show={cloneModal.open}
                onHide={cloneModal.hide}
                onConfirm={handleConfirmClone}
                record={details}
                submitting={submitting}
            />

            {/* Salary Breakdown & Simulation Modal Dialog */}
            <SalaryBreakdownModal
                show={breakdownModal.open}
                onHide={breakdownModal.hide}
                structureId={recordId}
                initialStructure={details}
            />

            {/* Salary Structure Validation Modal Dialog */}
            <ValidateSalaryStructureModal
                show={validateModal.open}
                onHide={validateModal.hide}
                structureId={recordId}
                structureName={details?.structure_name}
            />

            {/* Salary Structures Comparison Modal Dialog */}
            <CompareSalaryStructuresModal
                show={compareModal.open}
                onHide={compareModal.hide}
                availableStructures={
                    peerStructures.length > 0
                        ? peerStructures
                        : details
                            ? [details]
                            : []
                }
                initialSelectedIds={
                    peerStructures.length > 1
                        ? [
                            Number(recordId),
                            peerStructures.find((s) => String(s.id) !== String(recordId))?.id,
                        ].filter(Boolean)
                        : [Number(recordId)]
                }
                prefillBaseSalary={details?.base_salary}
            />

            {/* Assign Employees Modal Dialog */}
            <AssignEmployeesModal
                show={assignModal.open}
                onHide={assignModal.hide}
                structureId={recordId}
                structureName={details?.structure_name}
                companyId={details?.company_details?.id || details?.company}
                salaryType={details?.salary_type}
                defaultRate={isHourly ? details?.hourly_rate : details?.base_salary}
                alreadyAssignedEmployeeIds={effectiveEmployeesList.map(
                    (e) => String(e.employee_code || e.employee || e.employee_id || e.id)
                )}
                onSuccess={() => {
                    loadDetails({ silent: true });
                    fetchAssignedEmployees();
                }}
            />

            {/* Remove Employees Modal Dialog */}
            <RemoveEmployeesModal
                show={removeModal.open}
                onHide={() => {
                    removeModal.hide();
                    setEmployeesToRemove([]);
                }}
                structureId={recordId}
                structureName={details?.structure_name}
                employees={employeesToRemove}
                onSuccess={handleRemoveSuccess}
            />

            {/* Manage Allowances Modal */}
            <ManageStructureComponentsModal
                show={manageAllowancesModal.open}
                onHide={manageAllowancesModal.hide}
                type="allowances"
                structure={details}
                availableOptions={componentLookup.allowances}
                optionsLoading={pageLoading}
                onSuccess={() => loadDetails({ silent: true })}
            />

            {/* Manage Deductions Modal */}
            <ManageStructureComponentsModal
                show={manageDeductionsModal.open}
                onHide={manageDeductionsModal.hide}
                type="deductions"
                structure={details}
                availableOptions={componentLookup.deductions}
                optionsLoading={pageLoading}
                onSuccess={() => loadDetails({ silent: true })}
            />

            {/* Confirm Component Removal Modal */}
            <ActionConfirmModal
                show={confirmRemoveModal.open}
                onHide={() => {
                    confirmRemoveModal.hide();
                    setComponentToRemove(null);
                }}
                onConfirm={handleConfirmRemoveComponent}
                actionName="Remove"
                variant="danger"
                icon="solar:trash-bin-minimalistic-broken"
                message={`Are you sure you want to remove this ${
                    componentToRemove?.type === 'allowance' ? 'allowance' : 'deduction'
                } from "${details?.structure_name || 'this structure'}"?`}
                itemName={
                    componentToRemove
                        ? componentToRemove.type === 'allowance'
                            ? componentToRemove.item?.allowance_name ||
                              componentToRemove.item?.name ||
                              `Allowance #${componentToRemove.item?.id}`
                            : componentToRemove.item?.deduction_name ||
                              componentToRemove.item?.allowance_name ||
                              componentToRemove.item?.name ||
                              `Deduction #${componentToRemove.item?.id}`
                        : ''
                }
                submitting={Boolean(removingComponentId)}
                irreversible={false}
            />
        </PageAccessGuard>
    );
}
