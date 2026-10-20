'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Row, Col, Form, Badge, Spinner } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';
import StatusBadge from '@/components/ui/StatusBadge';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import { formatCurrency } from '@/utils/numberFormatter';
import { showToast } from '@/utils/toast';
import { salaryIncrementManagementApi } from '../utils/salaryIncrementManagementApi';
import {
    EMPLOYEE_DROPDOWN_CONFIG,
    DESIGNATION_DROPDOWN_CONFIG,
    SALARY_STRUCTURE_DROPDOWN_CONFIG,
    LOCATION_DROPDOWN_CONFIG,
    DEPARTMENT_DROPDOWN_CONFIG,
} from '../utils/dropdownConfigs';

const INITIAL_FORM = {
    employee: '',
    increment_percentage: '',
    final_designation: '',
    final_salary_structure: '',
    final_working_location: '',
    final_department: '',
    effective_from: '',
    effective_to: '',
    remarks: '',
};

const CreateSalaryIncrementModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    submitting = false,
}) => {
    const [selectedCompany, setSelectedCompany] = useState(preselectedCompany);
    const [formData, setFormData] = useState(INITIAL_FORM);
    const [currentSalaryData, setCurrentSalaryData] = useState(null);
    const [loadingCurrentSalary, setLoadingCurrentSalary] = useState(false);

    const today = useMemo(() => new Date().toISOString().split('T')[0], []);

    // Keep selectedCompany in sync with preselectedCompany when modal opens
    useEffect(() => {
        if (show) {
            setSelectedCompany(preselectedCompany || (companies.length === 1 ? companies[0]?.id : ''));
            setFormData(INITIAL_FORM);
            setCurrentSalaryData(null);
        }
    }, [show, preselectedCompany, companies]);

    // Cascading dropdowns via useDependencyDropdowns
    const dropdownConfig = useMemo(
        () => ({
            company: {
                value: selectedCompany,
                queryParamKey: 'company_id',
            },
            employee: {
                ...EMPLOYEE_DROPDOWN_CONFIG,
                value: formData.employee,
                dependsOn: 'company',
            },
            designation: {
                ...DESIGNATION_DROPDOWN_CONFIG,
                value: formData.final_designation,
                dependsOn: 'company',
            },
            salary_structure: {
                ...SALARY_STRUCTURE_DROPDOWN_CONFIG,
                value: formData.final_salary_structure,
                dependsOn: 'company',
            },
            location: {
                ...LOCATION_DROPDOWN_CONFIG,
                value: formData.final_working_location,
                dependsOn: 'company',
            },
            department: {
                ...DEPARTMENT_DROPDOWN_CONFIG,
                value: formData.final_department,
                dependsOn: 'company',
            },
        }),
        [selectedCompany, formData.employee, formData.final_designation, formData.final_salary_structure, formData.final_working_location, formData.final_department]
    );

    const {
        fields,
        handleFilterChange,
        handleClearFilters,
    } = useDependencyDropdowns(salaryIncrementManagementApi.getUtils, dropdownConfig, {
        syncUrl: false,
    });

    const employeeField = fields.find((f) => f.queryParamKey === 'employee_id');
    const designationField = fields.find((f) => f.queryParamKey === 'final_designation');
    const salaryStructureField = fields.find((f) => f.queryParamKey === 'final_salary_structure');
    const locationField = fields.find((f) => f.queryParamKey === 'final_working_location');
    const departmentField = fields.find((f) => f.queryParamKey === 'final_department');

    // Fetch employee's current salary info when employee selection changes
    const fetchCurrentSalary = useCallback(async (empId) => {
        if (!empId) {
            setCurrentSalaryData(null);
            return;
        }
        setLoadingCurrentSalary(true);
        try {
            const data = await salaryIncrementManagementApi.getCurrentSalary({
                employee_id: empId,
                employee: empId,
                company_id: selectedCompany,
            });
            setCurrentSalaryData(data);
        } catch (err) {
            console.error('Failed to load employee current salary:', err);
            showToast(err.message || 'Failed to fetch employee salary details', 'warning');
            setCurrentSalaryData(null);
        } finally {
            setLoadingCurrentSalary(false);
        }
    }, [selectedCompany]);

    const handleEmployeeChange = (val) => {
        setFormData((prev) => ({ ...prev, employee: val }));
        handleFilterChange('employee_id', val);
        fetchCurrentSalary(val);
    };

    // Live calculation of increment amount and final salary
    const calculation = useMemo(() => {
        const base = parseFloat(
            currentSalaryData?.base_salary ??
            currentSalaryData?.salary_structure?.base_salary ??
            currentSalaryData?.custom_base_salary ??
            0
        );
        const pct = parseFloat(formData.increment_percentage);

        if (isNaN(pct) || pct < 0 || isNaN(base) || base <= 0) {
            return {
                baseSalary: base,
                incrementAmount: 0,
                finalSalary: base,
                isValidPct: !isNaN(pct) && pct >= 0,
            };
        }

        const incAmount = (base * pct) / 100;
        const total = base + incAmount;
        return {
            baseSalary: base,
            incrementAmount: incAmount,
            finalSalary: total,
            isValidPct: true,
        };
    }, [currentSalaryData, formData.increment_percentage]);

    const validate = () => {
        if (!formData.employee) {
            showToast('Please select an employee', 'warning');
            return false;
        }
        if (
            formData.increment_percentage === '' ||
            isNaN(formData.increment_percentage) ||
            Number(formData.increment_percentage) < 0
        ) {
            showToast('Please enter a valid increment percentage (>= 0)', 'warning');
            return false;
        }
        if (!formData.final_designation) {
            showToast('Please select a designation', 'warning');
            return false;
        }
        if (!formData.final_salary_structure) {
            showToast('Please select a salary structure', 'warning');
            return false;
        }
        if (!formData.final_working_location) {
            showToast('Please select a working location', 'warning');
            return false;
        }
        if (!formData.final_department) {
            showToast('Please select a department', 'warning');
            return false;
        }
        if (!formData.effective_from) {
            showToast('Please select an effective start date', 'warning');
            return false;
        }
        return true;
    };

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (!validate()) return;

        onSubmit({
            employee: formData.employee,
            increment_percentage: String(parseFloat(formData.increment_percentage).toFixed(2)),
            final_designation: Number(formData.final_designation),
            final_salary_structure: Number(formData.final_salary_structure),
            final_working_location: Number(formData.final_working_location),
            final_department: Number(formData.final_department),
            effective_from: formData.effective_from,
            effective_to: formData.effective_to || null,
            remarks: formData.remarks || '',
        });
    };

    const empInfo = currentSalaryData?.employee;

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Create Salary Increment Request"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Create Increment"
            submitting={submitting}
            submitDisabled={submitting || loadingCurrentSalary || !selectedCompany}
        >
            <Row className="g-3">
                {/* 1. Company Selection */}
                <Col md={12}>
                    <CompanyFilter
                        options={companies}
                        value={selectedCompany}
                        onChange={(e) => {
                            const newComp = e.target.value;
                            setSelectedCompany(newComp);
                            setFormData(INITIAL_FORM);
                            setCurrentSalaryData(null);
                            handleClearFilters();
                        }}
                        disabled={companies.length <= 1}
                        placeholder="Select Company"
                    />
                </Col>

                {/* 2. Employee Selection Dropdown (Paginated + Server Search) */}
                <Col md={12}>
                    {employeeField && (
                        <UniversalSearchableDropdown
                            label={employeeField.label}
                            required
                            options={employeeField.options}
                            fetchOptions={employeeField.fetchOptions}
                            value={formData.employee}
                            onChange={(e) => handleEmployeeChange(e?.target?.value ?? e)}
                            placeholder="Select Employee..."
                            showIcon={false}
                            disabled={employeeField.disabled || !selectedCompany}
                            valueKey="value"
                            labelKey="label"
                            hasMore={employeeField.hasMore}
                            nextUrl={employeeField.nextUrl}
                        />
                    )}
                </Col>

                {/* 3. Current Employee Profile & Salary Overview Card */}
                {formData.employee && (
                    <Col md={12}>
                        <div className="p-3 border rounded-2 bg-light-subtle">
                            {loadingCurrentSalary ? (
                                <div className="text-center py-2 text-muted fs-12">
                                    <Spinner size="sm" animation="border" className="me-2 text-primary" />
                                    Loading employee salary information...
                                </div>
                            ) : currentSalaryData ? (
                                <div>
                                    <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-2 pb-2 border-bottom">
                                        <div className="d-flex align-items-center gap-2">
                                            <IconifyIcon
                                                icon="solar:user-circle-bold"
                                                className="text-primary fs-22"
                                            />
                                            <div>
                                                <span className="fw-semibold text-dark fs-14 d-block">
                                                    {empInfo?.full_name || currentSalaryData?.employee_full_name || currentSalaryData?.employee_name || 'Selected Employee'}
                                                </span>
                                                <span className="text-muted fs-11 font-monospace">
                                                    ID: {empInfo?.employee_id || currentSalaryData?.employee_id || formData.employee}
                                                </span>
                                            </div>
                                        </div>
                                        {empInfo?.employee_status && (
                                            <StatusBadge value={empInfo.employee_status} />
                                        )}
                                    </div>

                                    <Row className="g-2 text-muted fs-12 mb-2">
                                        <Col sm={6}>
                                            <span className="text-secondary d-block">Department:</span>
                                            <span className="fw-semibold text-dark">
                                                {currentSalaryData?.employee_department || '—'}
                                            </span>
                                        </Col>
                                        <Col sm={6}>
                                            <span className="text-secondary d-block">Designation:</span>
                                            <span className="fw-semibold text-dark">
                                                {currentSalaryData?.employee_designation || '—'}
                                            </span>
                                        </Col>
                                        <Col sm={6}>
                                            <span className="text-secondary d-block">Current Salary Structure:</span>
                                            <span className="fw-semibold text-dark">
                                                {currentSalaryData?.salary_structure?.structure_name || currentSalaryData?.structure_name || '—'}
                                            </span>
                                        </Col>
                                        <Col sm={6}>
                                            <span className="text-secondary d-block">Effective From:</span>
                                            <span className="fw-semibold text-dark font-monospace">
                                                {currentSalaryData?.effective_from || '—'}
                                            </span>
                                        </Col>
                                    </Row>

                                    {/* Live Increment Metric Bar */}
                                    <div className="p-2 border rounded bg-body d-flex align-items-center justify-content-between flex-wrap gap-2">
                                        <div>
                                            <span className="text-muted fs-11 d-block">Current Base Salary</span>
                                            <span className="fw-bold text-dark fs-13 font-monospace">
                                                {formatCurrency(calculation.baseSalary)}
                                            </span>
                                        </div>
                                        <div className="text-center">
                                            <span className="text-muted fs-11 d-block">Increment Percentage</span>
                                            <Badge bg="primary" className="badge-soft-primary fs-12 fw-semibold px-2">
                                                {formData.increment_percentage ? `+${formData.increment_percentage}%` : '0.00%'}
                                            </Badge>
                                        </div>
                                        <div className="text-center">
                                            <span className="text-muted fs-11 d-block">Increment Amount</span>
                                            <span className="fw-semibold text-primary fs-13 font-monospace">
                                                +{formatCurrency(calculation.incrementAmount)}
                                            </span>
                                        </div>
                                        <div className="text-end">
                                            <span className="text-muted fs-11 d-block">Final Proposed Salary</span>
                                            <span className="fw-bold text-success fs-14 font-monospace">
                                                {formatCurrency(calculation.finalSalary)}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="text-muted fs-12 text-center py-1">
                                    No active salary structure found for this employee.
                                </div>
                            )}
                        </div>
                    </Col>
                )}

                {/* 4. Increment Percentage */}
                <Col md={6}>
                    <Form.Group>
                        <Form.Label>
                            Increment Percentage (%) <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                            type="number"
                            step="0.01"
                            min="0"
                            placeholder="e.g. 10.00"
                            value={formData.increment_percentage}
                            onChange={(e) =>
                                setFormData((prev) => ({
                                    ...prev,
                                    increment_percentage: e.target.value,
                                }))
                            }
                            required
                        />
                    </Form.Group>
                </Col>

                {/* 5. Proposed Designation Dropdown */}
                <Col md={6}>
                    {designationField && (
                        <UniversalSearchableDropdown
                            label={designationField.label}
                            required
                            options={designationField.options}
                            fetchOptions={designationField.fetchOptions}
                            value={formData.final_designation}
                            onChange={(e) => {
                                const val = e?.target?.value ?? e;
                                setFormData((prev) => ({ ...prev, final_designation: val }));
                                handleFilterChange('final_designation', val);
                            }}
                            placeholder="Select Proposed Designation..."
                            showIcon={false}
                            disabled={designationField.disabled || !selectedCompany}
                            valueKey="value"
                            labelKey="label"
                            hasMore={designationField.hasMore}
                            nextUrl={designationField.nextUrl}
                        />
                    )}
                </Col>

                {/* 6. Proposed Salary Structure Dropdown */}
                <Col md={6}>
                    {salaryStructureField && (
                        <UniversalSearchableDropdown
                            label={salaryStructureField.label}
                            required
                            options={salaryStructureField.options}
                            fetchOptions={salaryStructureField.fetchOptions}
                            value={formData.final_salary_structure}
                            onChange={(e) => {
                                const val = e?.target?.value ?? e;
                                setFormData((prev) => ({ ...prev, final_salary_structure: val }));
                                handleFilterChange('final_salary_structure', val);
                            }}
                            placeholder="Select Proposed Structure..."
                            showIcon={false}
                            disabled={salaryStructureField.disabled || !selectedCompany}
                            valueKey="value"
                            labelKey="label"
                            hasMore={salaryStructureField.hasMore}
                            nextUrl={salaryStructureField.nextUrl}
                        />
                    )}
                </Col>

                {/* 7. Proposed Location Dropdown */}
                <Col md={6}>
                    {locationField && (
                        <UniversalSearchableDropdown
                            label={locationField.label}
                            required
                            options={locationField.options}
                            fetchOptions={locationField.fetchOptions}
                            value={formData.final_working_location}
                            onChange={(e) => {
                                const val = e?.target?.value ?? e;
                                setFormData((prev) => ({ ...prev, final_working_location: val }));
                                handleFilterChange('final_working_location', val);
                            }}
                            placeholder="Select Proposed Location..."
                            showIcon={false}
                            disabled={locationField.disabled || !selectedCompany}
                            valueKey="value"
                            labelKey="label"
                            hasMore={locationField.hasMore}
                            nextUrl={locationField.nextUrl}
                        />
                    )}
                </Col>

                {/* 8. Proposed Department Dropdown */}
                <Col md={6}>
                    {departmentField && (
                        <UniversalSearchableDropdown
                            label={departmentField.label}
                            required
                            options={departmentField.options}
                            fetchOptions={departmentField.fetchOptions}
                            value={formData.final_department}
                            onChange={(e) => {
                                const val = e?.target?.value ?? e;
                                setFormData((prev) => ({ ...prev, final_department: val }));
                                handleFilterChange('final_department', val);
                            }}
                            placeholder="Select Proposed Department..."
                            showIcon={false}
                            disabled={departmentField.disabled || !selectedCompany}
                            valueKey="value"
                            labelKey="label"
                            hasMore={departmentField.hasMore}
                            nextUrl={departmentField.nextUrl}
                        />
                    )}
                </Col>

                {/* 9. Effective From Date Picker */}
                <Col md={6}>
                    <UniversalDatePicker
                        label="Effective From"
                        required
                        min={today}
                        value={formData.effective_from}
                        onChange={(e) =>
                            setFormData((prev) => ({ ...prev, effective_from: e.target.value }))
                        }
                    />
                </Col>

                {/* 10. Effective To Date Picker (Optional) */}
                <Col md={6}>
                    <UniversalDatePicker
                        label="Effective To (Optional)"
                        min={formData.effective_from || today}
                        value={formData.effective_to}
                        onChange={(e) =>
                            setFormData((prev) => ({ ...prev, effective_to: e.target.value }))
                        }
                    />
                </Col>

                {/* 11. Remarks */}
                <Col md={12}>
                    <Form.Group>
                        <Form.Label>Remarks</Form.Label>
                        <Form.Control
                            as="textarea"
                            rows={2}
                            placeholder="Add any relevant remarks or appraisal notes..."
                            value={formData.remarks}
                            onChange={(e) =>
                                setFormData((prev) => ({ ...prev, remarks: e.target.value }))
                            }
                        />
                    </Form.Group>
                </Col>
            </Row>
        </AppModal>
    );
};

export default CreateSalaryIncrementModal;
