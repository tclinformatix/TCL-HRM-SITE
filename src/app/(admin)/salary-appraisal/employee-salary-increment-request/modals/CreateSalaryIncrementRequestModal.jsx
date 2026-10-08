'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Form, Badge, Spinner } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import { employeeSalaryIncrementRequestApi } from '../utils/employeeSalaryIncrementRequestApi';
import {
    DESIGNATION_DROPDOWN_CONFIG,
    SALARY_STRUCTURE_DROPDOWN_CONFIG,
    LOCATION_DROPDOWN_CONFIG,
    DEPARTMENT_DROPDOWN_CONFIG,
} from '@/utils/dropdownConfigs';
import { formatCurrency } from '@/utils/numberFormatter';
import { showToast } from '@/utils/toast';

const INITIAL_FORM_DATA = {
    increment_percentage: '',
    final_designation: '',
    final_salary_structure: '',
    final_working_location: '',
    final_department: '',
    effective_from: '',
    remarks: '',
};

const CreateSalaryIncrementRequestModal = ({
    show,
    onHide,
    onSubmit,
    companyId: initialCompanyId = '',
    companies = [],
    submitting = false,
}) => {
    const [formData, setFormData] = useState(INITIAL_FORM_DATA);
    const [currentSalaryData, setCurrentSalaryData] = useState(null);
    const [loadingCurrentSalary, setLoadingCurrentSalary] = useState(false);
    const [selectedCompanyId, setSelectedCompanyId] = useState(initialCompanyId);

    // Load current employee salary and assignment details on modal open
    useEffect(() => {
        if (show) {
            setFormData(INITIAL_FORM_DATA);
            setLoadingCurrentSalary(true);
            employeeSalaryIncrementRequestApi
                .getCurrentSalary()
                .then((data) => {
                    setCurrentSalaryData(data);
                    // If company is in the structure data, preselect it
                    const detectedCompanyId =
                        initialCompanyId ||
                        data?.salary_structure?.company ||
                        data?.company ||
                        (companies.length === 1 ? companies[0]?.id : '');
                    if (detectedCompanyId) {
                        setSelectedCompanyId(String(detectedCompanyId));
                    }
                })
                .catch((err) => {
                    console.error('Failed to load current salary:', err);
                    showToast(err.message || 'Failed to fetch current salary details', 'warning');
                })
                .finally(() => {
                    setLoadingCurrentSalary(false);
                });
        }
    }, [show, initialCompanyId, companies]);

    // Live Calculation of Increment & Final Salary
    const calculation = useMemo(() => {
        const base = parseFloat(
            currentSalaryData?.base_salary ??
            currentSalaryData?.salary_structure?.base_salary ??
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

    // Cascading dropdown configuration using shared dropdown configs
    const dropdownConfig = useMemo(
        () => ({
            company: {
                value: selectedCompanyId,
                queryParamKey: 'company_id',
            },
            designation: {
                ...DESIGNATION_DROPDOWN_CONFIG,
                label: 'Proposed Designation',
                value: formData.final_designation,
                dependsOn: 'company',
            },
            salary_structure: {
                ...SALARY_STRUCTURE_DROPDOWN_CONFIG,
                label: 'Proposed Salary Structure',
                value: formData.final_salary_structure,
                dependsOn: 'company',
            },
            location: {
                ...LOCATION_DROPDOWN_CONFIG,
                label: 'Proposed Working Location',
                value: formData.final_working_location,
                dependsOn: 'company',
            },
            department: {
                ...DEPARTMENT_DROPDOWN_CONFIG,
                label: 'Proposed Department',
                value: formData.final_department,
                dependsOn: 'company',
            },
        }),
        [
            selectedCompanyId,
            formData.final_designation,
            formData.final_salary_structure,
            formData.final_working_location,
            formData.final_department,
        ]
    );

    const { fields } = useDependencyDropdowns(
        employeeSalaryIncrementRequestApi.getUtils,
        dropdownConfig,
        { syncUrl: false }
    );

    const designationField = fields.find((f) => f.apiKey === 'designation');
    const salaryStructureField = fields.find((f) => f.apiKey === 'salary_structure');
    const locationField = fields.find((f) => f.apiKey === 'location');
    const departmentField = fields.find((f) => f.apiKey === 'department');

    // Validation
    const validate = () => {
        if (!formData.increment_percentage || isNaN(formData.increment_percentage) || Number(formData.increment_percentage) < 0) {
            showToast('Please enter a valid increment percentage (>= 0)', 'warning');
            return false;
        }
        if (!formData.effective_from) {
            showToast('Please select an effective start date', 'warning');
            return false;
        }
        if (!formData.final_designation) {
            showToast('Please select a proposed designation', 'warning');
            return false;
        }
        if (!formData.final_salary_structure) {
            showToast('Please select a proposed salary structure', 'warning');
            return false;
        }
        if (!formData.final_working_location) {
            showToast('Please select a proposed working location', 'warning');
            return false;
        }
        if (!formData.final_department) {
            showToast('Please select a proposed department', 'warning');
            return false;
        }
        return true;
    };

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (!validate()) return;

        onSubmit({
            increment_percentage: String(parseFloat(formData.increment_percentage).toFixed(2)),
            final_designation: Number(formData.final_designation),
            final_salary_structure: Number(formData.final_salary_structure),
            final_working_location: Number(formData.final_working_location),
            final_department: Number(formData.final_department),
            effective_from: formData.effective_from,
            remarks: formData.remarks || '',
        });
    };

    const employee = currentSalaryData?.employee;
    const structure = currentSalaryData?.salary_structure;

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="New Salary Increment Request"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Submit Request"
            submitting={submitting}
            submitDisabled={submitting || loadingCurrentSalary}
        >
            <Row className="g-3">
                {/* 1. Current Employee Profile & Salary Overview Card */}
                <Col md={12}>
                    <div className="p-3 border rounded-2 bg-light-subtle">
                        {loadingCurrentSalary ? (
                            <div className="text-center py-2 text-muted fs-12">
                                <Spinner size="sm" animation="border" className="me-2 text-primary" />
                                Loading current salary information...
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
                                                {employee?.full_name || currentSalaryData?.employee_full_name || 'My Profile'}
                                            </span>
                                            <span className="text-muted fs-11 font-monospace">
                                                ID: {employee?.employee_id || '—'}
                                            </span>
                                        </div>
                                    </div>
                                    <Badge
                                        bg={employee?.employee_status === 'Active' ? 'success-subtle' : 'secondary-subtle'}
                                        className={
                                            employee?.employee_status === 'Active'
                                                 ? 'text-success border border-success-subtle'
                                                : 'text-muted'
                                        }
                                    >
                                        {employee?.employee_status || 'Active'}
                                    </Badge>
                                </div>

                                <Row className="g-2 fs-12">
                                    <Col sm={6}>
                                        <span className="text-muted d-block">Current Salary Structure:</span>
                                        <span className="fw-medium text-dark">
                                            {structure?.structure_name || currentSalaryData?.structure_name || '—'}
                                        </span>
                                    </Col>
                                    <Col sm={6}>
                                        <span className="text-muted d-block">Current Base Salary:</span>
                                        <span className="fw-semibold text-primary font-monospace">
                                            {formatCurrency(calculation.baseSalary)}
                                        </span>
                                    </Col>
                                </Row>
                            </div>
                        ) : (
                            <div className="text-muted fs-12">
                                Current salary profile could not be loaded. You may still proceed with submitting the request.
                            </div>
                        )}
                    </div>
                </Col>

                {/* 2. Increment Percentage Input */}
                <Col md={6}>
                    <Form.Group>
                        <Form.Label className="fw-semibold fs-12">
                            Increment Percentage (%) <span className="text-danger">*</span>
                        </Form.Label>
                        <div className="input-group">
                            <Form.Control
                                type="number"
                                step="0.01"
                                min="0"
                                max="100"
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
                            <span className="input-group-text">%</span>
                        </div>
                    </Form.Group>
                </Col>

                {/* 3. Effective From */}
                <Col md={6}>
                    <Form.Group>
                        <Form.Label className="fw-semibold fs-12">
                            Effective From <span className="text-danger">*</span>
                        </Form.Label>
                        <UniversalDatePicker
                            name="effective_from"
                            value={formData.effective_from}
                            min="today"
                            onChange={(e) => {
                                const val = e?.target ? e.target.value : e;
                                setFormData((prev) => ({
                                    ...prev,
                                    effective_from: val,
                                }));
                            }}
                            required
                        />
                    </Form.Group>
                </Col>

                {/* 4. Live Salary Increment Preview Card */}
                {calculation.isValidPct && calculation.baseSalary > 0 && (
                    <Col md={12}>
                        <div className="p-2 px-3 border border-success-subtle rounded-2 bg-success-subtle bg-opacity-25 d-flex align-items-center justify-content-between flex-wrap gap-2">
                            <div className="d-flex align-items-center gap-2">
                                <IconifyIcon icon="solar:calculator-minimalistic-broken" className="text-success fs-20" />
                                <span className="fs-12 text-dark">
                                    Projected Increment: <strong>+{formatCurrency(calculation.incrementAmount)}</strong>
                                </span>
                            </div>
                            <div className="fs-13">
                                Projected Final Salary:{' '}
                                <strong className="text-success font-monospace fs-14">
                                    {formatCurrency(calculation.finalSalary)}
                                </strong>
                            </div>
                        </div>
                    </Col>
                )}

                {/* 5. Proposed Designation & Salary Structure */}
                <Col md={6}>
                    <UniversalSearchableDropdown
                        label="Proposed Designation"
                        required
                        options={designationField?.options || []}
                        fetchOptions={designationField?.fetchOptions}
                        value={formData.final_designation}
                        onChange={(e) => {
                            const val = e?.target ? e.target.value : e;
                            setFormData((prev) => ({ ...prev, final_designation: val }));
                        }}
                        placeholder="Search & select designation..."
                        showIcon={false}
                        disabled={designationField?.disabled || !selectedCompanyId}
                        hasMore={designationField?.hasMore}
                        nextUrl={designationField?.nextUrl}
                    />
                </Col>
                <Col md={6}>
                    <UniversalSearchableDropdown
                        label="Proposed Salary Structure"
                        required
                        options={salaryStructureField?.options || []}
                        fetchOptions={salaryStructureField?.fetchOptions}
                        value={formData.final_salary_structure}
                        onChange={(e) => {
                            const val = e?.target ? e.target.value : e;
                            setFormData((prev) => ({ ...prev, final_salary_structure: val }));
                        }}
                        placeholder="Search & select structure..."
                        showIcon={false}
                        disabled={salaryStructureField?.disabled || !selectedCompanyId}
                        hasMore={salaryStructureField?.hasMore}
                        nextUrl={salaryStructureField?.nextUrl}
                    />
                </Col>

                {/* 6. Proposed Location & Department */}
                <Col md={6}>
                    <UniversalSearchableDropdown
                        label="Proposed Working Location"
                        required
                        options={locationField?.options || []}
                        fetchOptions={locationField?.fetchOptions}
                        value={formData.final_working_location}
                        onChange={(e) => {
                            const val = e?.target ? e.target.value : e;
                            setFormData((prev) => ({
                                ...prev,
                                final_working_location: val,
                                final_department: '', // Clear department selection when location changes
                            }));
                        }}
                        placeholder="Search & select location..."
                        showIcon={false}
                        disabled={locationField?.disabled || !selectedCompanyId}
                        hasMore={locationField?.hasMore}
                        nextUrl={locationField?.nextUrl}
                    />
                </Col>
                <Col md={6}>
                    <UniversalSearchableDropdown
                        label="Proposed Department"
                        required
                        options={departmentField?.options || []}
                        fetchOptions={departmentField?.fetchOptions}
                        value={formData.final_department}
                        onChange={(e) => {
                            const val = e?.target ? e.target.value : e;
                            setFormData((prev) => ({ ...prev, final_department: val }));
                        }}
                        placeholder="Search & select department..."
                        showIcon={false}
                        disabled={departmentField?.disabled || !selectedCompanyId}
                        hasMore={departmentField?.hasMore}
                        nextUrl={departmentField?.nextUrl}
                    />
                </Col>

                {/* 7. Remarks */}
                <Col md={12}>
                    <Form.Group>
                        <Form.Label className="fw-semibold fs-12">Remarks / Rationale</Form.Label>
                        <Form.Control
                            as="textarea"
                            rows={3}
                            placeholder="Provide any justification or notes regarding this increment request..."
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

export default React.memo(CreateSalaryIncrementRequestModal);
