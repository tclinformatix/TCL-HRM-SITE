'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Row, Col, Form, Card, Spinner, Alert } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { hrSalaryAppraisalApi } from '../utils/hrSalaryAppraisalApi';
import {
    DEFAULT_ACTION_TYPE,
    ACTION_TYPE_OPTIONS,
    isDesignationAction,
} from '../utils/actionTypes';

const formatCurrency = (amount) => {
    if (amount === undefined || amount === null || amount === '') return '—';
    const num = Number(amount);
    if (isNaN(num)) return amount;
    return `৳${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

const CreateSalaryAppraisalModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    actionTypeOptions = ACTION_TYPE_OPTIONS,
    submitting = false,
}) => {
    // Form fields
    const [selectedCompany, setSelectedCompany] = useState(preselectedCompany || '');
    const [employeeId, setEmployeeId] = useState('');
    const [selectedEmployeeObj, setSelectedEmployeeObj] = useState(null);
    const [actionType, setActionType] = useState(DEFAULT_ACTION_TYPE);
    const [finalSalaryInput, setFinalSalaryInput] = useState('');
    const [finalDesignation, setFinalDesignation] = useState('');
    const [finalSalaryStructure, setFinalSalaryStructure] = useState('');
    const [finalWorkingLocation, setFinalWorkingLocation] = useState('');
    const [finalDepartment, setFinalDepartment] = useState('');
    const [effectiveFrom, setEffectiveFrom] = useState('');
    const [effectiveTo, setEffectiveTo] = useState('');
    const [exclude, setExclude] = useState(false);

    // Current salary loading & data
    const [currentSalaryData, setCurrentSalaryData] = useState(null);
    const [loadingCurrentSalary, setLoadingCurrentSalary] = useState(false);
    const [salaryFetchError, setSalaryFetchError] = useState('');

    // Initial label / option states so prefilled dropdowns show a label before their options load
    const [initialDesignation, setInitialDesignation] = useState(null);
    const [initialSalaryStructure, setInitialSalaryStructure] = useState(null);
    const [initialLocation, setInitialLocation] = useState(null);
    const [initialDepartment, setInitialDepartment] = useState(null);

    // Employee whose current salary was requested last; older responses are ignored
    const latestEmpRef = useRef('');

    // Default the final placement fields to the employee's current placement (or clear them)
    const applyPlacement = useCallback((placement) => {
        const toOption = (obj, labelKey, fallback) =>
            obj?.id ? { value: String(obj.id), label: obj[labelKey] || `${fallback} #${obj.id}` } : null;

        const des = toOption(placement?.designation, 'title', 'Designation');
        const sal = toOption(placement?.salary_structure, 'structure_name', 'Structure');
        const loc = toOption(placement?.working_location, 'name', 'Location');
        const dept = toOption(placement?.department, 'name', 'Department');

        setFinalDesignation(des?.value || '');
        setInitialDesignation(des);
        setFinalSalaryStructure(sal?.value || '');
        setInitialSalaryStructure(sal);
        setFinalWorkingLocation(loc?.value || '');
        setInitialLocation(loc);
        setFinalDepartment(dept?.value || '');
        setInitialDepartment(dept);
    }, []);

    // Reset when modal opens/closes
    useEffect(() => {
        if (show) {
            setSelectedCompany(preselectedCompany || (companies[0]?.id ? String(companies[0].id) : ''));
            setEmployeeId('');
            setSelectedEmployeeObj(null);
            setActionType(DEFAULT_ACTION_TYPE);
            setFinalSalaryInput('');
            latestEmpRef.current = '';
            applyPlacement(null);
            setEffectiveFrom('');
            setEffectiveTo('');
            setExclude(false);
            setCurrentSalaryData(null);
            setSalaryFetchError('');
        }
    }, [show, preselectedCompany, companies, applyPlacement]);

    // Fetch employee current salary when employee changes
    const fetchEmployeeCurrentSalary = useCallback(async (empId, compId) => {
        latestEmpRef.current = empId || '';
        if (!empId) {
            setCurrentSalaryData(null);
            setSalaryFetchError('');
            setFinalSalaryInput('');
            applyPlacement(null);
            return;
        }
        setLoadingCurrentSalary(true);
        setSalaryFetchError('');
        try {
            const data = await hrSalaryAppraisalApi.getCurrentSalary({
                employee_id: empId,
                company_id: compId,
            });
            if (latestEmpRef.current !== empId) return;
            setCurrentSalaryData(data);

            // Default the final salary to the current one; HR changes it only when the salary moves
            const current = Number(data?.custom_base_salary || data?.base_salary || data?.salary_structure?.base_salary || 0);
            setFinalSalaryInput(current > 0 ? current.toFixed(2) : '');

            // Default the final placement to the employee's current one
            applyPlacement({
                ...data?.current_placement,
                salary_structure: data?.current_placement?.salary_structure || data?.salary_structure,
            });
        } catch (err) {
            if (latestEmpRef.current !== empId) return;
            console.warn('[CreateSalaryAppraisalModal] Failed to fetch current salary:', err);
            setCurrentSalaryData(null);
            setFinalSalaryInput('');
            applyPlacement(null);
            setSalaryFetchError('Could not load current salary details for this employee.');
        } finally {
            if (latestEmpRef.current === empId) setLoadingCurrentSalary(false);
        }
    }, [applyPlacement]);

    const handleEmployeeChange = (e, option) => {
        const newEmpId = e.target.value;
        setEmployeeId(newEmpId);
        setSelectedEmployeeObj(option?.raw || null);
        fetchEmployeeCurrentSalary(newEmpId, selectedCompany);
    };

    // Derive change percentage from the entered final salary (shown for reference; API keeps final_salary exactly)
    const calculation = useMemo(() => {
        const currentSalary = Number(
            currentSalaryData?.custom_base_salary ||
            currentSalaryData?.base_salary ||
            currentSalaryData?.salary_structure?.base_salary ||
            0
        );
        const finalSalary = parseFloat(finalSalaryInput);

        if (isNaN(finalSalary) || finalSalary < 0) {
            return { currentSalary, finalSalary, deltaAmount: 0, direction: null, percent: 0 };
        }
        if (finalSalary === currentSalary) {
            return { currentSalary, finalSalary, deltaAmount: 0, direction: 'no_change', percent: 0 };
        }
        if (!currentSalary) {
            return { currentSalary, finalSalary, deltaAmount: 0, direction: null, percent: 0 };
        }

        const direction = finalSalary > currentSalary ? 'increment' : 'decrement';
        const deltaAmount = Math.abs(finalSalary - currentSalary);
        const percent = Number(((deltaAmount / currentSalary) * 100).toFixed(2));

        return { currentSalary, finalSalary, deltaAmount, direction, percent };
    }, [currentSalaryData, finalSalaryInput]);

    // Promotion / demotion must move the designation; a salary change must move the salary
    const currentDesignationId = currentSalaryData?.current_placement?.designation?.id
        ? String(currentSalaryData.current_placement.designation.id)
        : '';
    const designationAction = isDesignationAction(actionType);
    const actionLabel = (actionTypeOptions.find((o) => o.value === actionType)?.label || 'Action').toLowerCase();
    const designationUnchanged = Boolean(currentSalaryData) && String(finalDesignation || '') === currentDesignationId;
    const designationError = designationAction && designationUnchanged
        ? `Select a new designation for this ${actionLabel}.`
        : '';
    const salaryError = (() => {
        if (finalSalaryInput === '' || !currentSalaryData) return '';
        if (calculation.direction === null) return 'Enter a valid final salary.';
        if (!designationAction && calculation.direction === 'no_change') {
            return 'Final salary must differ from the current salary for a salary change.';
        }
        return '';
    })();

    // Async option fetchers for UniversalSearchableDropdown
    const fetchEmployeeOptions = useCallback(
        async (search = '', page = 1) => {
            if (!selectedCompany) return { results: [], options: [], hasMore: false };
            const res = await hrSalaryAppraisalApi.getUtils({
                employee: 'true',
                company_id: selectedCompany,
                employee_search: search,
                employees_page: page,
            });
            const list = res?.employees?.results || [];
            const results = list.map((emp) => ({
                value: emp.employee_id,
                label: `${[emp.employee_first_name, emp.employee_middle_name, emp.employee_last_name].filter(Boolean).join(' ')} (${emp.employee_id})${emp.employee_designation__title ? ` - ${emp.employee_designation__title}` : ''}`,
                raw: emp,
            }));
            return {
                results,
                options: results,
                next: res?.employees?.next || null,
                hasMore: Boolean(res?.employees?.next),
            };
        },
        [selectedCompany]
    );

    const fetchDesignationOptions = useCallback(
        async (search = '', page = 1) => {
            if (!selectedCompany) return { results: [], options: [], hasMore: false };
            const res = await hrSalaryAppraisalApi.getUtils({
                designation: 'true',
                company_id: selectedCompany,
                designation_search: search,
                designations_page: page,
            });
            const list = res?.designations?.results || [];
            const results = list.map((d) => ({
                value: String(d.id),
                label: `${d.title}${d.designation_code ? ` (${d.designation_code})` : ''}`,
            }));
            return {
                results,
                options: results,
                next: res?.designations?.next || null,
                hasMore: Boolean(res?.designations?.next),
            };
        },
        [selectedCompany]
    );

    const fetchSalaryStructureOptions = useCallback(
        async (search = '', page = 1) => {
            if (!selectedCompany) return { results: [], options: [], hasMore: false };
            const res = await hrSalaryAppraisalApi.getUtils({
                salary_structure: 'true',
                company_id: selectedCompany,
                salary_structure_search: search,
                salary_structure_page: page,
            });
            const list = res?.salary_structure?.results || [];
            const results = list.map((s) => ({
                value: String(s.id),
                label: `${s.structure_name}${s.base_salary ? ` (Base: ৳${Number(s.base_salary).toLocaleString()})` : ''}${s.hourly_rate ? ` (Hourly: ৳${Number(s.hourly_rate).toLocaleString()})` : ''}`,
            }));
            return {
                results,
                options: results,
                next: res?.salary_structure?.next || null,
                hasMore: Boolean(res?.salary_structure?.next),
            };
        },
        [selectedCompany]
    );

    const fetchLocationOptions = useCallback(
        async (search = '', page = 1) => {
            if (!selectedCompany) return { results: [], options: [], hasMore: false };
            const res = await hrSalaryAppraisalApi.getUtils({
                location: 'true',
                company_id: selectedCompany,
                location_search: search,
                locations_page: page,
            });
            const list = res?.locations?.results || [];
            const results = list.map((l) => ({
                value: String(l.id),
                label: `${l.name}${l.location_code ? ` (${l.location_code})` : ''}`,
            }));
            return {
                results,
                options: results,
                next: res?.locations?.next || null,
                hasMore: Boolean(res?.locations?.next),
            };
        },
        [selectedCompany]
    );

    const fetchDepartmentOptions = useCallback(
        async (search = '', page = 1) => {
            if (!selectedCompany) return { results: [], options: [], hasMore: false };
            const res = await hrSalaryAppraisalApi.getUtils({
                department: 'true',
                company_id: selectedCompany,
                department_search: search,
                departments_page: page,
            });
            let list = res?.departments?.results || [];
            if (finalWorkingLocation) {
                const filtered = list.filter((d) => String(d.location__id) === String(finalWorkingLocation));
                if (filtered.length > 0) list = filtered;
            }
            const results = list.map((d) => ({
                value: String(d.id),
                label: `${d.name}${d.location__name ? ` • ${d.location__name}` : ''}`,
            }));
            return {
                results,
                options: results,
                next: res?.departments?.next || null,
                hasMore: Boolean(res?.departments?.next),
            };
        },
        [selectedCompany, finalWorkingLocation]
    );

    // Validation
    const isFormValid =
        Boolean(employeeId) &&
        Boolean(currentSalaryData) &&
        Boolean(actionType) &&
        finalSalaryInput !== '' &&
        calculation.direction !== null &&
        !salaryError &&
        !designationError &&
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
            employee: employeeId,
            action_type: actionType,
            final_salary: calculation.finalSalary.toFixed(2),
            final_designation: Number(finalDesignation),
            final_salary_structure: Number(finalSalaryStructure),
            final_working_location: Number(finalWorkingLocation),
            final_department: Number(finalDepartment),
            effective_from: normalizeDate(effectiveFrom),
            effective_to: normalizeDate(effectiveTo),
            exclude: Boolean(exclude),
        };

        onSubmit(payload);
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Create Promotion / Appraisal"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Save as Draft"
            submitting={submitting}
            submitDisabled={!isFormValid || submitting}
        >
            <Form onSubmit={handleSubmit}>
                <Row className="g-3">
                    {/* 1. Company Selection */}
                    <Col md={12}>
                        <CompanyFilter
                            options={companies}
                            value={selectedCompany}
                            onChange={(e) => {
                                setSelectedCompany(e.target.value);
                                setEmployeeId('');
                                setSelectedEmployeeObj(null);
                                setCurrentSalaryData(null);
                                setSalaryFetchError('');
                                setLoadingCurrentSalary(false);
                                latestEmpRef.current = '';
                                applyPlacement(null);
                            }}
                            disabled={submitting}
                            required
                        />
                    </Col>

                    {/* 2. Employee Picker */}
                    <Col md={12}>
                        <UniversalSearchableDropdown
                            label="Employee"
                            required
                            fetchOptions={fetchEmployeeOptions}
                            value={employeeId}
                            onChange={handleEmployeeChange}
                            placeholder="Search employee by name or ID..."
                            disabled={!selectedCompany || submitting}
                            key={`emp-${selectedCompany}`}
                        />
                    </Col>

                    {/* 3. Current Salary Info Banner */}
                    {loadingCurrentSalary && (
                        <Col md={12}>
                            <div className="d-flex align-items-center gap-2 p-3 bg-light rounded text-muted fs-13">
                                <Spinner animation="border" size="sm" variant="primary" />
                                <span>Loading current salary details...</span>
                            </div>
                        </Col>
                    )}

                    {salaryFetchError && (
                        <Col md={12}>
                            <Alert variant="warning" className="py-2 fs-12 mb-0">
                                {salaryFetchError}
                            </Alert>
                        </Col>
                    )}

                    {currentSalaryData && !loadingCurrentSalary && (
                        <Col md={12}>
                            <Card className="border border-primary-subtle bg-primary-subtle bg-opacity-10 mb-0 shadow-none">
                                <Card.Body className="p-3">
                                    <div className="d-flex justify-content-between align-items-center mb-2">
                                        <div className="d-flex align-items-center gap-2">
                                            <IconifyIcon icon="solar:user-bold" className="text-primary fs-16" />
                                            <span className="fw-semibold text-dark fs-13">
                                                {currentSalaryData.employee_full_name || selectedEmployeeObj?.employee_first_name || 'Selected Employee'}
                                            </span>
                                            <span className="text-muted fs-12 font-monospace">
                                                ({currentSalaryData.employee?.employee_id || employeeId})
                                            </span>
                                        </div>
                                        <span className="badge bg-primary-subtle text-primary fw-medium px-2 py-1">
                                            {currentSalaryData.structure_name || currentSalaryData.salary_structure?.structure_name || 'Current Structure'}
                                        </span>
                                    </div>
                                    <Row className="g-2 text-muted fs-12">
                                        <Col sm={6}>
                                            <span>Current Base Salary: </span>
                                            <strong className="text-dark font-monospace fs-13">
                                                {formatCurrency(currentSalaryData.custom_base_salary || currentSalaryData.base_salary)}
                                            </strong>
                                        </Col>
                                        <Col sm={6}>
                                            <span>Effective Since: </span>
                                            <span className="text-dark font-monospace">
                                                {currentSalaryData.effective_from || '—'}
                                            </span>
                                        </Col>
                                    </Row>
                                </Card.Body>
                            </Card>
                        </Col>
                    )}

                    {/* 4. Action Type & Final Salary */}
                    <Col md={6}>
                        <UniversalSearchableDropdown
                            label="Action Type"
                            required
                            options={actionTypeOptions}
                            value={actionType}
                            onChange={(e) => setActionType(e.target.value || DEFAULT_ACTION_TYPE)}
                            placeholder="Select Action..."
                            disabled={submitting}
                            showIcon={false}
                        />
                        <Form.Text className="text-muted fs-12">
                            {designationAction
                                ? 'Choose the new designation below. Keep the final salary as it is to leave the salary unchanged.'
                                : 'Only the salary changes. Placement fields stay as they are unless you change them.'}
                        </Form.Text>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-medium">
                                Final Salary (৳) <span className="text-danger">*</span>
                            </Form.Label>
                            <Form.Control
                                type="number"
                                step="0.01"
                                min="0"
                                value={finalSalaryInput}
                                onChange={(e) => setFinalSalaryInput(e.target.value)}
                                placeholder={calculation.currentSalary > 0 ? `Current: ${calculation.currentSalary.toFixed(2)}` : 'e.g. 55000.00'}
                                disabled={!currentSalaryData || submitting}
                                isInvalid={Boolean(salaryError)}
                                required
                            />
                            <Form.Control.Feedback type="invalid">{salaryError}</Form.Control.Feedback>
                        </Form.Group>
                    </Col>

                    {/* 5. Live Salary Projection Box */}
                    {currentSalaryData && calculation.direction && (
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
                                    {calculation.direction === 'no_change' ? (
                                        <span className="badge bg-secondary-subtle text-secondary fs-12">No salary change</span>
                                    ) : (
                                        <span
                                            className={`badge ${
                                                calculation.direction === 'increment'
                                                    ? 'bg-success-subtle text-success'
                                                    : 'bg-danger-subtle text-danger'
                                            } fs-12 font-monospace`}
                                        >
                                            {calculation.direction === 'increment' ? '+' : '-'}
                                            {formatCurrency(calculation.deltaAmount)} ({calculation.percent.toFixed(2)}%)
                                        </span>
                                    )}
                                </div>
                                <div className="text-end">
                                    <span className="text-muted fs-12 d-block">Final Salary</span>
                                    <span className="fs-15 fw-bold text-primary font-monospace">
                                        {formatCurrency(calculation.finalSalary)}
                                    </span>
                                </div>
                            </div>
                        </Col>
                    )}

                    {/* 6. Final Placement Details */}
                    <Col md={6}>
                        <UniversalSearchableDropdown
                            label="Final Designation"
                            required
                            fetchOptions={fetchDesignationOptions}
                            value={finalDesignation}
                            initialOption={initialDesignation}
                            onChange={(e) => setFinalDesignation(e.target.value)}
                            placeholder="Select Designation..."
                            disabled={!selectedCompany || submitting}
                            key={`des-${selectedCompany}`}
                        />
                        {designationError && (
                            <div className="text-danger fs-12 mt-1">{designationError}</div>
                        )}
                    </Col>

                    <Col md={6}>
                        <UniversalSearchableDropdown
                            label="Final Salary Structure"
                            required
                            fetchOptions={fetchSalaryStructureOptions}
                            value={finalSalaryStructure}
                            initialOption={initialSalaryStructure}
                            onChange={(e) => setFinalSalaryStructure(e.target.value)}
                            placeholder="Select Salary Structure..."
                            disabled={!selectedCompany || submitting}
                            key={`sal-${selectedCompany}`}
                        />
                    </Col>

                    <Col md={6}>
                        <UniversalSearchableDropdown
                            label="Final Working Location"
                            required
                            fetchOptions={fetchLocationOptions}
                            value={finalWorkingLocation}
                            initialOption={initialLocation}
                            onChange={(e) => setFinalWorkingLocation(e.target.value)}
                            placeholder="Select Working Location..."
                            disabled={!selectedCompany || submitting}
                            key={`loc-${selectedCompany}`}
                        />
                    </Col>

                    <Col md={6}>
                        <UniversalSearchableDropdown
                            label="Final Department"
                            required
                            fetchOptions={fetchDepartmentOptions}
                            value={finalDepartment}
                            initialOption={initialDepartment}
                            onChange={(e) => setFinalDepartment(e.target.value)}
                            placeholder="Select Department..."
                            disabled={!selectedCompany || submitting}
                            key={`dept-${selectedCompany}-${finalWorkingLocation}`}
                        />
                    </Col>

                    {/* 7. Effective Dates */}
                    <Col md={6}>
                        <UniversalDatePicker
                            label="Effective From"
                            required
                            value={effectiveFrom}
                            onChange={(e) => {
                                const val = e?.target ? e.target.value : e;
                                setEffectiveFrom(val || '');
                            }}
                            disabled={submitting}
                            placeholder="YYYY-MM-DD"
                        />
                    </Col>

                    <Col md={6}>
                        <UniversalDatePicker
                            label="Effective To"
                            min={effectiveFrom || undefined}
                            value={effectiveTo}
                            onChange={(e) => {
                                const val = e?.target ? e.target.value : e;
                                setEffectiveTo(val || '');
                            }}
                            disabled={submitting}
                            placeholder="YYYY-MM-DD (Optional)"
                        />
                    </Col>

                    {/* 8. Exclusion Flag */}
                    <Col md={12}>
                        <Form.Check
                            type="checkbox"
                            id="exclude-from-policy"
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

export default CreateSalaryAppraisalModal;
