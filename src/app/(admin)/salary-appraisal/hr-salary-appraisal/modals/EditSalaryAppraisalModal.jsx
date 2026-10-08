'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Row, Col, Form, Card } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import {
    DESIGNATION_DROPDOWN_CONFIG,
    SALARY_STRUCTURE_DROPDOWN_CONFIG,
    LOCATION_DROPDOWN_CONFIG,
    DEPARTMENT_DROPDOWN_CONFIG,
} from '../utils/dropdownConfigs';
import { hrSalaryAppraisalApi } from '../utils/hrSalaryAppraisalApi';

const formatCurrency = (amount) => {
    if (amount === undefined || amount === null || amount === '') return '—';
    const num = Number(amount);
    if (isNaN(num)) return amount;
    return `৳${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

const getTodayDateString = () => {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const EditSalaryAppraisalModal = ({
    show,
    onHide,
    onSubmit,
    record,
    submitting = false,
}) => {
    const todayStr = useMemo(() => getTodayDateString(), []);
    const companyId = record?.company_details?.id || record?.company?.id || record?.company || '';

    // Form fields
    const [appraisalType, setAppraisalType] = useState('increment');
    const [finalAmount, setFinalAmount] = useState('');
    const [changeBy, setChangeBy] = useState('');
    const [finalDesignation, setFinalDesignation] = useState('');
    const [finalSalaryStructure, setFinalSalaryStructure] = useState('');
    const [finalWorkingLocation, setFinalWorkingLocation] = useState('');
    const [finalDepartment, setFinalDepartment] = useState('');
    const [effectiveFrom, setEffectiveFrom] = useState('');
    const [exclude, setExclude] = useState(false);

    // Initial label / option states for UniversalSearchableDropdown
    const [initialDesignation, setInitialDesignation] = useState(null);
    const [initialSalaryStructure, setInitialSalaryStructure] = useState(null);
    const [initialLocation, setInitialLocation] = useState(null);
    const [initialDepartment, setInitialDepartment] = useState(null);

    // Populate when record changes
    useEffect(() => {
        if (show && record) {
            setAppraisalType(record.appraisal_type || 'increment');
            const initialFinal = record.final_salary ?? record.projected_salary ?? '';
            setFinalAmount(initialFinal ? String(parseFloat(initialFinal)) : '');
            setChangeBy(record.change_by ? String(parseFloat(record.change_by)) : '');
            setEffectiveFrom(record.effective_from || '');
            setExclude(Boolean(record.is_skipped_from_policy ?? record.exclude));

            // Designation
            const des = record.final_designation_details || record.current_designation_details;
            if (des?.id) {
                setFinalDesignation(String(des.id));
                setInitialDesignation({
                    value: String(des.id),
                    label: des.title || `Designation #${des.id}`,
                });
            } else {
                setFinalDesignation('');
                setInitialDesignation(null);
            }

            // Salary Structure
            const sal = record.final_salary_structure_details || record.current_salary_structure_details;
            if (sal?.id) {
                setFinalSalaryStructure(String(sal.id));
                setInitialSalaryStructure({
                    value: String(sal.id),
                    label: sal.structure_name || `Structure #${sal.id}`,
                });
            } else {
                setFinalSalaryStructure('');
                setInitialSalaryStructure(null);
            }

            // Location
            const loc = record.final_working_location_details || record.current_working_location_details;
            if (loc?.id) {
                setFinalWorkingLocation(String(loc.id));
                setInitialLocation({
                    value: String(loc.id),
                    label: loc.name || `Location #${loc.id}`,
                });
            } else {
                setFinalWorkingLocation('');
                setInitialLocation(null);
            }

            // Department
            const dept = record.final_department_details || record.current_department_details;
            if (dept?.id) {
                setFinalDepartment(String(dept.id));
                setInitialDepartment({
                    value: String(dept.id),
                    label: dept.name || `Department #${dept.id}`,
                });
            } else {
                setFinalDepartment('');
                setInitialDepartment(null);
            }
        }
    }, [show, record]);

    // Cascading dropdown configuration via useDependencyDropdowns
    const dropdownConfig = useMemo(
        () => ({
            company: {
                value: companyId,
                queryParamKey: 'company_id',
            },
            designation: {
                ...DESIGNATION_DROPDOWN_CONFIG,
                label: 'Final Designation',
                value: finalDesignation,
                dependsOn: 'company',
            },
            salary_structure: {
                ...SALARY_STRUCTURE_DROPDOWN_CONFIG,
                label: 'Final Salary Structure',
                value: finalSalaryStructure,
                dependsOn: 'company',
            },
            location: {
                ...LOCATION_DROPDOWN_CONFIG,
                label: 'Final Working Location',
                value: finalWorkingLocation,
                dependsOn: 'company',
                queryParamKey: 'location_id',
            },
            department: {
                ...DEPARTMENT_DROPDOWN_CONFIG,
                label: 'Final Department',
                value: finalDepartment,
                dependsOn: 'company',
                optionalDependsOn: 'location',
                queryParamKey: 'department_id',
            },
        }),
        [
            companyId,
            finalDesignation,
            finalSalaryStructure,
            finalWorkingLocation,
            finalDepartment,
        ]
    );

    const { fields } = useDependencyDropdowns(
        hrSalaryAppraisalApi.getUtils,
        dropdownConfig,
        { syncUrl: false }
    );

    const designationField = fields.find((f) => f.apiKey === 'designation');
    const salaryStructureField = fields.find((f) => f.apiKey === 'salary_structure');
    const locationField = fields.find((f) => f.apiKey === 'location');
    const departmentField = fields.find((f) => f.apiKey === 'department');

    const currentBaseSalary = useMemo(() => {
        return Number(record?.current_salary || 0);
    }, [record?.current_salary]);

    // Calculate change percentage from final amount
    const calculatePercentage = useCallback((amountVal, typeVal, baseSalary) => {
        const parsedFinal = parseFloat(amountVal);
        const base = Number(baseSalary || 0);
        if (!base || isNaN(parsedFinal) || parsedFinal <= 0) {
            return '';
        }

        if (typeVal === 'increment') {
            if (parsedFinal > base) {
                const pct = ((parsedFinal - base) / base) * 100;
                return pct.toFixed(2);
            }
            return '';
        } else if (typeVal === 'decrement') {
            if (parsedFinal < base && parsedFinal > 0) {
                const pct = ((base - parsedFinal) / base) * 100;
                return pct.toFixed(2);
            }
            return '';
        }
        return '';
    }, []);

    // Sync changeBy percentage whenever finalAmount, appraisalType, or currentBaseSalary changes
    useEffect(() => {
        if (!finalAmount) {
            setChangeBy('');
            return;
        }
        const pct = calculatePercentage(finalAmount, appraisalType, currentBaseSalary);
        setChangeBy(pct);
    }, [finalAmount, appraisalType, currentBaseSalary, calculatePercentage]);

    // Validation error text for final amount
    const finalAmountError = useMemo(() => {
        if (!finalAmount || !currentBaseSalary) return '';
        const parsed = parseFloat(finalAmount);
        if (isNaN(parsed) || parsed <= 0) {
            return 'Please enter a valid final amount greater than 0.';
        }
        if (appraisalType === 'increment' && parsed <= currentBaseSalary) {
            return `Final amount must be greater than current salary (${formatCurrency(currentBaseSalary)}) for an increment.`;
        }
        if (appraisalType === 'decrement' && parsed >= currentBaseSalary) {
            return `Final amount must be less than current salary (${formatCurrency(currentBaseSalary)}) for a decrement.`;
        }
        return '';
    }, [finalAmount, currentBaseSalary, appraisalType]);

    // Live calculation of projected final salary
    const calculation = useMemo(() => {
        const currentSalary = currentBaseSalary;
        const parsedFinal = parseFloat(finalAmount || 0);
        const percent = parseFloat(changeBy || 0);

        if (!currentSalary || isNaN(parsedFinal) || parsedFinal <= 0 || !percent || percent <= 0) {
            return { currentSalary, deltaAmount: 0, finalSalary: currentSalary };
        }

        const deltaAmount = Math.abs(parsedFinal - currentSalary);
        const finalSalary = parsedFinal;

        return { currentSalary, deltaAmount, finalSalary };
    }, [currentBaseSalary, finalAmount, changeBy]);

    const appraisalTypeOptionsList = [
        { value: 'increment', label: 'Increment' },
        { value: 'decrement', label: 'Decrement' },
    ];

    const isFormValid =
        Boolean(appraisalType) &&
        Boolean(finalAmount) &&
        !finalAmountError &&
        Boolean(changeBy) &&
        parseFloat(changeBy) > 0 &&
        Boolean(finalDesignation) &&
        Boolean(finalSalaryStructure) &&
        Boolean(finalWorkingLocation) &&
        Boolean(finalDepartment) &&
        Boolean(effectiveFrom);

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (!isFormValid || submitting) return;

        // Normalize date to YYYY-MM-DD format
        const normalizeDate = (val) => {
            if (!val) return null;
            if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val)) return val;
            const parsed = new Date(val);
            if (!isNaN(parsed.getTime())) {
                const pad = (n) => String(n).padStart(2, '0');
                return `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())}`;
            }
            return val;
        };

        const payload = {
            appraisal_type: appraisalType,
            change_by: String(parseFloat(changeBy).toFixed(2)),
            final_designation: Number(finalDesignation),
            final_salary_structure: Number(finalSalaryStructure),
            final_working_location: Number(finalWorkingLocation),
            final_department: Number(finalDepartment),
            effective_from: normalizeDate(effectiveFrom),
            exclude: Boolean(exclude),
        };

        onSubmit(payload);
    };

    const emp = record?.employee_details || {};

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title={`Edit Salary Appraisal: ${emp.employee_full_name || emp.employee_id || ''}`}
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Save Changes"
            submitting={submitting}
            submitDisabled={!isFormValid || submitting}
        >
            <Form onSubmit={handleSubmit}>
                <Row className="g-3">
                    {/* 1. Read-Only Employee & Current Info Card */}
                    <Col md={12}>
                        <Card className="border border-primary-subtle bg-light mb-0 shadow-none">
                            <Card.Body className="p-3">
                                <div className="d-flex justify-content-between align-items-center mb-2">
                                    <div className="d-flex align-items-center gap-2">
                                        <IconifyIcon icon="solar:user-bold" className="text-primary fs-16" />
                                        <span className="fw-semibold text-dark fs-13">
                                            {emp.employee_full_name || 'Employee'}
                                        </span>
                                        <span className="text-muted fs-12 font-monospace">
                                            ({emp.employee_id || '—'})
                                        </span>
                                    </div>
                                    <span className="badge bg-secondary-subtle text-secondary fw-medium px-2 py-1">
                                        {record?.company_details?.name || 'Company'}
                                    </span>
                                </div>
                                <Row className="g-2 text-muted fs-12">
                                    <Col sm={6}>
                                        <span>Current Salary: </span>
                                        <strong className="text-dark font-monospace fs-13">
                                            {formatCurrency(record?.current_salary)}
                                        </strong>
                                    </Col>
                                    <Col sm={6}>
                                        <span>Department: </span>
                                        <span className="text-dark">
                                            {emp.employee_department_name || '—'}
                                        </span>
                                    </Col>
                                </Row>
                            </Card.Body>
                        </Card>
                    </Col>

                    {/* 2. Appraisal Type, Final Amount & Change Percentage */}
                    <Col md={4}>
                        <UniversalSearchableDropdown
                            label="Appraisal Type"
                            required
                            options={appraisalTypeOptionsList}
                            value={appraisalType}
                            onChange={(e) => setAppraisalType(e.target.value)}
                            placeholder="Select Type..."
                            disabled={submitting}
                            showIcon={false}
                        />
                    </Col>

                    <Col md={4}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-medium">
                                Final Amount (৳) <span className="text-danger">*</span>
                            </Form.Label>
                            <Form.Control
                                type="number"
                                step="0.01"
                                min="0.01"
                                value={finalAmount}
                                onChange={(e) => setFinalAmount(e.target.value)}
                                placeholder={
                                    currentBaseSalary > 0
                                        ? `e.g. ${appraisalType === 'increment' ? currentBaseSalary + 5000 : Math.max(0, currentBaseSalary - 2000)}`
                                        : 'Enter final amount'
                                }
                                disabled={submitting}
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

                    <Col md={4}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-medium">
                                Change By (%) <span className="text-danger">*</span>
                            </Form.Label>
                            <Form.Control
                                type="text"
                                value={changeBy ? `${changeBy}%` : ''}
                                placeholder="0.00%"
                                disabled
                                className="bg-light font-monospace fw-semibold"
                            />
                            <Form.Text className="text-muted fs-11">
                                Calculated automatically from final amount
                            </Form.Text>
                        </Form.Group>
                    </Col>

                    {/* 3. Live Salary Projection Box */}
                    {calculation.currentSalary > 0 && parseFloat(changeBy) > 0 && (
                        <Col md={12}>
                            <div className="p-3 bg-light rounded border d-flex flex-wrap align-items-center justify-content-between gap-2">
                                <div>
                                    <span className="text-muted fs-12 d-block">Current Salary</span>
                                    <span className="fs-14 fw-medium text-dark font-monospace">
                                        {formatCurrency(calculation.currentSalary)}
                                    </span>
                                </div>
                                <div className="text-center">
                                    <span className="text-muted fs-12 d-block">Adjustment</span>
                                    <span
                                        className={`badge ${
                                            appraisalType === 'increment'
                                                ? 'bg-success-subtle text-success'
                                                : 'bg-danger-subtle text-danger'
                                        } fs-12 font-monospace`}
                                    >
                                        {appraisalType === 'increment' ? '+' : '-'}
                                        {formatCurrency(calculation.deltaAmount)} ({parseFloat(changeBy).toFixed(2)}%)
                                    </span>
                                </div>
                                <div className="text-end">
                                    <span className="text-muted fs-12 d-block">Adjusted Final Salary</span>
                                    <span className="fs-15 fw-bold text-primary font-monospace">
                                        {formatCurrency(calculation.finalSalary)}
                                    </span>
                                </div>
                            </div>
                        </Col>
                    )}

                    {/* 4. Final Placement Details */}
                    <Col md={6}>
                        {designationField && (
                            <UniversalSearchableDropdown
                                label="Final Designation"
                                required
                                options={designationField.options}
                                fetchOptions={designationField.fetchOptions}
                                value={finalDesignation}
                                initialOption={initialDesignation}
                                onChange={(e) => {
                                    const val = e?.target?.value ?? e;
                                    setFinalDesignation(val);
                                    setInitialDesignation(null);
                                }}
                                placeholder="Select Designation..."
                                disabled={designationField.disabled || submitting}
                                hasMore={designationField.hasMore}
                                nextUrl={designationField.nextUrl}
                                key={`des-${companyId}`}
                            />
                        )}
                    </Col>

                    <Col md={6}>
                        {salaryStructureField && (
                            <UniversalSearchableDropdown
                                label="Final Salary Structure"
                                required
                                options={salaryStructureField.options}
                                fetchOptions={salaryStructureField.fetchOptions}
                                value={finalSalaryStructure}
                                initialOption={initialSalaryStructure}
                                onChange={(e) => {
                                    const val = e?.target?.value ?? e;
                                    setFinalSalaryStructure(val);
                                    setInitialSalaryStructure(null);
                                }}
                                placeholder="Select Salary Structure..."
                                disabled={salaryStructureField.disabled || submitting}
                                hasMore={salaryStructureField.hasMore}
                                nextUrl={salaryStructureField.nextUrl}
                                key={`sal-${companyId}`}
                            />
                        )}
                    </Col>

                    <Col md={6}>
                        {locationField && (
                            <UniversalSearchableDropdown
                                label="Final Working Location"
                                required
                                options={locationField.options}
                                fetchOptions={locationField.fetchOptions}
                                value={finalWorkingLocation}
                                initialOption={initialLocation}
                                onChange={(e) => {
                                    const val = e?.target?.value ?? e;
                                    setFinalWorkingLocation(val);
                                    setFinalDepartment('');
                                    setInitialLocation(null);
                                    setInitialDepartment(null);
                                }}
                                placeholder="Select Working Location..."
                                disabled={locationField.disabled || submitting}
                                hasMore={locationField.hasMore}
                                nextUrl={locationField.nextUrl}
                                key={`loc-${companyId}`}
                            />
                        )}
                    </Col>

                    <Col md={6}>
                        {departmentField && (
                            <UniversalSearchableDropdown
                                label="Final Department"
                                required
                                options={departmentField.options}
                                fetchOptions={departmentField.fetchOptions}
                                value={finalDepartment}
                                initialOption={initialDepartment}
                                onChange={(e) => {
                                    const val = e?.target?.value ?? e;
                                    setFinalDepartment(val);
                                    setInitialDepartment(null);
                                }}
                                placeholder="Select Department..."
                                disabled={departmentField.disabled || submitting}
                                hasMore={departmentField.hasMore}
                                nextUrl={departmentField.nextUrl}
                                key={`dept-${companyId}-${finalWorkingLocation}`}
                            />
                        )}
                    </Col>

                    {/* 5. Effective Date */}
                    <Col md={6}>
                        <UniversalDatePicker
                            label="Effective From"
                            required
                            min={todayStr}
                            value={effectiveFrom}
                            onChange={(e) => {
                                const val = e?.target ? e.target.value : e;
                                setEffectiveFrom(val || '');
                            }}
                            disabled={submitting}
                            placeholder="YYYY-MM-DD"
                        />
                    </Col>

                    {/* 6. Exclusion Flag */}
                    <Col md={12}>
                        <Form.Check
                            type="checkbox"
                            id="edit-exclude-from-policy"
                            label="Exclude from Salary Appraisal Policy"
                            checked={exclude}
                            onChange={(e) => setExclude(e.target.checked)}
                            disabled={submitting}
                            className="fs-13"
                        />
                        <Form.Text className="text-muted fs-12 ms-4 d-block">
                            When checked, this appraisal record will skip standard company appraisal eligibility checks.
                        </Form.Text>
                    </Col>
                </Row>
            </Form>
        </AppModal>
    );
};

export default EditSalaryAppraisalModal;
