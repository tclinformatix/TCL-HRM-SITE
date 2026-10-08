'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Row, Col, Form, Card, Spinner, Alert } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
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

const CreateSalaryAppraisalModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    appraisalTypes = { increment: 'INCREMENT', decrement: 'DECREMENT' },
    submitting = false,
}) => {
    const todayStr = useMemo(() => getTodayDateString(), []);

    // Form fields
    const [selectedCompany, setSelectedCompany] = useState(preselectedCompany || '');
    const [employeeId, setEmployeeId] = useState('');
    const [selectedEmployeeObj, setSelectedEmployeeObj] = useState(null);
    const [appraisalType, setAppraisalType] = useState('increment');
    const [finalAmount, setFinalAmount] = useState('');
    const [changeBy, setChangeBy] = useState('');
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

    // Reset when modal opens/closes
    useEffect(() => {
        if (show) {
            setSelectedCompany(preselectedCompany || (companies[0]?.id ? String(companies[0].id) : ''));
            setEmployeeId('');
            setSelectedEmployeeObj(null);
            setAppraisalType('increment');
            setFinalAmount('');
            setChangeBy('');
            setFinalDesignation('');
            setFinalSalaryStructure('');
            setFinalWorkingLocation('');
            setFinalDepartment('');
            setEffectiveFrom('');
            setEffectiveTo('');
            setExclude(false);
            setCurrentSalaryData(null);
            setSalaryFetchError('');
        }
    }, [show, preselectedCompany, companies]);

    // Fetch employee current salary when employee changes
    const fetchEmployeeCurrentSalary = useCallback(async (empId, compId) => {
        if (!empId) {
            setCurrentSalaryData(null);
            return;
        }
        setLoadingCurrentSalary(true);
        setSalaryFetchError('');
        try {
            const data = await hrSalaryAppraisalApi.getCurrentSalary({
                employee_id: empId,
                company_id: compId,
            });
            setCurrentSalaryData(data);

            // Pre-populate placement if available in current salary
            if (data?.salary_structure?.id && !finalSalaryStructure) {
                setFinalSalaryStructure(String(data.salary_structure.id));
            }
        } catch (err) {
            console.warn('[CreateSalaryAppraisalModal] Failed to fetch current salary:', err);
            setSalaryFetchError('Could not load current salary details for this employee.');
        } finally {
            setLoadingCurrentSalary(false);
        }
    }, [finalSalaryStructure]);

    const handleEmployeeChange = (e, option) => {
        const newEmpId = e.target.value;
        setEmployeeId(newEmpId);
        setSelectedEmployeeObj(option?.raw || null);
        setFinalAmount('');
        setChangeBy('');
        fetchEmployeeCurrentSalary(newEmpId, selectedCompany);
    };

    // Current base salary value
    const currentBaseSalary = useMemo(() => {
        return Number(
            currentSalaryData?.custom_base_salary ||
            currentSalaryData?.base_salary ||
            currentSalaryData?.salary_structure?.base_salary ||
            0
        );
    }, [currentSalaryData]);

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

    // Calculate projected salary for summary preview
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

    // Appraisal type options
    const appraisalTypeOptionsList = useMemo(() => {
        if (typeof appraisalTypes === 'object' && appraisalTypes !== null) {
            return Object.entries(appraisalTypes).map(([k, v]) => {
                const text = String(v || k || '').toLowerCase();
                const capitalized = text.charAt(0).toUpperCase() + text.slice(1);
                return {
                    value: k,
                    label: capitalized,
                };
            });
        }
        return [
            { value: 'increment', label: 'Increment' },
            { value: 'decrement', label: 'Decrement' },
        ];
    }, [appraisalTypes]);

    // Validation
    const isFormValid =
        Boolean(employeeId) &&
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
            employee: employeeId,
            appraisal_type: appraisalType,
            change_by: String(parseFloat(changeBy).toFixed(2)),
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
            title="Create Employee Salary Appraisal"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Create Appraisal"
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
                                setCurrentSalaryData(null);
                                setFinalAmount('');
                                setChangeBy('');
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

                    {!loadingCurrentSalary && employeeId && currentBaseSalary <= 0 && !salaryFetchError && (
                        <Col md={12}>
                            <Alert variant="warning" className="py-2 fs-12 mb-0">
                                This employee does not have an active base salary configured. Final amount percentage cannot be calculated.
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

                    {/* 4. Appraisal Type, Final Amount & Change Percentage */}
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
                                    !employeeId
                                        ? 'Select employee first'
                                        : currentBaseSalary > 0
                                        ? `e.g. ${appraisalType === 'increment' ? currentBaseSalary + 5000 : Math.max(0, currentBaseSalary - 2000)}`
                                        : 'Enter final amount'
                                }
                                disabled={!employeeId || loadingCurrentSalary || submitting}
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

                    {/* 5. Live Salary Projection Box */}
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
                                    <span className="text-muted fs-12 d-block">Projected Final Salary</span>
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
                            onChange={(e) => setFinalDesignation(e.target.value)}
                            placeholder="Select Designation..."
                            disabled={!selectedCompany || submitting}
                            key={`des-${selectedCompany}`}
                        />
                    </Col>

                    <Col md={6}>
                        <UniversalSearchableDropdown
                            label="Final Salary Structure"
                            required
                            fetchOptions={fetchSalaryStructureOptions}
                            value={finalSalaryStructure}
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

                    <Col md={6}>
                        <UniversalDatePicker
                            label="Effective To"
                            min={effectiveFrom || todayStr}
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
