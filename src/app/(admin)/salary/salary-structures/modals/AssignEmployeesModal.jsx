'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Row, Col, Form, Alert } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import { formatCurrency } from '@/utils/numberFormatter';
import { showToast } from '@/utils/toast';
import { salaryStructureApi } from '../utils/salaryStructureApi';

const getTodayDateString = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

const AssignEmployeesModal = ({
    show,
    onHide,
    structureId,
    structureName = '',
    companyId,
    salaryType = 'BASE_SALARY',
    defaultRate = '',
    alreadyAssignedEmployeeIds = [],
    onSuccess,
}) => {
    const [selectedEmployeeIds, setSelectedEmployeeIds] = useState([]);
    const [effectiveFrom, setEffectiveFrom] = useState(getTodayDateString());
    const [effectiveTo, setEffectiveTo] = useState('');
    const [customSalary, setCustomSalary] = useState('');
    const [remarks, setRemarks] = useState('');

    const [employeesList, setEmployeesList] = useState([]);
    const [loadingEmployees, setLoadingEmployees] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [errors, setErrors] = useState({});

    const isHourly = salaryType === 'HOURLY';

    // Fetch company employees for selection
    const fetchCompanyEmployees = useCallback(async (compId) => {
        if (!compId) {
            setEmployeesList([]);
            return;
        }
        setLoadingEmployees(true);
        try {
            const res = await salaryStructureApi.getUtils({
                company_id: compId,
                employee: 'true',
            });
            const emps =
                res?.employees?.results ||
                res?.employee?.results ||
                (Array.isArray(res?.employees) ? res.employees : []) ||
                (Array.isArray(res?.employee) ? res.employee : []);
            setEmployeesList(emps);
        } catch (err) {
            console.error('Failed to load company employees for assignment:', err);
        } finally {
            setLoadingEmployees(false);
        }
    }, []);

    useEffect(() => {
        if (show) {
            setSelectedEmployeeIds([]);
            setEffectiveFrom(getTodayDateString());
            setEffectiveTo('');
            setCustomSalary('');
            setRemarks('');
            setErrors({});
            if (companyId) {
                fetchCompanyEmployees(companyId);
            }
        }
    }, [show, companyId, fetchCompanyEmployees]);

    // Checkbox items formatting for SearchableCheckboxList
    const employeeCheckboxItems = useMemo(() => {
        return employeesList.map((emp) => {
            const empId = emp.employee_code || emp.employee_id || emp.employee || emp.id;
            const fullName =
                emp.employee_full_name ||
                emp.full_name ||
                [emp.employee_first_name || emp.first_name, emp.employee_last_name || emp.last_name]
                    .filter(Boolean)
                    .join(' ') ||
                empId;
            const designation = emp.designation_name || emp.designation?.title || '';
            const department = emp.department_name || emp.department?.name || '';
            const subtitle = [designation, department].filter(Boolean).join(' • ');

            const isAlreadyAssigned = alreadyAssignedEmployeeIds.includes(String(empId));

            return {
                id: String(empId),
                name: fullName,
                subtitle: subtitle || 'Employee',
                pills: isAlreadyAssigned
                    ? [{ text: 'Already Assigned', variant: 'warning' }]
                    : undefined,
            };
        });
    }, [employeesList, alreadyAssignedEmployeeIds]);

    const handleToggleEmployee = (id) => {
        setSelectedEmployeeIds((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
        );
        if (errors.employees) {
            setErrors((prev) => ({ ...prev, employees: null }));
        }
    };

    const handleSelectAll = (ids, select) => {
        if (select) {
            setSelectedEmployeeIds((prev) => Array.from(new Set([...prev, ...ids])));
        } else {
            setSelectedEmployeeIds((prev) => prev.filter((id) => !ids.includes(id)));
        }
        if (errors.employees) {
            setErrors((prev) => ({ ...prev, employees: null }));
        }
    };

    const handleSubmit = async (e) => {
        if (e?.preventDefault) e.preventDefault();

        if (selectedEmployeeIds.length === 0) {
            setErrors({ employees: 'Please select at least one employee to assign.' });
            return;
        }

        if (!effectiveFrom) {
            setErrors({ effectiveFrom: 'Effective from date is required.' });
            return;
        }

        setSubmitting(true);
        try {
            const payload = {
                employees: selectedEmployeeIds,
                effective_from: effectiveFrom,
                effective_to: effectiveTo || null,
                custom_base_salary: !isHourly && customSalary ? String(customSalary).trim() : null,
                custom_hourly_rate: isHourly && customSalary ? String(customSalary).trim() : null,
                remarks: remarks.trim(),
            };

            const res = await salaryStructureApi.assignEmployees(structureId, payload);
            showToast(
                res?.message ||
                    `Assigned ${selectedEmployeeIds.length} employee(s) to ${structureName || 'salary structure'}`,
                'success'
            );
            onSuccess?.(res);
            onHide();
        } catch (err) {
            console.error('Failed to assign employees to salary structure:', err);
            showToast(err.message || 'Failed to assign employees.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Assign Employees to Salary Structure"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel={`Assign ${selectedEmployeeIds.length} Employee${selectedEmployeeIds.length !== 1 ? 's' : ''}`}
            submitIcon="solar:user-plus-broken"
            submitVariant="primary"
            submitting={submitting || loadingEmployees}
            submitDisabled={!structureId || selectedEmployeeIds.length === 0 || submitting}
        >
            <div className="text-center mb-3">
                <div
                    className="avatar-lg rounded-circle mx-auto mb-2 d-flex align-items-center justify-content-center"
                    style={{ width: '56px', height: '56px', backgroundColor: 'rgba(59, 130, 246, 0.1)' }}
                >
                    <IconifyIcon
                        icon="solar:user-plus-broken"
                        className="text-primary"
                        style={{ fontSize: '32px' }}
                    />
                </div>
                <h5 className="fs-15 mb-1">Assign Employees</h5>
                <p className="text-muted fs-12 mb-0">
                    Salary Structure:{' '}
                    <strong className="text-body-emphasis">{structureName || `#${structureId}`}</strong>
                    {defaultRate && (
                        <span className="ms-2 badge bg-light-subtle text-body border font-monospace">
                            Default {isHourly ? 'Rate' : 'Base'}: {formatCurrency(defaultRate)}
                        </span>
                    )}
                </p>
            </div>

            <Row className="g-3">
                {/* Employee Selection via SearchableCheckboxList */}
                <Col md={12}>
                    <SearchableCheckboxList
                        label="Select Employees to Assign"
                        items={employeeCheckboxItems}
                        selectedIds={selectedEmployeeIds}
                        onToggle={handleToggleEmployee}
                        onSelectAll={handleSelectAll}
                        loading={loadingEmployees}
                        placeholder="Search employees by name, ID, or designation..."
                        emptyText={
                            !companyId
                                ? 'No company associated with this structure.'
                                : 'No employees found for this company.'
                        }
                        maxHeight="260px"
                    />
                    {errors.employees && (
                        <div className="text-danger fs-12 mt-1">{errors.employees}</div>
                    )}
                </Col>

                {/* Effective Dates */}
                <Col md={6}>
                    <Form.Group>
                        <Form.Label className="fs-12 fw-medium text-dark mb-1">
                            Effective From <span className="text-danger">*</span>
                        </Form.Label>
                        <UniversalDatePicker
                            name="effective_from"
                            size="sm"
                            value={effectiveFrom}
                            onChange={(e) => {
                                setEffectiveFrom(e.target.value);
                                if (errors.effectiveFrom) {
                                    setErrors((prev) => ({ ...prev, effectiveFrom: null }));
                                }
                            }}
                            isInvalid={Boolean(errors.effectiveFrom)}
                        />
                        {errors.effectiveFrom && (
                            <Form.Control.Feedback type="invalid" style={{ display: 'block' }}>
                                {errors.effectiveFrom}
                            </Form.Control.Feedback>
                        )}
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

                {/* Optional Custom Compensation Rate */}
                <Col md={12}>
                    <Form.Group>
                        <Form.Label className="fs-12 fw-medium text-dark mb-1 d-flex justify-content-between">
                            <span>
                                Custom {isHourly ? 'Hourly Rate' : 'Base Salary'}{' '}
                                <span className="text-muted fw-normal">(Optional Override)</span>
                            </span>
                            {defaultRate && (
                                <span className="text-muted fs-11 font-monospace">
                                    Default: {formatCurrency(defaultRate)}
                                </span>
                            )}
                        </Form.Label>
                        <Form.Control
                            type="number"
                            step="0.01"
                            size="sm"
                            placeholder={
                                defaultRate
                                    ? `Leave blank to use default (${defaultRate})`
                                    : 'Leave blank to use structure default'
                            }
                            value={customSalary}
                            onChange={(e) => setCustomSalary(e.target.value)}
                        />
                        <Form.Text className="text-muted fs-11">
                            If specified, this compensation rate overrides the structure default for all assigned employees.
                        </Form.Text>
                    </Form.Group>
                </Col>

                {/* Remarks */}
                <Col md={12}>
                    <Form.Group>
                        <Form.Label className="fs-12 fw-medium text-dark mb-1">
                            Remarks <span className="text-muted fw-normal">(Optional)</span>
                        </Form.Label>
                        <Form.Control
                            as="textarea"
                            rows={2}
                            size="sm"
                            placeholder="Add optional assignment notes or authorization remarks..."
                            value={remarks}
                            onChange={(e) => setRemarks(e.target.value)}
                            maxLength={300}
                        />
                    </Form.Group>
                </Col>
            </Row>
        </AppModal>
    );
};

export default React.memo(AssignEmployeesModal);
