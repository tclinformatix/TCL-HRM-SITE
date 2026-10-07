'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { employeeSalaryIncrementRequestApi } from '../utils/employeeSalaryIncrementRequestApi';
import { formatCurrency } from '@/utils/numberFormatter';
import { showToast } from '@/utils/toast';

const EditSalaryIncrementRequestModal = ({
    show,
    onHide,
    onSubmit,
    record,
    companyId = '',
    submitting = false,
}) => {
    const [formData, setFormData] = useState({
        increment_percentage: '',
        final_designation: '',
        final_salary_structure: '',
        final_working_location: '',
        final_department: '',
        effective_from: '',
        effective_to: '',
        remarks: '',
    });

    const activeCompanyId = companyId || record?.company || record?.company_id || 1;

    // Prepopulate form state from record
    useEffect(() => {
        if (show && record) {
            setFormData({
                increment_percentage: record.increment_percentage !== undefined && record.increment_percentage !== null
                    ? String(record.increment_percentage)
                    : '',
                final_designation: record.final_designation ? String(record.final_designation) : '',
                final_salary_structure: record.final_salary_structure ? String(record.final_salary_structure) : '',
                final_working_location: record.final_working_location ? String(record.final_working_location) : '',
                final_department: record.final_department ? String(record.final_department) : '',
                effective_from: record.effective_from || '',
                effective_to: record.effective_to || '',
                remarks: record.remarks || '',
            });
        }
    }, [show, record]);

    // Live Calculation of Increment & Final Salary
    const calculation = useMemo(() => {
        const base = parseFloat(record?.current_salary || 0);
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
    }, [record?.current_salary, formData.increment_percentage]);

    // Fetch helper: Designations
    const fetchDesignations = useCallback(
        async (search = '', page = 1) => {
            try {
                const params = {
                    designation: 'true',
                    company_id: activeCompanyId,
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
        [activeCompanyId]
    );

    // Fetch helper: Salary Structures
    const fetchSalaryStructures = useCallback(
        async (search = '', page = 1) => {
            try {
                const params = {
                    salary_structure: 'true',
                    company_id: activeCompanyId,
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
        [activeCompanyId]
    );

    // Fetch helper: Locations
    const fetchLocations = useCallback(
        async (search = '', page = 1) => {
            try {
                const params = {
                    location: 'true',
                    company_id: activeCompanyId,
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
        [activeCompanyId]
    );

    // Fetch helper: Departments
    const fetchDepartments = useCallback(
        async (search = '', page = 1) => {
            try {
                const params = {
                    department: 'true',
                    company_id: activeCompanyId,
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
        [activeCompanyId]
    );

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

        onSubmit(record?.id, {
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

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Edit Salary Increment Request"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Save Changes"
            submitting={submitting}
            submitDisabled={submitting}
        >
            <Row className="g-3">
                {/* 1. Base Salary & Current Information */}
                <Col md={12}>
                    <div className="p-3 border rounded-2 bg-light-subtle d-flex align-items-center justify-content-between flex-wrap gap-2">
                        <div>
                            <span className="text-muted fs-11 text-uppercase fw-semibold d-block">
                                Current Base Salary
                            </span>
                            <span className="fw-semibold text-primary font-monospace fs-15">
                                {formatCurrency(record?.current_salary)}
                            </span>
                        </div>
                        <div className="text-end">
                            <span className="text-muted fs-11 text-uppercase fw-semibold d-block">
                                Current Structure
                            </span>
                            <span className="fw-medium text-dark fs-13">
                                {record?.current_salary_structure_details?.structure_name || '—'}
                            </span>
                        </div>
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
                        initialOption={
                            record?.final_designation_details
                                ? {
                                      value: String(record.final_designation_details.id),
                                      label: record.final_designation_details.title,
                                  }
                                : null
                        }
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
                        initialOption={
                            record?.final_salary_structure_details
                                ? {
                                      value: String(record.final_salary_structure_details.id),
                                      label: record.final_salary_structure_details.structure_name,
                                  }
                                : null
                        }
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
                        initialOption={
                            record?.final_working_location_details
                                ? {
                                      value: String(record.final_working_location_details.id),
                                      label: record.final_working_location_details.name,
                                  }
                                : null
                        }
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
                        initialOption={
                            record?.final_department_details
                                ? {
                                      value: String(record.final_department_details.id),
                                      label: record.final_department_details.name,
                                  }
                                : null
                        }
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

export default React.memo(EditSalaryIncrementRequestModal);
