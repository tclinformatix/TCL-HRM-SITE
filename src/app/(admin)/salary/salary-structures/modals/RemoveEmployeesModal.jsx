'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Row, Col, Form, Alert, Badge } from 'react-bootstrap';
import { AppModal, IconifyIcon, UniversalDatePicker, showToast } from '@/core';
import { salaryStructureApi } from '../utils/salaryStructureApi';

const EMPTY_EMPLOYEES = [];

const getTodayDateString = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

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
    const [effectiveFrom, setEffectiveFrom] = useState(getTodayDateString());
    const [effectiveTo, setEffectiveTo] = useState('');
    const [remarks, setRemarks] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const wasOpenRef = useRef(false);
    const excludedIdsRef = useRef(new Set());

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
            setEffectiveFrom(getTodayDateString());
            setEffectiveTo('');
            setRemarks('');
        } else {
            // Source list refreshed while open: preserve exclusions and date/remarks edits
            setSelectedEmployees(
                normalized.filter((emp) => !excludedIdsRef.current.has(String(emp.employee_id)))
            );
        }
    }, [show, employees]);

    const handleRemoveEmployeeChip = (empId) => {
        excludedIdsRef.current.add(String(empId));
        setSelectedEmployees((prev) => prev.filter((e) => e.employee_id !== empId));
    };

    const handleSubmit = async (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (!structureId || selectedEmployees.length === 0 || submitting) return;

        setSubmitting(true);
        try {
            const employeeIds = selectedEmployees.map((e) => e.employee_id);
            const payload = {
                employees: employeeIds,
                effective_from: effectiveFrom || null,
                effective_to: effectiveTo || null,
                custom_base_salary: null,
                custom_hourly_rate: null,
                remarks: remarks.trim(),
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
            console.error('Failed to remove employees from salary structure:', err);
            showToast(err.message || 'Failed to remove employees.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Remove Employees from Salary Structure"
            size="md"
            onSubmit={handleSubmit}
            submitLabel={`Remove ${selectedEmployees.length} Employee${selectedEmployees.length !== 1 ? 's' : ''}`}
            submitIcon="solar:user-minus-broken"
            submitVariant="danger"
            submitting={submitting}
            submitDisabled={!structureId || selectedEmployees.length === 0 || submitting}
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
                        className="p-2 rounded border bg-light-subtle d-flex flex-wrap gap-1.5 overflow-auto"
                        style={{ maxHeight: '140px' }}
                    >
                        {selectedEmployees.map((emp) => (
                            <Badge
                                key={emp.employee_id}
                                bg="white"
                                className="border text-dark d-inline-flex align-items-center gap-1 px-2 py-1.5 fs-12 fw-normal"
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
                    <div className="p-3 text-center text-muted fs-12 border rounded bg-light-subtle">
                        No employees selected for removal.
                    </div>
                )}
            </div>

            {/* Form Fields: Effective Dates & Remarks */}
            <Row className="g-2 mb-3">
                <Col md={6}>
                    <Form.Group>
                        <Form.Label className="fs-12 fw-medium text-dark mb-1">
                            Effective From
                        </Form.Label>
                        <UniversalDatePicker
                            name="effective_from"
                            size="sm"
                            value={effectiveFrom}
                            onChange={(e) => setEffectiveFrom(e.target.value)}
                        />
                    </Form.Group>
                </Col>
                <Col md={6}>
                    <Form.Group>
                        <Form.Label className="fs-12 fw-medium text-dark mb-1">
                            Effective To <span className="text-muted fw-normal">(Optional)</span>
                        </Form.Label>
                        <UniversalDatePicker
                            name="effective_to"
                            size="sm"
                            value={effectiveTo}
                            onChange={(e) => setEffectiveTo(e.target.value)}
                        />
                    </Form.Group>
                </Col>
            </Row>

            <Form.Group className="mb-2">
                <Form.Label className="fs-12 fw-medium text-dark mb-1">
                    Remarks / Reason <span className="text-muted fw-normal">(Optional)</span>
                </Form.Label>
                <Form.Control
                    as="textarea"
                    rows={2}
                    size="sm"
                    placeholder="Enter reason for removal..."
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    maxLength={300}
                />
            </Form.Group>
        </AppModal>
    );
};

export default React.memo(RemoveEmployeesModal);
