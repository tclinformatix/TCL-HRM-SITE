'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Row, Col, Alert, Badge } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
    CrudModal,
    IconifyIcon,
    RHFDatePicker,
    RHFTextarea,
    showToast,
    todayDhaka,
    zodResolver,
} from '@/core';
import { salaryStructureApi } from '../utils/salaryStructureApi';

const EMPTY_EMPLOYEES = [];

const removeEmployeesSchema = z.object({
    effective_from: z.string().optional().default(''),
    effective_to: z.string().optional().default(''),
    remarks: z.string().max(300).optional().default(''),
});

const normalizeEmployees = (list) =>
    (list || []).map((emp) => {
        if (typeof emp === 'string') {
            return { employee_id: emp, full_name: emp };
        }
        const id = emp.employee_code || emp.employee_id || emp.id || '';
        const name = emp.employee_full_name || emp.full_name || id;
        return { employee_id: id, full_name: name, designation: emp.designation_name };
    });

const RemoveEmployeesModal = ({
    show,
    onHide,
    structureId,
    structureName = '',
    employees = EMPTY_EMPLOYEES,
    onSuccess,
}) => {
    const [selectedEmployees, setSelectedEmployees] = useState([]);
    const wasOpenRef = useRef(false);
    const excludedIdsRef = useRef(new Set());

    const defaultValues = useMemo(
        () => ({
            effective_from: todayDhaka(),
            effective_to: '',
            remarks: '',
        }),
        []
    );

    const form = useForm({
        resolver: zodResolver(removeEmployeesSchema),
        defaultValues,
    });

    const {
        reset,
        formState: { isSubmitting },
    } = form;

    useEffect(() => {
        if (!show) {
            wasOpenRef.current = false;
            excludedIdsRef.current = new Set();
            return;
        }

        const normalized = normalizeEmployees(employees);
        if (!wasOpenRef.current) {
            // Initialize draft only when a removal session starts
            wasOpenRef.current = true;
            excludedIdsRef.current = new Set();
            setSelectedEmployees(normalized);
            reset({
                effective_from: todayDhaka(),
                effective_to: '',
                remarks: '',
            });
        } else {
            // Source list refreshed while open: preserve exclusions and date/remarks edits
            setSelectedEmployees(
                normalized.filter((emp) => !excludedIdsRef.current.has(String(emp.employee_id)))
            );
        }
    }, [show, employees, reset]);

    const handleRemoveEmployeeChip = (empId) => {
        excludedIdsRef.current.add(String(empId));
        setSelectedEmployees((prev) => prev.filter((e) => e.employee_id !== empId));
    };

    const handleFormSubmit = async (values) => {
        if (!structureId || selectedEmployees.length === 0) return;

        try {
            const employeeIds = selectedEmployees.map((e) => e.employee_id);
            const payload = {
                employees: employeeIds,
                effective_from: values.effective_from || null,
                effective_to: values.effective_to || null,
                custom_base_salary: null,
                custom_hourly_rate: null,
                remarks: (values.remarks || '').trim(),
            };

            const res = await salaryStructureApi.removeEmployees(structureId, payload);
            showToast(
                res?.message ||
                    `Removed ${employeeIds.length} employee(s) from ${structureName || 'salary structure'}`,
                'success'
            );
            onSuccess?.(res);
            onHide();
        } catch (err) {
            showToast(err.message || 'Failed to remove employees.', 'danger');
        }
    };

    return (
        <CrudModal
            show={show}
            onHide={onHide}
            title="Remove Employees from Salary Structure"
            size="md"
            form={form}
            onSubmit={handleFormSubmit}
            submitLabel={`Remove ${selectedEmployees.length} Employee${selectedEmployees.length !== 1 ? 's' : ''}`}
            submitIcon="solar:user-minus-broken"
            submitVariant="danger"
            submitting={isSubmitting}
            submitDisabled={!structureId || selectedEmployees.length === 0 || isSubmitting}
        >
            <div className="text-center mb-3">
                <div
                    className="avatar-lg rounded-circle mx-auto mb-2 d-flex align-items-center justify-content-center"
                    style={{ width: '56px', height: '56px', backgroundColor: 'rgba(239, 68, 68, 0.1)' }}
                >
                    <IconifyIcon
                        icon="solar:user-minus-broken"
                        className="text-danger"
                        style={{ fontSize: '32px' }}
                    />
                </div>
                <h5 className="fs-15 mb-1">Remove Assigned Employees</h5>
                <p className="text-muted fs-12 mb-0">
                    Salary Structure:{' '}
                    <strong className="text-body-emphasis">{structureName || `#${structureId}`}</strong>
                </p>
            </div>

            <Alert variant="danger" className="py-2 px-3 fs-12 mb-3 bg-danger-subtle border-danger-subtle text-danger">
                <div className="d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:danger-triangle-broken" className="fs-16 flex-shrink-0" />
                    <div>
                        Removing employees will unassign them from this salary structure. Their previous assignment records will be deleted or ended.
                    </div>
                </div>
            </Alert>

            {/* Selected Employees List / Chips */}
            <div className="mb-3">
                <label className="form-label fs-12 fw-semibold text-muted text-uppercase mb-1.5">
                    Target Employees ({selectedEmployees.length})
                </label>
                {selectedEmployees.length > 0 ? (
                    <div
                        className="p-2 rounded border bg-body-tertiary d-flex flex-wrap gap-1.5 overflow-auto"
                        style={{ maxHeight: '140px' }}
                    >
                        {selectedEmployees.map((emp) => (
                            <Badge
                                key={emp.employee_id}
                                bg=""
                                className="bg-body border text-body-emphasis d-inline-flex align-items-center gap-1 px-2 py-1.5 fs-12 fw-normal"
                            >
                                <span className="font-monospace fw-semibold text-primary">
                                    {emp.employee_id}
                                </span>
                                {emp.full_name && emp.full_name !== emp.employee_id && (
                                    <span className="text-truncate" style={{ maxWidth: '140px' }}>
                                        {emp.full_name}
                                    </span>
                                )}
                                <IconifyIcon
                                    icon="solar:close-circle-bold"
                                    className="fs-14 text-muted cursor-pointer hover-danger"
                                    role="button"
                                    title="Exclude from removal"
                                    onClick={() => handleRemoveEmployeeChip(emp.employee_id)}
                                />
                            </Badge>
                        ))}
                    </div>
                ) : (
                    <div className="p-3 text-center text-muted fs-12 border rounded bg-body-tertiary">
                        No employees selected for removal.
                    </div>
                )}
            </div>

            {/* Form Fields: Effective Dates & Remarks */}
            <Row className="g-2 mb-3">
                <Col md={6}>
                    <RHFDatePicker
                        name="effective_from"
                        label="Effective From"
                        size="sm"
                    />
                </Col>
                <Col md={6}>
                    <RHFDatePicker
                        name="effective_to"
                        label="Effective To (Optional)"
                        size="sm"
                    />
                </Col>
            </Row>

            <RHFTextarea
                name="remarks"
                label="Remarks / Reason (Optional)"
                className="mb-2"
                rows={2}
                size="sm"
                placeholder="Enter reason for removal..."
                maxLength={300}
            />
        </CrudModal>
    );
};

export default React.memo(RemoveEmployeesModal);
