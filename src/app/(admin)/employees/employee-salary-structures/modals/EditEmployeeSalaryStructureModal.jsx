'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import { formatCurrency } from '@/utils/numberFormatter';
import { employeeSalaryStructureApi } from '../utils/employeeSalaryStructureApi';
import { guideAnchor } from '@/guidance/anchor';

const EditEmployeeSalaryStructureModal = ({
    show,
    onHide,
    onSubmit,
    record,
    companyId = '',
    submitting = false,
}) => {
    const [formData, setFormData] = useState({
        salary_structure: '',
        custom_base_salary: '',
        custom_hourly_rate: '',
        effective_from: '',
        effective_to: '',
        is_active: true,
        remarks: '',
    });
    const [structureOptions, setStructureOptions] = useState([]);
    const [validationErrors, setValidationErrors] = useState({});
    const [showValidationErrors, setShowValidationErrors] = useState(false);

    // Load available salary structures for company
    const loadStructures = useCallback(async (compId) => {
        if (!compId) return;
        try {
            const res = await employeeSalaryStructureApi.getUtils({
                company_id: compId,
                salary_structure: 'true',
            });
            const rawList = res?.salary_structure?.results || (Array.isArray(res?.salary_structure) ? res.salary_structure : []);
            const opts = rawList.map((item) => ({
                value: String(item.id),
                label: item.structure_name + (item.base_salary ? ` (${formatCurrency(item.base_salary)})` : ''),
            }));
            setStructureOptions(opts);
        } catch (err) {
            console.error('[EditEmployeeSalaryStructureModal] Failed to load structures:', err);
        }
    }, []);

    useEffect(() => {
        if (show && record) {
            const resolvedCompany = companyId || record.company_id || record.company || record.employee_details?.company_id;
            loadStructures(resolvedCompany);

            setFormData({
                salary_structure: record.salary_structure ? String(record.salary_structure) : (record.salary_structure_details?.id ? String(record.salary_structure_details.id) : ''),
                custom_base_salary: record.custom_base_salary !== null && record.custom_base_salary !== undefined ? String(record.custom_base_salary) : '',
                custom_hourly_rate: record.custom_hourly_rate !== null && record.custom_hourly_rate !== undefined ? String(record.custom_hourly_rate) : '',
                effective_from: record.effective_from || '',
                effective_to: record.effective_to || '',
                is_active: record.is_active !== undefined ? Boolean(record.is_active) : true,
                remarks: record.remarks || '',
            });
            setValidationErrors({});
            setShowValidationErrors(false);
        }
    }, [show, record, companyId, loadStructures]);

    const handleChange = (field, value) => {
        setFormData((prev) => ({
            ...prev,
            [field]: value,
        }));
        if (validationErrors[field]) {
            setValidationErrors((prev) => {
                const next = { ...prev };
                delete next[field];
                return next;
            });
        }
    };

    const validate = () => {
        const errors = {};
        if (!formData.salary_structure) {
            errors.salary_structure = 'Salary structure is required.';
        }
        if (formData.effective_to && formData.effective_from) {
            if (new Date(formData.effective_to) < new Date(formData.effective_from)) {
                errors.effective_to = 'Effective to date must be on or after effective from date.';
            }
        }
        if (formData.custom_base_salary !== '' && formData.custom_base_salary !== null) {
            const num = parseFloat(formData.custom_base_salary);
            if (isNaN(num) || num < 0) {
                errors.custom_base_salary = 'Custom base salary must be a positive number.';
            }
        }
        if (formData.custom_hourly_rate !== '' && formData.custom_hourly_rate !== null) {
            const num = parseFloat(formData.custom_hourly_rate);
            if (isNaN(num) || num < 0) {
                errors.custom_hourly_rate = 'Custom hourly rate must be a positive number.';
            }
        }
        return errors;
    };

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        const errors = validate();
        if (Object.keys(errors).length > 0) {
            setValidationErrors(errors);
            setShowValidationErrors(true);
            return;
        }

        const payload = {
            salary_structure: parseInt(formData.salary_structure, 10) || formData.salary_structure,
            custom_base_salary: formData.custom_base_salary ? String(formData.custom_base_salary) : null,
            custom_hourly_rate: formData.custom_hourly_rate ? String(formData.custom_hourly_rate) : null,
            effective_to: formData.effective_to || null,
            is_active: Boolean(formData.is_active),
            remarks: formData.remarks?.trim() || '',
        };

        if (formData.effective_from) {
            payload.effective_from = formData.effective_from;
        }

        onSubmit(payload);
    };

    const emp = record?.employee_details || {};
    const fullName = emp?.employee_full_name || record?.employee || 'Employee';
    const employeeId = emp?.employee_id || record?.employee || '';

    return (
        <AppModal
            guideId="employee-salary-structures.edit"
            show={show}
            onHide={onHide}
            title="Edit Employee Salary Structure"
            titleIcon="solar:pen-2-broken"
            size="lg"
            submitting={submitting}
            onSubmit={handleSubmit}
            submitLabel="Update Structure"
            closeLabel="Cancel"
        >
            <Form onSubmit={handleSubmit} noValidate>
                <Row className="g-3">
                    {/* Readonly Employee Info Banner */}
                    <Col md={12}>
                        <div className="p-2 px-3 rounded bg-light border d-flex align-items-center justify-content-between">
                            <div>
                                <span className="fw-semibold text-dark fs-13 d-block">
                                    {fullName}
                                </span>
                                <span className="text-muted fs-11 font-monospace">
                                    ID: {employeeId} {emp?.department ? `• ${emp.department}` : ''} {emp?.designation ? `• ${emp.designation}` : ''}
                                </span>
                            </div>
                            <span className="badge bg-secondary-subtle text-secondary fs-11">Employee Fixed</span>
                        </div>
                    </Col>

                    {/* 1. Salary Structure Selection */}
                    <Col md={12} {...guideAnchor('employee-salary-structures.edit.field.salary_structure')}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">
                                Salary Structure <span className="text-danger">*</span>
                            </Form.Label>
                            <UniversalSearchableDropdown
                                options={structureOptions}
                                value={formData.salary_structure}
                                onChange={(e) => handleChange('salary_structure', e.target.value)}
                                placeholder="Select Salary Structure..."
                                showIcon={false}
                                valueKey="value"
                                labelKey="label"
                                isInvalid={showValidationErrors && Boolean(validationErrors.salary_structure)}
                            />
                            {showValidationErrors && validationErrors.salary_structure && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {validationErrors.salary_structure}
                                </div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* 2. Custom Base Salary (Optional) */}
                    <Col md={6} {...guideAnchor('employee-salary-structures.edit.field.custom_base_salary')}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">
                                Custom Base Salary <span className="text-muted fw-normal">(Optional Override)</span>
                            </Form.Label>
                            <Form.Control
                                type="number"
                                step="0.01"
                                min="0"
                                placeholder="Leave blank to use structure default"
                                value={formData.custom_base_salary}
                                onChange={(e) => handleChange('custom_base_salary', e.target.value)}
                                isInvalid={showValidationErrors && Boolean(validationErrors.custom_base_salary)}
                            />
                            {showValidationErrors && validationErrors.custom_base_salary && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {validationErrors.custom_base_salary}
                                </div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* 3. Custom Hourly Rate (Optional) */}
                    <Col md={6} {...guideAnchor('employee-salary-structures.edit.field.custom_hourly_rate')}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">
                                Custom Hourly Rate <span className="text-muted fw-normal">(Optional Override)</span>
                            </Form.Label>
                            <Form.Control
                                type="number"
                                step="0.01"
                                min="0"
                                placeholder="Leave blank to use structure default"
                                value={formData.custom_hourly_rate}
                                onChange={(e) => handleChange('custom_hourly_rate', e.target.value)}
                                isInvalid={showValidationErrors && Boolean(validationErrors.custom_hourly_rate)}
                            />
                            {showValidationErrors && validationErrors.custom_hourly_rate && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {validationErrors.custom_hourly_rate}
                                </div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* 4. Effective From */}
                    <Col md={6} {...guideAnchor('employee-salary-structures.edit.field.effective_from')}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">
                                Effective From <span className="text-danger">*</span>
                            </Form.Label>
                            <UniversalDatePicker
                                value={formData.effective_from}
                                onChange={(e) => handleChange('effective_from', e.target.value)}
                                isInvalid={showValidationErrors && Boolean(validationErrors.effective_from)}
                            />
                            {showValidationErrors && validationErrors.effective_from && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {validationErrors.effective_from}
                                </div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* 5. Effective To */}
                    <Col md={6} {...guideAnchor('employee-salary-structures.edit.field.effective_to')}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">
                                Effective To <span className="text-muted fw-normal">(Optional)</span>
                            </Form.Label>
                            <UniversalDatePicker
                                value={formData.effective_to}
                                onChange={(e) => handleChange('effective_to', e.target.value)}
                                min={formData.effective_from || ''}
                                isInvalid={showValidationErrors && Boolean(validationErrors.effective_to)}
                            />
                            {showValidationErrors && validationErrors.effective_to && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {validationErrors.effective_to}
                                </div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* 6. Active Status Switch */}
                    <Col md={12} {...guideAnchor('employee-salary-structures.edit.field.active_assignment')}>
                        <Form.Group className="d-flex align-items-center gap-2">
                            <Form.Check
                                type="switch"
                                id="edit-is-active-switch"
                                label="Active Assignment"
                                checked={Boolean(formData.is_active)}
                                onChange={(e) => handleChange('is_active', e.target.checked)}
                                className="fs-13 fw-semibold cursor-pointer"
                            />
                            <span className="text-muted fs-12">
                                (Sets this salary structure as currently active for the employee)
                            </span>
                        </Form.Group>
                    </Col>

                    {/* 7. Remarks */}
                    <Col md={12} {...guideAnchor('employee-salary-structures.edit.field.remarks')}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">
                                Remarks <span className="text-muted fw-normal">(Optional)</span>
                            </Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={3}
                                placeholder="Enter reason for updating structure..."
                                value={formData.remarks}
                                onChange={(e) => handleChange('remarks', e.target.value)}
                            />
                        </Form.Group>
                    </Col>
                </Row>
            </Form>
        </AppModal>
    );
};

export default React.memo(EditEmployeeSalaryStructureModal);
