'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Row, Col, Form, Card, Alert } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { automatedSalaryAppraisalApi } from '../utils/automatedSalaryAppraisalApi';

const formatCurrency = (amount) => {
    if (amount === undefined || amount === null || amount === '') return '—';
    const num = Number(amount);
    if (isNaN(num)) return amount;
    return `৳${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

const ApproveSalaryAppraisalModal = ({
    show,
    onHide,
    onSubmit,
    record = null,
    submitting = false,
}) => {
    const companyId = record?.company_details?.id ? String(record.company_details.id) : '';

    // Form states
    const [changeBy, setChangeBy] = useState('');
    const [finalDesignation, setFinalDesignation] = useState('');
    const [finalSalaryStructure, setFinalSalaryStructure] = useState('');
    const [finalWorkingLocation, setFinalWorkingLocation] = useState('');
    const [finalDepartment, setFinalDepartment] = useState('');

    // Preloaded initial option lists
    const [designationOptions, setDesignationOptions] = useState([]);
    const [salaryStructureOptions, setSalaryStructureOptions] = useState([]);
    const [locationOptions, setLocationOptions] = useState([]);
    const [departmentOptions, setDepartmentOptions] = useState([]);
    const [loadingUtils, setLoadingUtils] = useState(false);

    // Initial label mappings for selected values
    const [initialDesignation, setInitialDesignation] = useState(null);
    const [initialSalaryStructure, setInitialSalaryStructure] = useState(null);
    const [initialLocation, setInitialLocation] = useState(null);
    const [initialDepartment, setInitialDepartment] = useState(null);

    // Populate initial form data when modal opens
    useEffect(() => {
        if (show && record) {
            const desId = record?.final_designation_details?.id || record?.current_designation_details?.id || '';
            const desTitle = record?.final_designation_details?.title || record?.current_designation_details?.title || '';
            const structId = record?.final_salary_structure_details?.id || record?.current_salary_structure_details?.id || '';
            const structName = record?.final_salary_structure_details?.structure_name || record?.current_salary_structure_details?.structure_name || '';
            const locId = record?.final_working_location_details?.id || record?.current_working_location_details?.id || '';
            const locName = record?.final_working_location_details?.name || record?.current_working_location_details?.name || '';
            const deptId = record?.final_department_details?.id || record?.current_department_details?.id || '';
            const deptName = record?.final_department_details?.name || record?.current_department_details?.name || '';

            setChangeBy(record?.change_by ? String(parseFloat(record.change_by)) : '0');
            setFinalDesignation(desId ? String(desId) : '');
            setFinalSalaryStructure(structId ? String(structId) : '');
            setFinalWorkingLocation(locId ? String(locId) : '');
            setFinalDepartment(deptId ? String(deptId) : '');

            setInitialDesignation(desId ? { value: String(desId), label: desTitle } : null);
            setInitialSalaryStructure(structId ? { value: String(structId), label: structName } : null);
            setInitialLocation(locId ? { value: String(locId), label: locName } : null);
            setInitialDepartment(deptId ? { value: String(deptId), label: deptName } : null);
        }
    }, [show, record]);

    // Load initial dropdown option lists when company is present
    useEffect(() => {
        if (!show || !companyId) return;

        let cancelled = false;
        const loadInitialOptions = async () => {
            setLoadingUtils(true);
            try {
                const [desRes, structRes, locRes, deptRes] = await Promise.all([
                    automatedSalaryAppraisalApi.getUtils({ designation: 'true', company_id: companyId }),
                    automatedSalaryAppraisalApi.getUtils({ salary_structure: 'true', company_id: companyId }),
                    automatedSalaryAppraisalApi.getUtils({ location: 'true', company_id: companyId }),
                    automatedSalaryAppraisalApi.getUtils({ department: 'true', company_id: companyId }),
                ]);

                if (cancelled) return;

                const desList = (desRes?.designations?.results || desRes?.designations || []).map((d) => ({
                    value: String(d.id),
                    label: `${d.title}${d.designation_code ? ` (${d.designation_code})` : ''}`,
                }));
                const structList = (structRes?.salary_structure?.results || structRes?.salary_structure || []).map((s) => ({
                    value: String(s.id),
                    label: `${s.structure_name}${s.base_salary ? ` (Base: ৳${Number(s.base_salary).toLocaleString()})` : ''}`,
                }));
                const locList = (locRes?.locations?.results || locRes?.locations || []).map((l) => ({
                    value: String(l.id),
                    label: `${l.name}${l.location_code ? ` (${l.location_code})` : ''}`,
                }));
                const deptList = (deptRes?.departments?.results || deptRes?.departments || []).map((dp) => ({
                    value: String(dp.id),
                    label: dp.name,
                }));

                setDesignationOptions(desList);
                setSalaryStructureOptions(structList);
                setLocationOptions(locList);
                setDepartmentOptions(deptList);
            } catch (err) {
                console.error('[ApproveSalaryAppraisalModal] Failed to load initial options:', err);
            } finally {
                if (!cancelled) setLoadingUtils(false);
            }
        };

        loadInitialOptions();
        return () => {
            cancelled = true;
        };
    }, [show, companyId]);

    // Remote option search & pagination fetchers
    const fetchDesignationOptions = useCallback(
        async (search = '', page = 1) => {
            if (!companyId) return { results: [], options: [], hasMore: false };
            const res = await automatedSalaryAppraisalApi.getUtils({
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
            const res = await automatedSalaryAppraisalApi.getUtils({
                salary_structure: 'true',
                company_id: companyId,
                salary_structure_search: search,
                salary_structure_page: page,
            });
            const list = res?.salary_structure?.results || [];
            const results = list.map((s) => ({
                value: String(s.id),
                label: `${s.structure_name}${s.base_salary ? ` (Base: ৳${Number(s.base_salary).toLocaleString()})` : ''}`,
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
            const res = await automatedSalaryAppraisalApi.getUtils({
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
            const res = await automatedSalaryAppraisalApi.getUtils({
                department: 'true',
                company_id: companyId,
                department_search: search,
                departments_page: page,
            });
            const list = res?.departments?.results || [];
            const results = list.map((dp) => ({
                value: String(dp.id),
                label: dp.name,
            }));
            return {
                results,
                options: results,
                next: res?.departments?.next || null,
                hasMore: Boolean(res?.departments?.next),
            };
        },
        [companyId]
    );

    // Dynamic Live Salary Calculation
    const calculation = useMemo(() => {
        const currentSalary = Number(record?.current_salary || 0);
        const percent = parseFloat(changeBy || 0);
        const isDecrement = (record?.appraisal_type || '').toLowerCase() === 'decrement';

        if (!currentSalary || isNaN(percent) || percent < 0) {
            return { currentSalary, deltaAmount: 0, finalSalary: currentSalary };
        }

        const deltaAmount = (currentSalary * percent) / 100;
        const finalSalary = isDecrement
            ? Math.max(0, currentSalary - deltaAmount)
            : currentSalary + deltaAmount;

        return { currentSalary, deltaAmount, finalSalary };
    }, [record?.current_salary, record?.appraisal_type, changeBy]);

    const isValid = useMemo(() => {
        const changeNum = parseFloat(changeBy);
        return (
            !isNaN(changeNum) &&
            changeNum >= 0 &&
            Boolean(finalDesignation) &&
            Boolean(finalSalaryStructure) &&
            Boolean(finalWorkingLocation) &&
            Boolean(finalDepartment)
        );
    }, [changeBy, finalDesignation, finalSalaryStructure, finalWorkingLocation, finalDepartment]);

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (!isValid) return;

        const payload = {
            change_by: String(parseFloat(changeBy || 0).toFixed(2)),
            final_designation: Number(finalDesignation),
            final_salary_structure: Number(finalSalaryStructure),
            final_working_location: Number(finalWorkingLocation),
            final_department: Number(finalDepartment),
        };

        onSubmit(payload);
    };

    const emp = record?.employee_details || {};
    const isIncrement = (record?.appraisal_type || '').toLowerCase() === 'increment';

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Approve Automated Salary Appraisal"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Confirm & Approve"
            submitVariant="success"
            submitting={submitting}
            submitDisabled={!isValid || submitting}
        >
            {/* Employee & Record Briefing Header */}
            <Card className="border bg-light mb-3">
                <Card.Body className="p-3">
                    <Row className="g-2 align-items-center">
                        <Col md={7}>
                            <div className="d-flex align-items-center gap-2">
                                <span className="avatar-sm rounded-circle bg-primary-subtle text-primary fw-bold d-flex align-items-center justify-content-center fs-14">
                                    {(emp.employee_full_name || 'E').charAt(0)}
                                </span>
                                <div>
                                    <h6 className="mb-0 fs-14 fw-bold text-dark">
                                        {emp.employee_full_name || emp.name || 'Employee'}
                                    </h6>
                                    <div className="text-muted fs-12">
                                        <span className="font-monospace text-primary fw-medium">
                                            {emp.employee_id}
                                        </span>
                                        {emp.employee_designation_name && ` • ${emp.employee_designation_name}`}
                                        {emp.employee_department_name && ` • ${emp.employee_department_name}`}
                                    </div>
                                </div>
                            </div>
                        </Col>
                        <Col md={5} className="text-md-end">
                            <span className="text-muted fs-11 d-block">Current Base Salary</span>
                            <span className="fs-16 fw-bold text-dark font-monospace">
                                {formatCurrency(record?.current_salary)}
                            </span>
                        </Col>
                    </Row>
                </Card.Body>
            </Card>

            {/* Approval Parameters Form */}
            <Row className="g-3">
                {/* 1. Appraisal Percentage Adjustment */}
                <Col md={6}>
                    <Form.Group>
                        <Form.Label className="fs-12 fw-medium text-dark">
                            Adjustment Rate (%) <span className="text-danger">*</span>
                        </Form.Label>
                        <div className="input-group">
                            <Form.Control
                                type="number"
                                step="0.01"
                                min="0"
                                value={changeBy}
                                onChange={(e) => setChangeBy(e.target.value)}
                                placeholder="e.g. 10.00"
                                required
                                className="font-monospace fw-semibold"
                            />
                            <span className="input-group-text bg-light text-muted fw-bold">%</span>
                        </div>
                        <Form.Text className="text-muted fs-11">
                            Type: <strong>{isIncrement ? 'INCREMENT' : 'DECREMENT'}</strong>
                        </Form.Text>
                    </Form.Group>
                </Col>

                {/* 2. Live Financial Projection Stat Box */}
                <Col md={6}>
                    <div className="p-2 border rounded bg-white h-100 d-flex flex-column justify-content-center">
                        <div className="d-flex justify-content-between align-items-center mb-1">
                            <span className="text-muted fs-11">Adjusted Amount:</span>
                            <span className="fs-12 fw-semibold text-secondary font-monospace">
                                {isIncrement ? '+' : '-'}{formatCurrency(calculation.deltaAmount)}
                            </span>
                        </div>
                        <div className="d-flex justify-content-between align-items-center">
                            <span className="text-dark fs-12 fw-bold">Projected Final Salary:</span>
                            <span className="fs-15 fw-bold text-success font-monospace">
                                {formatCurrency(calculation.finalSalary)}
                            </span>
                        </div>
                    </div>
                </Col>

                <Col xs={12}>
                    <hr className="my-1 text-muted opacity-25" />
                    <span className="text-muted fs-11 fw-semibold text-uppercase tracking-wider d-block mb-1">
                        Final Placement & Structure Assignment
                    </span>
                </Col>

                {/* 3. Final Designation */}
                <Col md={6}>
                    <UniversalSearchableDropdown
                        label="Final Designation"
                        options={designationOptions}
                        fetchOptions={fetchDesignationOptions}
                        value={finalDesignation}
                        initialOption={initialDesignation}
                        onChange={(e) => setFinalDesignation(e.target.value)}
                        placeholder="Select final designation..."
                        required
                        showIcon={false}
                        valueKey="value"
                        labelKey="label"
                    />
                </Col>

                {/* 4. Final Salary Structure */}
                <Col md={6}>
                    <UniversalSearchableDropdown
                        label="Final Salary Structure"
                        options={salaryStructureOptions}
                        fetchOptions={fetchSalaryStructureOptions}
                        value={finalSalaryStructure}
                        initialOption={initialSalaryStructure}
                        onChange={(e) => setFinalSalaryStructure(e.target.value)}
                        placeholder="Select final salary structure..."
                        required
                        showIcon={false}
                        valueKey="value"
                        labelKey="label"
                    />
                </Col>

                {/* 5. Final Working Location */}
                <Col md={6}>
                    <UniversalSearchableDropdown
                        label="Final Working Location"
                        options={locationOptions}
                        fetchOptions={fetchLocationOptions}
                        value={finalWorkingLocation}
                        initialOption={initialLocation}
                        onChange={(e) => setFinalWorkingLocation(e.target.value)}
                        placeholder="Select final working location..."
                        required
                        showIcon={false}
                        valueKey="value"
                        labelKey="label"
                    />
                </Col>

                {/* 6. Final Department */}
                <Col md={6}>
                    <UniversalSearchableDropdown
                        label="Final Department"
                        options={departmentOptions}
                        fetchOptions={fetchDepartmentOptions}
                        value={finalDepartment}
                        initialOption={initialDepartment}
                        onChange={(e) => setFinalDepartment(e.target.value)}
                        placeholder="Select final department..."
                        required
                        showIcon={false}
                        valueKey="value"
                        labelKey="label"
                    />
                </Col>
            </Row>

            <Alert variant="info" className="mt-3 mb-0 py-2 px-3 fs-12 d-flex align-items-center gap-2 border-0 bg-info-subtle text-info">
                <IconifyIcon icon="solar:info-circle-broken" className="fs-16 flex-shrink-0" />
                <span>
                    Approving will finalize this appraisal, assign the chosen placement, and update the employee&apos;s salary record accordingly.
                </span>
            </Alert>
        </AppModal>
    );
};

export default ApproveSalaryAppraisalModal;
