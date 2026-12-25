'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Form, Spinner, Alert, Nav } from 'react-bootstrap';
import {
    AppButton,
    AppModal,
    IconifyIcon,
    UniversalSearchableDropdown,
    showToast,
} from '@/core';
import { payrollCostCenterApi, ASSIGNMENT_REASON_LABELS } from '../utils/payrollCostCenterApi';

const TAB_UNASSIGNED = 'unassigned';
const TAB_ASSIGNED = 'assigned';
// Stable default: a fresh [] per render would re-run the loading effect on every render.
const NO_EXTRA_EMPLOYEES = [];

/**
 * Decide which cost centre each employee's payroll is charged to.
 *
 * Two tabs, because there are two jobs:
 *   - "Needs assignment" is the blocking one. Every payroll journal line carries a cost
 *     centre, so an employee without one stops the run reaching the ledger. ERP derives a
 *     centre from the payroll location (salary location, else working location) where it
 *     can, and flags the rest rather than sweeping them into a company-wide default that
 *     nobody would notice.
 *   - "Assigned" is for afterwards. An assignment is a fallback: it applies only while the
 *     employee's payroll location has no active cost centre, so a stale one can never
 *     charge a transferred employee to their old site.
 */
const AssignCostCentersModal = ({
    show,
    onHide,
    companyReferenceId,
    onAssigned,
    // Employees of one payroll run that ERP cannot charge, from the run's own coverage
    // check. The company list above only holds *active* employees at their current
    // location, so a leaver still on the run would otherwise never appear here.
    extraEmployees = NO_EXTRA_EMPLOYEES,
}) => {
    const [tab, setTab] = useState(TAB_UNASSIGNED);
    const [submitting, setSubmitting] = useState(false);

    const [selections, setSelections] = useState({});
    const [searchTerm, setSearchTerm] = useState('');
    const [bulkCostCenter, setBulkCostCenter] = useState('');

    const [savingId, setSavingId] = useState(null);

    const {
        data: unassignedData,
        isLoading: loading,
        error: unassignedQueryError,
        refetch: refetchUnassigned,
    } = useQuery({
        queryKey: ['payroll-cost-centers-unassigned', companyReferenceId],
        queryFn: () => payrollCostCenterApi.getUnassigned(companyReferenceId),
        enabled: Boolean(show && companyReferenceId),
    });

    const loadError = unassignedQueryError ? (unassignedQueryError.message || 'Failed to load employees.') : '';

    const employees = useMemo(() => {
        const listed = unassignedData?.employees || [];
        const known = new Set(listed.map((emp) => String(emp.employee_id)));
        const extra = (extraEmployees || []).filter(
            // ERP cannot hold an assignment for someone it has never received.
            (emp) => emp.reason !== 'EMPLOYEE_NOT_SYNCED' && !known.has(String(emp.employee_id))
        );
        return [...extra, ...listed];
    }, [unassignedData, extraEmployees]);

    const costCenters = useMemo(() => unassignedData?.cost_centers || [], [unassignedData]);
    // Reads accept the HRM company id; writes are keyed on the ERP uuid, which the
    // backend echoes back so this screen does not need a second lookup.
    const erpCompanyId = unassignedData?.company_id || '';

    const {
        data: assignments = [],
        isLoading: assignmentsLoading,
        error: assignmentsError,
        refetch: refetchAssignments,
    } = useQuery({
        queryKey: ['payroll-cost-centers-assigned', companyReferenceId],
        queryFn: async () => {
            const res = await payrollCostCenterApi.getAssignments(companyReferenceId);
            return Array.isArray(res) ? res : (res?.data || []);
        },
        enabled: Boolean(show && companyReferenceId && tab === TAB_ASSIGNED),
    });

    useEffect(() => {
        if (assignmentsError) {
            showToast(assignmentsError.message || 'Failed to load existing assignments.', 'danger');
        }
    }, [assignmentsError]);

    useEffect(() => {
        if (!show || !companyReferenceId) return;
        setTab(TAB_UNASSIGNED);
        setSearchTerm('');
        setSelections({});
        setBulkCostCenter('');
    }, [show, companyReferenceId]);

    const filtered = useMemo(() => {
        const term = searchTerm.trim().toLowerCase();
        const source = tab === TAB_UNASSIGNED ? employees : assignments;
        if (!term) return source;
        return source.filter((row) => {
            const id = String(row.employee_id ?? row.employee ?? '').toLowerCase();
            const name = String(row.employee_name || '').toLowerCase();
            const loc = String(row.working_location_name || '').toLowerCase();
            const cc = String(row.cost_center_name || '').toLowerCase();
            return id.includes(term) || name.includes(term) || loc.includes(term) || cc.includes(term);
        });
    }, [tab, employees, assignments, searchTerm]);

    const assignedCount = useMemo(
        () => employees.filter((emp) => selections[emp.employee_id]).length,
        [employees, selections],
    );

    const handleSelect = (employeeId, costCenterId) => {
        setSelections((prev) => ({ ...prev, [employeeId]: costCenterId }));
    };

    /** Apply one cost centre to every employee currently shown — the common case, where a
     *  whole location's worth of people belong to the same centre. */
    const handleApplyToAll = (costCenterId) => {
        setBulkCostCenter(costCenterId);
        if (!costCenterId) return;
        setSelections((prev) => {
            const next = { ...prev };
            filtered.forEach((emp) => { next[emp.employee_id] = costCenterId; });
            return next;
        });
    };

    const handleSubmit = async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        if (tab !== TAB_UNASSIGNED) { onHide(); return; }

        const payload = employees
            .filter((emp) => selections[emp.employee_id])
            .map((emp) => ({
                employee: emp.employee_id,
                cost_center: selections[emp.employee_id],
                assignment_reason: emp.reason || 'MANUAL_OVERRIDE',
            }));

        if (!payload.length) {
            showToast('Pick a cost centre for at least one employee.', 'warning');
            return;
        }

        setSubmitting(true);
        try {
            const res = await payrollCostCenterApi.bulkAssign(erpCompanyId, payload);
            const saved = (res.created || 0) + (res.updated || 0);
            setSelections({});
            setBulkCostCenter('');
            const unassignedRes = await refetchUnassigned();
            if (unassignedRes?.isError) {
                showToast(
                    `${saved} employee(s) assigned, but the remaining count could not be refreshed.`,
                    'warning',
                );
                if (onAssigned) onAssigned();
                return;
            }
            const remaining = unassignedRes?.data?.count || 0;
            showToast(
                remaining > 0
                    ? `${saved} employee(s) assigned. ${remaining} still need a cost centre.`
                    : `${saved} employee(s) assigned. Payroll can now be posted.`,
                remaining > 0 ? 'warning' : 'success',
            );
            if (onAssigned) onAssigned(remaining);
            if (remaining === 0) onHide();
        } catch (err) {
            // The backend saves all or nothing, so nothing was written when this fires.
            showToast(err.message || 'Failed to assign cost centres.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const handleChangeAssignment = async (row, costCenterId) => {
        if (!costCenterId || costCenterId === String(row.cost_center)) return;
        setSavingId(row.id);
        try {
            await payrollCostCenterApi.updateAssignment(row.id, { cost_center: costCenterId });
            showToast(`Updated ${row.employee_name || row.employee}.`, 'success');
            await refetchAssignments();
            if (onAssigned) onAssigned();
        } catch (err) {
            showToast(err.message || 'Failed to update the assignment.', 'danger');
        } finally {
            setSavingId(null);
        }
    };

    const handleRemoveAssignment = async (row) => {
        setSavingId(row.id);
        try {
            await payrollCostCenterApi.deactivateAssignment(row.id);
            showToast(
                `Removed. ${row.employee_name || row.employee} falls back to their location, `
                + 'and will be flagged again if it resolves to nothing.',
                'info',
            );
            await refetchAssignments();
            const unassignedRes = await refetchUnassigned();
            if (unassignedRes?.isError) {
                showToast(
                    'Assignment removed, but the remaining unassigned count could not be refreshed.',
                    'warning',
                );
                if (onAssigned) onAssigned();
                return;
            }
            const remaining = unassignedRes?.data?.count || 0;
            if (onAssigned) onAssigned(remaining);
        } catch (err) {
            showToast(err.message || 'Failed to remove the assignment.', 'danger');
        } finally {
            setSavingId(null);
        }
    };

    const costCentreOptions = useMemo(
        () =>
            costCenters.map((cc) => ({
                value: String(cc.id),
                label: `${cc.cost_center_name}${
                    cc.cost_center_location__location_name
                        ? ` — ${cc.cost_center_location__location_name}`
                        : ''
                }`,
            })),
        [costCenters]
    );

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Employee Cost Centres"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel={
                tab === TAB_ASSIGNED
                    ? 'Done'
                    : assignedCount ? `Assign ${assignedCount} Employee(s)` : 'Assign'
            }
            submitVariant="primary"
            submitting={submitting}
            submitDisabled={tab === TAB_UNASSIGNED && (loading || !assignedCount)}
        >
            <Nav variant="tabs" activeKey={tab} onSelect={(k) => setTab(k)} className="mb-3">
                <Nav.Item>
                    <Nav.Link eventKey={TAB_UNASSIGNED}>
                        Needs assignment
                        {employees.length > 0 && (
                            <span className="badge bg-warning text-dark ms-2">{employees.length}</span>
                        )}
                    </Nav.Link>
                </Nav.Item>
                <Nav.Item>
                    <Nav.Link eventKey={TAB_ASSIGNED}>Assigned</Nav.Link>
                </Nav.Item>
            </Nav>

            {tab === TAB_UNASSIGNED ? (
                loading ? (
                    <div className="text-center py-4">
                        <Spinner animation="border" size="sm" className="me-2" />
                        <span className="text-muted fs-13">Checking employees…</span>
                    </div>
                ) : loadError ? (
                    <Alert variant="danger" className="fs-13 mb-0">{loadError}</Alert>
                ) : employees.length === 0 ? (
                    <div className="text-center py-4">
                        <IconifyIcon icon="bx:check-circle" className="fs-1 text-success" />
                        <p className="text-muted fs-13 mt-2 mb-0">
                            Every employee has a cost centre. Nothing to assign.
                        </p>
                    </div>
                ) : (
                    <>
                        <p className="text-muted fs-13 mb-3">
                            Payroll is charged to the cost centre of each employee&apos;s payroll
                            location (salary location, else working location). These employees have
                            no cost centre there, so their payroll cannot be posted to the ledger.
                            Pick one for each — it is used only while that location has none, you
                            will not be asked about the same employee again, and you can change it
                            on the Assigned tab later.
                        </p>

                        <div className="d-flex gap-2 mb-3 flex-wrap">
                            <Form.Control
                                type="text"
                                placeholder="Search employee, id or location…"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                size="sm"
                                style={{ maxWidth: 260 }}
                            />
                            <div style={{ minWidth: 240, maxWidth: 300, flex: '1 1 240px' }}>
                                <UniversalSearchableDropdown
                                    size="sm"
                                    name="bulk_cost_center"
                                    options={costCentreOptions}
                                    value={bulkCostCenter}
                                    onValueChange={(val) => handleApplyToAll(val || '')}
                                    placeholder="Apply one cost centre to all shown…"
                                    disabled={costCenters.length === 0}
                                    showIcon={false}
                                    isClearable
                                />
                            </div>
                            <span className="ms-auto align-self-center text-muted fs-12">
                                {assignedCount} of {employees.length} chosen
                            </span>
                        </div>

                        <div className="border rounded overflow-auto bg-body" style={{ maxHeight: 340 }}>
                            <table className="table table-sm mb-0 fs-13">
                                <thead className="table-light sticky-top">
                                    <tr>
                                        <th style={{ minWidth: 200 }}>Employee</th>
                                        <th style={{ minWidth: 160 }}>Why</th>
                                        <th style={{ minWidth: 220 }}>Cost Centre</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filtered.length === 0 ? (
                                        <tr>
                                            <td colSpan={3} className="text-center text-muted py-3">
                                                No employees match that search.
                                            </td>
                                        </tr>
                                    ) : (
                                        filtered.map((emp) => (
                                            <tr key={emp.employee_id}>
                                                <td>
                                                    <strong className="font-monospace text-dark-emphasis">
                                                        {emp.employee_id}
                                                    </strong>
                                                    <div className="text-secondary">{emp.employee_name}</div>
                                                    {emp.department && (
                                                        <div className="text-muted fs-11">{emp.department}</div>
                                                    )}
                                                </td>
                                                <td>
                                                    <span
                                                        className="badge bg-warning-subtle text-warning px-2 py-1 fs-11"
                                                        title={emp.reason_display || undefined}
                                                    >
                                                        {emp.reason_label
                                                            || ASSIGNMENT_REASON_LABELS[emp.reason]
                                                            || emp.reason}
                                                    </span>
                                                    {emp.working_location_name && (
                                                        <div className="text-muted fs-11 mt-1">
                                                            {emp.working_location_name}
                                                        </div>
                                                    )}
                                                </td>
                                                <td>
                                                    <UniversalSearchableDropdown
                                                        size="sm"
                                                        name={`cost_center_${emp.employee_id}`}
                                                        options={costCentreOptions}
                                                        value={selections[emp.employee_id] || ''}
                                                        onValueChange={(val) =>
                                                            handleSelect(emp.employee_id, val || '')
                                                        }
                                                        placeholder="Select a cost centre…"
                                                        isInvalid={!selections[emp.employee_id]}
                                                        disabled={costCenters.length === 0}
                                                        showIcon={false}
                                                        isClearable
                                                    />
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {costCenters.length === 0 && (
                            <Alert variant="warning" className="fs-12 mt-3 mb-0">
                                This company has no active cost centres. Create one under
                                Accounting&nbsp;&gt;&nbsp;Cost Centers before assigning.
                            </Alert>
                        )}
                    </>
                )
            ) : (
                <>
                    <p className="text-muted fs-13 mb-3">
                        Employees with a cost centre assigned directly. Payroll is always charged
                        to the cost centre of the employee&apos;s payroll location (salary
                        location, else working location); an assignment here is used only when
                        that location has no active cost centre.
                    </p>

                    <Form.Control
                        type="text"
                        placeholder="Search employee or cost centre…"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        size="sm"
                        className="mb-3"
                        style={{ maxWidth: 300 }}
                    />

                    {assignmentsLoading ? (
                        <div className="text-center py-4">
                            <Spinner animation="border" size="sm" className="me-2" />
                            <span className="text-muted fs-13">Loading assignments…</span>
                        </div>
                    ) : filtered.length === 0 ? (
                        <div className="text-center text-muted fs-13 py-4">
                            No assignments yet. Employees resolve from their payroll location.
                        </div>
                    ) : (
                        <div className="border rounded overflow-auto bg-body" style={{ maxHeight: 340 }}>
                            <table className="table table-sm mb-0 fs-13">
                                <thead className="table-light sticky-top">
                                    <tr>
                                        <th style={{ minWidth: 200 }}>Employee</th>
                                        <th style={{ minWidth: 220 }}>Cost Centre</th>
                                        <th style={{ width: 60 }} />
                                    </tr>
                                </thead>
                                <tbody>
                                    {filtered.map((row) => (
                                        <tr key={row.id}>
                                            <td>
                                                <strong className="font-monospace text-dark-emphasis">
                                                    {row.employee}
                                                </strong>
                                                <div className="text-secondary">{row.employee_name}</div>
                                                {row.assignment_reason_display && (
                                                    <div className="text-muted fs-11">
                                                        {row.assignment_reason_display}
                                                    </div>
                                                )}
                                            </td>
                                            <td>
                                                <UniversalSearchableDropdown
                                                    size="sm"
                                                    name={`assigned_cc_${row.id}`}
                                                    options={
                                                        costCenters.length === 0 && row.cost_center
                                                            ? [
                                                                {
                                                                    value: String(row.cost_center),
                                                                    label:
                                                                        row.cost_center_name ||
                                                                        String(row.cost_center),
                                                                },
                                                            ]
                                                            : costCentreOptions
                                                    }
                                                    value={String(row.cost_center || '')}
                                                    disabled={savingId === row.id || costCenters.length === 0}
                                                    onValueChange={(val) =>
                                                        handleChangeAssignment(row, val || '')
                                                    }
                                                    showIcon={false}
                                                    isClearable={false}
                                                />
                                            </td>
                                            <td className="text-end">
                                                <AppButton
                                                    variant="outline-danger"
                                                    size="sm"
                                                    icon="bx:x"
                                                    loading={savingId === row.id}
                                                    onClick={() => handleRemoveAssignment(row)}
                                                    title="Remove this assignment"
                                                />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </>
            )}
        </AppModal>
    );
};

export default AssignCostCentersModal;
