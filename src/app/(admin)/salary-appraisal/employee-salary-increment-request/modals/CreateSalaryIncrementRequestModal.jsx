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
    final_amount: '',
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

    const baseSalary = useMemo(() => {
        return parseFloat(
            currentSalaryData?.custom_base_salary ??
            currentSalaryData?.base_salary ??
            currentSalaryData?.salary_structure?.base_salary ??
            0
        );
    }, [currentSalaryData]);

    const handleFinalAmountChange = (val) => {
        const parsed = parseFloat(val);
        const base = baseSalary;
        let pct = '';
        if (base > 0 && !isNaN(parsed) && parsed > base) {
            pct = (((parsed - base) / base) * 100).toFixed(2);
        }
        setFormData((prev) => ({
            ...prev,
            final_amount: val,
            increment_percentage: pct,
        }));
    };

    const finalAmountError = useMemo(() => {
        if (!formData.final_amount) return '';
        const parsed = parseFloat(formData.final_amount);
        if (isNaN(parsed) || parsed <= 0) {
            return 'Please enter a valid final amount greater than 0.';
        }
        if (baseSalary > 0 && parsed <= baseSalary) {
            return `Final amount must be greater than current base salary (${formatCurrency(baseSalary)}) for an increment.`;
        }
        return '';
    }, [formData.final_amount, baseSalary]);

    // Live Calculation of Increment & Final Salary
    const calculation = useMemo(() => {
        const base = baseSalary;
        const parsedFinal = parseFloat(formData.final_amount);
        const pct = parseFloat(formData.increment_percentage);

        if (isNaN(parsedFinal) || parsedFinal <= base || isNaN(pct) || pct <= 0 || base <= 0) {
            return {
                baseSalary: base,
                incrementAmount: 0,
                finalSalary: base,
                isValidPct: false,
            };
        }

        const incAmount = parsedFinal - base;
        return {
            baseSalary: base,
            incrementAmount: incAmount,
            finalSalary: parsedFinal,
            isValidPct: true,
        };
    }, [baseSalary, formData.final_amount, formData.increment_percentage]);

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
                queryParamKey: 'location_id',
            },
            department: {
                ...DEPARTMENT_DROPDOWN_CONFIG,
                label: 'Proposed Department',
                value: formData.final_department,
                dependsOn: 'company',
                optionalDependsOn: 'location',
                queryParamKey: 'department_id',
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
        if (!formData.final_amount || parseFloat(formData.final_amount) <= 0) {
            showToast('Please enter a valid final amount', 'warning');
            return false;
        }
        if (baseSalary > 0 && parseFloat(formData.final_amount) <= baseSalary) {
            showToast(`Final amount must be greater than current base salary (${formatCurrency(baseSalary)})`, 'warning');
            return false;
        }
        if (!formData.increment_percentage || isNaN(formData.increment_percentage) || Number(formData.increment_percentage) <= 0) {
            showToast('Please enter a final amount that results in an increment', 'warning');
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
                                        <IconifyIcon icon="solar:user-circle-bold" className="text-primary fs-22" />
                                        <div>
                                            <span className="fw-semibold text-dark fs-14 d-block">
                                                {employee?.full_name || currentSalaryData?.employee_name || 'My Profile'}
                                            </span>
                                            <span className="text-muted fs-11 font-monospace">
                                                ID: {employee?.employee_id || currentSalaryData?.employee_id || '—'}
                                            </span>
                                        </div>
                                    </div>
                                    <Badge
                                        bg="light"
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
                                            {formatCurrency(baseSalary)}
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

                {/* 2. Final Amount & Increment Percentage Inputs */}
                <Col md={6}>
                    <Form.Group>
                        <Form.Label className="fw-semibold fs-12">
                            Final Amount (৳) <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                            type="number"
                            step="0.01"
                            min="0.01"
                            placeholder={
                                baseSalary > 0
                                    ? `e.g. ${baseSalary + 1000}`
                                    : 'Enter final amount'
                            }
                            value={formData.final_amount}
                            onChange={(e) => handleFinalAmountChange(e.target.value)}
                            disabled={loadingCurrentSalary || submitting}
                            required
                            isInvalid={Boolean(finalAmountError)}
                        />
                        {finalAmountError && (
                            <Form.Control.Feedback type="invalid" className="fs-12">
                                {finalAmountError}
                            </Form.Control.Feedback>
                        )}
                    </Form.Group>
                </Col>

                <Col md={6}>
                    <Form.Group>
                        <Form.Label className="fw-semibold fs-12">
                            Increment Percentage (%) <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                            type="text"
                            value={formData.increment_percentage ? `${formData.increment_percentage}%` : ''}
                            placeholder="0.00%"
                            disabled
                            className="bg-light font-monospace fw-semibold"
                        />
                        <Form.Text className="text-muted fs-11">
                            Calculated automatically from final amount
                        </Form.Text>
                    </Form.Group>
                </Col>

                {/* 3. Live Salary Increment Preview Card */}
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

                {/* 4. Proposed Designation & Salary Structure */}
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

                {/* 5. Proposed Location & Department */}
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

                {/* 6. Effective From */}
                <Col md={12}>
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
