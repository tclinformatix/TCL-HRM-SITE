'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Row, Col, Form, Card } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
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

const EditSalaryAppraisalModal = ({
    show,
    onHide,
    onSubmit,
    record,
    actionTypeOptions = ACTION_TYPE_OPTIONS,
    submitting = false,
}) => {
    const companyId = record?.company_details?.id;

    // Form fields
    const [actionType, setActionType] = useState(DEFAULT_ACTION_TYPE);
    const [finalSalaryInput, setFinalSalaryInput] = useState('');
    const [finalDesignation, setFinalDesignation] = useState('');
    const [finalSalaryStructure, setFinalSalaryStructure] = useState('');
    const [finalWorkingLocation, setFinalWorkingLocation] = useState('');
    const [finalDepartment, setFinalDepartment] = useState('');
    const [effectiveFrom, setEffectiveFrom] = useState('');
    const [effectiveTo, setEffectiveTo] = useState('');
    const [exclude, setExclude] = useState(false);

    // Initial label / option states for UniversalSearchableDropdown
    const [initialDesignation, setInitialDesignation] = useState(null);
    const [initialSalaryStructure, setInitialSalaryStructure] = useState(null);
    const [initialLocation, setInitialLocation] = useState(null);
    const [initialDepartment, setInitialDepartment] = useState(null);

    // Populate when record changes
    useEffect(() => {
        if (show && record) {
            setActionType(record.action_type || DEFAULT_ACTION_TYPE);
            setFinalSalaryInput(
                record.final_salary !== undefined && record.final_salary !== null
                    ? Number(record.final_salary).toFixed(2)
                    : ''
            );
            setEffectiveFrom(record.effective_from || '');
            setEffectiveTo(record.effective_to || '');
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

    // Derive change percentage from the entered final salary (shown for reference; API keeps final_salary exactly)
    const calculation = useMemo(() => {
        const currentSalary = Number(record?.current_salary || 0);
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
    }, [record?.current_salary, finalSalaryInput]);

    // Promotion / demotion must move the designation; a salary change must move the salary
    const currentDesignationId = record?.current_designation_details?.id
        ? String(record.current_designation_details.id)
        : '';
    const designationAction = isDesignationAction(actionType);
    const actionLabel = (actionTypeOptions.find((o) => o.value === actionType)?.label || 'Action').toLowerCase();
    const designationError = designationAction && String(finalDesignation || '') === currentDesignationId
        ? `Select a new designation for this ${actionLabel}.`
        : '';
    const salaryError = (() => {
        if (finalSalaryInput === '') return '';
        if (calculation.direction === null) return 'Enter a valid final salary.';
        if (!designationAction && calculation.direction === 'no_change') {
            return 'Final salary must differ from the current salary for a salary change.';
        }
        return '';
    })();

    // Fetchers
    const fetchDesignationOptions = useCallback(
        async (search = '', page = 1) => {
            if (!companyId) return { results: [], options: [], hasMore: false };
            const res = await hrSalaryAppraisalApi.getUtils({
                designation: 'true',
                company_id: companyId,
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
        [companyId]
    );

    const fetchSalaryStructureOptions = useCallback(
        async (search = '', page = 1) => {
            if (!companyId) return { results: [], options: [], hasMore: false };
            const res = await hrSalaryAppraisalApi.getUtils({
                salary_structure: 'true',
                company_id: companyId,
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
        [companyId]
    );

    const fetchLocationOptions = useCallback(
        async (search = '', page = 1) => {
            if (!companyId) return { results: [], options: [], hasMore: false };
            const res = await hrSalaryAppraisalApi.getUtils({
                location: 'true',
                company_id: companyId,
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
        [companyId]
    );

    const fetchDepartmentOptions = useCallback(
        async (search = '', page = 1) => {
            if (!companyId) return { results: [], options: [], hasMore: false };
            const res = await hrSalaryAppraisalApi.getUtils({
                department: 'true',
                company_id: companyId,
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
        [companyId, finalWorkingLocation]
    );

    const isFormValid =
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

    const emp = record?.employee_details || {};

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title={`Edit Promotion / Appraisal: ${emp.employee_full_name || emp.employee_id || ''}`}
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

                    {/* 2. Action Type & Final Salary */}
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
                                ? 'Choose the new designation below. Keep the final salary equal to the current salary to leave it unchanged.'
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
                                disabled={submitting}
                                isInvalid={Boolean(salaryError)}
                                required
                            />
                            <Form.Control.Feedback type="invalid">{salaryError}</Form.Control.Feedback>
                        </Form.Group>
                    </Col>

                    {/* 3. Live Salary Projection Box */}
                    {calculation.direction && (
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

                    {/* 4. Final Placement Details */}
                    <Col md={6}>
                        <UniversalSearchableDropdown
                            label="Final Designation"
                            required
                            fetchOptions={fetchDesignationOptions}
                            value={finalDesignation}
                            initialOption={initialDesignation}
                            onChange={(e) => setFinalDesignation(e.target.value)}
                            placeholder="Select Designation..."
                            disabled={submitting}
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
                            disabled={submitting}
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
                            disabled={submitting}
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
                            disabled={submitting}
                        />
                    </Col>

                    {/* 5. Effective Dates */}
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
