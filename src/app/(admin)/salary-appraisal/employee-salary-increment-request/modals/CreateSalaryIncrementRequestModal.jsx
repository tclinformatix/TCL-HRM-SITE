'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Row, Col, Form, Badge, Spinner } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { employeeSalaryIncrementRequestApi } from '../utils/employeeSalaryIncrementRequestApi';
import { formatCurrency } from '@/utils/numberFormatter';
import { showToast } from '@/utils/toast';

const INITIAL_FORM_DATA = {
    increment_percentage: '',
    final_designation: '',
    final_salary_structure: '',
    final_working_location: '',
    final_department: '',
    effective_from: '',
    effective_to: '',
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
                        setSelectedCompanyId(detectedCompanyId);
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

    // Helper: Fetch designations with server-side pagination & search
    const fetchDesignations = useCallback(
        async (search = '', page = 1) => {
            if (!selectedCompanyId) return { results: [], next: null };
            try {
                const params = {
                    designation: 'true',
                    company_id: selectedCompanyId,
                    designations_page: page,
                };
                if (search.trim()) params.designation_search = search.trim();
                const res = await employeeSalaryIncrementRequestApi.getUtils(params);
                const items = res?.designations?.results || [];
                const mapped = items.map((d) => ({
                    value: String(d.id),
                    label: d.title + (d.designation_code ? ` (${d.designation_code})` : ''),
                }));
                return { results: mapped, next: res?.designations?.next };
            } catch (err) {
                console.error(err);
                return { results: [], next: null };
            }
        },
        [selectedCompanyId]
    );

    // Helper: Fetch salary structures with server-side pagination & search
    const fetchSalaryStructures = useCallback(
        async (search = '', page = 1) => {
            if (!selectedCompanyId) return { results: [], next: null };
            try {
                const params = {
                    salary_structure: 'true',
                    company_id: selectedCompanyId,
                    salary_structure_page: page,
                };
                if (search.trim()) params.salary_structure_search = search.trim();
                const res = await employeeSalaryIncrementRequestApi.getUtils(params);
                const items = res?.salary_structure?.results || [];
                const mapped = items.map((s) => ({
                    value: String(s.id),
                    label:
                        s.structure_name +
                        (s.base_salary ? ` (Base: ৳${Number(s.base_salary).toLocaleString()})` : ''),
                }));
                return { results: mapped, next: res?.salary_structure?.next };
            } catch (err) {
                console.error(err);
                return { results: [], next: null };
            }
        },
        [selectedCompanyId]
    );

    // Helper: Fetch working locations with server-side pagination & search
    const fetchLocations = useCallback(
        async (search = '', page = 1) => {
            if (!selectedCompanyId) return { results: [], next: null };
            try {
                const params = {
                    location: 'true',
                    company_id: selectedCompanyId,
                    locations_page: page,
                };
                if (search.trim()) params.location_search = search.trim();
                const res = await employeeSalaryIncrementRequestApi.getUtils(params);
                const items = res?.locations?.results || [];
                const mapped = items.map((l) => ({
                    value: String(l.id),
                    label: l.name + (l.location_code ? ` (${l.location_code})` : ''),
                }));
                return { results: mapped, next: res?.locations?.next };
            } catch (err) {
                console.error(err);
                return { results: [], next: null };
            }
        },
        [selectedCompanyId]
    );

    // Helper: Fetch departments with server-side pagination & search
    const fetchDepartments = useCallback(
        async (search = '', page = 1) => {
            if (!selectedCompanyId) return { results: [], next: null };
            try {
                const params = {
                    department: 'true',
                    company_id: selectedCompanyId,
                    departments_page: page,
                };
                if (search.trim()) params.department_search = search.trim();
                const res = await employeeSalaryIncrementRequestApi.getUtils(params);
                const items = res?.departments?.results || [];
                const mapped = items.map((d) => ({
                    value: String(d.id),
                    label: d.name + (d.location__name ? ` • ${d.location__name}` : ''),
                }));
                return { results: mapped, next: res?.departments?.next };
            } catch (err) {
                console.error(err);
                return { results: [], next: null };
            }
        },
        [selectedCompanyId]
    );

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
            effective_to: formData.effective_to || null,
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

                {/* 3. Effective Dates */}
                <Col md={3}>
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
                <Col md={3}>
                    <Form.Group>
                        <Form.Label className="fw-semibold fs-12 text-muted">
                            Effective To (Optional)
                        </Form.Label>
                        <UniversalDatePicker
                            name="effective_to"
                            value={formData.effective_to}
                            min={formData.effective_from || 'today'}
                            onChange={(e) => {
                                const val = e?.target ? e.target.value : e;
                                setFormData((prev) => ({
                                    ...prev,
                                    effective_to: val,
                                }));
                            }}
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
                        fetchOptions={fetchDesignations}
                        value={formData.final_designation}
                        onChange={(e) => {
                            const val = e?.target ? e.target.value : e;
                            setFormData((prev) => ({ ...prev, final_designation: val }));
                        }}
                        placeholder="Search & select designation..."
                        showIcon={false}
                    />
                </Col>
                <Col md={6}>
                    <UniversalSearchableDropdown
                        label="Proposed Salary Structure"
                        required
                        fetchOptions={fetchSalaryStructures}
                        value={formData.final_salary_structure}
                        onChange={(e) => {
                            const val = e?.target ? e.target.value : e;
                            setFormData((prev) => ({ ...prev, final_salary_structure: val }));
                        }}
                        placeholder="Search & select structure..."
                        showIcon={false}
                    />
                </Col>

                {/* 6. Proposed Location & Department */}
                <Col md={6}>
                    <UniversalSearchableDropdown
                        label="Proposed Working Location"
                        required
                        fetchOptions={fetchLocations}
                        value={formData.final_working_location}
                        onChange={(e) => {
                            const val = e?.target ? e.target.value : e;
                            setFormData((prev) => ({ ...prev, final_working_location: val }));
                        }}
                        placeholder="Search & select location..."
                        showIcon={false}
                    />
                </Col>
                <Col md={6}>
                    <UniversalSearchableDropdown
                        label="Proposed Department"
                        required
                        fetchOptions={fetchDepartments}
                        value={formData.final_department}
                        onChange={(e) => {
                            const val = e?.target ? e.target.value : e;
                            setFormData((prev) => ({ ...prev, final_department: val }));
                        }}
                        placeholder="Search & select department..."
                        showIcon={false}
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
