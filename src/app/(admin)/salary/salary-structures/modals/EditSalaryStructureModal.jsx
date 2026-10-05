'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Row, Col, Form, InputGroup, Spinner } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { formatCurrency } from '@/utils/numberFormatter';
import { showToast } from '@/utils/toast';
import { salaryStructureApi } from '../utils/salaryStructureApi';

const EditSalaryStructureModal = ({
    show,
    onHide,
    onSubmit,
    record = null,
    submitting = false,
}) => {
    const [formData, setFormData] = useState({
        structure_name: '',
        salary_grade: '',
        salary_type: 'BASE_SALARY',
        base_salary: '',
        hourly_rate: '',
        allowances: [],
        deductions: [],
        is_active: true,
        description: '',
    });

    const [utilsLoading, setUtilsLoading] = useState(false);
    const [salaryGrades, setSalaryGrades] = useState([]);
    const [allowanceTypes, setAllowanceTypes] = useState([]);
    const [deductionTypes, setDeductionTypes] = useState([]);

    const companyId = useMemo(
        () => record?.company_details?.id || record?.company || record?.company_id,
        [record]
    );

    // Fetch cascading dropdown dependencies for this record's company
    const loadCompanyUtils = useCallback(async (cId) => {
        if (!cId) return;

        setUtilsLoading(true);
        try {
            const [gradeRes, allowRes, deductRes] = await Promise.all([
                salaryStructureApi.getUtils({ company_id: cId, salary_grade: 'true' }),
                salaryStructureApi.getUtils({ company_id: cId, allowance_type: 'true' }),
                salaryStructureApi.getUtils({ company_id: cId, deduction_type: 'true' }),
            ]);

            const grades =
                gradeRes?.salary_grade?.results ||
                gradeRes?.salary_grades?.results ||
                (Array.isArray(gradeRes?.salary_grade) ? gradeRes.salary_grade : []);

            const allowances =
                allowRes?.allowance_type?.results ||
                allowRes?.allowance_types?.results ||
                (Array.isArray(allowRes?.allowance_type) ? allowRes.allowance_type : []);

            const deductions =
                deductRes?.deduction_type?.results ||
                deductRes?.deduction_types?.results ||
                deductRes?.allowance_type?.results ||
                (Array.isArray(deductRes?.deduction_type) ? deductRes.deduction_type : []);

            setSalaryGrades(grades);
            setAllowanceTypes(allowances);
            setDeductionTypes(deductions);
        } catch (err) {
            console.error('Failed to load salary structure dependencies for editing:', err);
        } finally {
            setUtilsLoading(false);
        }
    }, []);

    // Synchronize form state from incoming record
    useEffect(() => {
        if (show && record) {
            const rawAllowances = Array.isArray(record.allowances)
                ? record.allowances.map((a) => (typeof a === 'object' ? Number(a.id) : Number(a)))
                : [];
            const rawDeductions = Array.isArray(record.deductions)
                ? record.deductions.map((d) => (typeof d === 'object' ? Number(d.id) : Number(d)))
                : [];

            const isHourly = record.salary_type === 'HOURLY' || (!record.base_salary && Boolean(record.hourly_rate));

            setFormData({
                structure_name: record.structure_name || '',
                salary_grade: record.salary_grade_details?.id || record.salary_grade || '',
                salary_type: isHourly ? 'HOURLY' : 'BASE_SALARY',
                base_salary:
                    record.base_salary !== null && record.base_salary !== undefined
                        ? String(record.base_salary)
                        : '',
                hourly_rate:
                    record.hourly_rate !== null && record.hourly_rate !== undefined
                        ? String(record.hourly_rate)
                        : '',
                allowances: rawAllowances,
                deductions: rawDeductions,
                is_active: record.is_active !== undefined ? Boolean(record.is_active) : true,
                description: record.description || '',
            });

            if (companyId) {
                loadCompanyUtils(companyId);
            }
        }
    }, [show, record, companyId, loadCompanyUtils]);

    const handleFieldChange = (field, value) => {
        setFormData((prev) => {
            const updated = { ...prev, [field]: value };
            if (field === 'salary_type') {
                if (value === 'BASE_SALARY') {
                    updated.hourly_rate = '';
                } else {
                    updated.base_salary = '';
                }
            }
            return updated;
        });
    };

    const handleToggleAllowance = (id) => {
        const idNum = Number(id);
        setFormData((prev) => ({
            ...prev,
            allowances: prev.allowances.includes(idNum)
                ? prev.allowances.filter((item) => item !== idNum)
                : [...prev.allowances, idNum],
        }));
    };

    const handleToggleDeduction = (id) => {
        const idNum = Number(id);
        setFormData((prev) => ({
            ...prev,
            deductions: prev.deductions.includes(idNum)
                ? prev.deductions.filter((item) => item !== idNum)
                : [...prev.deductions, idNum],
        }));
    };

    // Salary grade options mapped for UniversalSearchableDropdown
    const gradeOptions = useMemo(
        () =>
            salaryGrades.map((g) => ({
                value: String(g.id),
                label: g.grade_code ? `${g.grade_name} (${g.grade_code})` : g.grade_name,
                min_salary: g.min_salary,
                max_salary: g.max_salary,
            })),
        [salaryGrades]
    );

    // Selected grade object for min/max helper text
    const selectedGrade = useMemo(
        () => salaryGrades.find((g) => String(g.id) === String(formData.salary_grade)),
        [salaryGrades, formData.salary_grade]
    );

    // Items mapped for SearchableCheckboxList
    const allowanceItems = useMemo(
        () =>
            allowanceTypes.map((a) => ({
                id: String(a.id),
                name: a.allowance_name,
                subtitle: a.allowance_code || '',
            })),
        [allowanceTypes]
    );

    const deductionItems = useMemo(
        () =>
            deductionTypes.map((d) => ({
                id: String(d.id),
                name: d.allowance_name || d.deduction_name || d.name || `Deduction #${d.id}`,
                subtitle: d.allowance_code || d.deduction_code || d.code || '',
            })),
        [deductionTypes]
    );

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();

        if (!formData.structure_name.trim()) {
            showToast('Structure Name is required.', 'danger');
            return;
        }

        if (!formData.salary_grade) {
            showToast('Please select a salary grade.', 'danger');
            return;
        }

        if (formData.salary_type === 'BASE_SALARY') {
            const amt = Number(formData.base_salary);
            if (!formData.base_salary || isNaN(amt) || amt <= 0) {
                showToast('Base salary must be a valid amount greater than zero.', 'danger');
                return;
            }
        } else {
            const rate = Number(formData.hourly_rate);
            if (!formData.hourly_rate || isNaN(rate) || rate <= 0) {
                showToast('Hourly rate must be a valid amount greater than zero.', 'danger');
                return;
            }
        }

        const payload = {
            structure_name: formData.structure_name.trim(),
            salary_grade: Number(formData.salary_grade),
            base_salary:
                formData.salary_type === 'BASE_SALARY'
                    ? String(Number(formData.base_salary))
                    : null,
            hourly_rate:
                formData.salary_type === 'HOURLY'
                    ? String(Number(formData.hourly_rate))
                    : null,
            allowances: formData.allowances,
            deductions: formData.deductions,
            is_active: Boolean(formData.is_active),
            description: formData.description.trim(),
        };

        onSubmit(payload);
    };

    const isSubmitDisabled =
        !formData.structure_name.trim() ||
        !formData.salary_grade ||
        (formData.salary_type === 'BASE_SALARY' && !formData.base_salary) ||
        (formData.salary_type === 'HOURLY' && !formData.hourly_rate) ||
        submitting ||
        utilsLoading;

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title={`Edit Salary Structure: ${record?.structure_name || ''}`}
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Save Changes"
            submitIcon="solar:check-circle-broken"
            submitVariant="primary"
            submitting={submitting}
            submitDisabled={isSubmitDisabled}
        >
            <Form onSubmit={handleSubmit}>
                <Row className="g-3">
                    {/* 1. Read-only Company Info */}
                    <Col md={6}>
                        <Form.Label className="fs-12 fw-medium text-dark">Company</Form.Label>
                        <Form.Control
                            type="text"
                            value={record?.company_details?.name || 'Company'}
                            disabled
                            className="bg-light"
                        />
                    </Col>

                    {/* 2. Structure Name */}
                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fs-12 fw-medium text-dark">
                                Structure Name <span className="text-danger">*</span>
                            </Form.Label>
                            <Form.Control
                                type="text"
                                value={formData.structure_name}
                                onChange={(e) => handleFieldChange('structure_name', e.target.value)}
                                placeholder="Structure Name"
                                disabled={submitting}
                                autoFocus
                            />
                        </Form.Group>
                    </Col>

                    {/* 3. Salary Grade Dropdown */}
                    <Col md={6}>
                        <UniversalSearchableDropdown
                            label="Salary Grade"
                            required
                            options={gradeOptions}
                            value={String(formData.salary_grade || '')}
                            onChange={(e) => handleFieldChange('salary_grade', e.target.value)}
                            placeholder={utilsLoading ? 'Loading grades...' : 'Select Salary Grade'}
                            showIcon={false}
                            disabled={utilsLoading || submitting}
                        />
                        {selectedGrade && (
                            <div className="fs-11 text-muted mt-1 d-flex align-items-center gap-1">
                                <IconifyIcon icon="solar:info-circle-broken" className="text-info fs-13" />
                                <span>
                                    Grade Range: {formatCurrency(selectedGrade.min_salary)} –{' '}
                                    {formatCurrency(selectedGrade.max_salary)}
                                </span>
                            </div>
                        )}
                    </Col>

                    {/* 4. Salary Type Selector */}
                    <Col md={6}>
                        <Form.Label className="fs-12 fw-medium text-dark">
                            Salary Type <span className="text-danger">*</span>
                        </Form.Label>
                        <div className="d-flex align-items-center gap-3 pt-2">
                            <Form.Check
                                type="radio"
                                id="edit-type-base"
                                name="salary_type"
                                label="Base Salary (Monthly)"
                                checked={formData.salary_type === 'BASE_SALARY'}
                                onChange={() => handleFieldChange('salary_type', 'BASE_SALARY')}
                                disabled={submitting}
                            />
                            <Form.Check
                                type="radio"
                                id="edit-type-hourly"
                                name="salary_type"
                                label="Hourly Rate"
                                checked={formData.salary_type === 'HOURLY'}
                                onChange={() => handleFieldChange('salary_type', 'HOURLY')}
                                disabled={submitting}
                            />
                        </div>
                    </Col>

                    {/* 5. Compensation Amount */}
                    <Col md={6}>
                        {formData.salary_type === 'BASE_SALARY' ? (
                            <Form.Group>
                                <Form.Label className="fs-12 fw-medium text-dark">
                                    Base Salary <span className="text-danger">*</span>
                                </Form.Label>
                                <InputGroup>
                                    <InputGroup.Text className="bg-light text-muted">৳</InputGroup.Text>
                                    <Form.Control
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        value={formData.base_salary}
                                        onChange={(e) => handleFieldChange('base_salary', e.target.value)}
                                        placeholder="0.00"
                                        disabled={submitting}
                                    />
                                    <InputGroup.Text className="bg-light text-muted fs-12">/ month</InputGroup.Text>
                                </InputGroup>
                            </Form.Group>
                        ) : (
                            <Form.Group>
                                <Form.Label className="fs-12 fw-medium text-dark">
                                    Hourly Rate <span className="text-danger">*</span>
                                </Form.Label>
                                <InputGroup>
                                    <InputGroup.Text className="bg-light text-muted">৳</InputGroup.Text>
                                    <Form.Control
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        value={formData.hourly_rate}
                                        onChange={(e) => handleFieldChange('hourly_rate', e.target.value)}
                                        placeholder="0.00"
                                        disabled={submitting}
                                    />
                                    <InputGroup.Text className="bg-light text-muted fs-12">/ hr</InputGroup.Text>
                                </InputGroup>
                            </Form.Group>
                        )}
                    </Col>

                    {/* 6. Active Status Switch */}
                    <Col md={6}>
                        <Form.Label className="fs-12 fw-medium text-dark d-block">
                            Record Status
                        </Form.Label>
                        <div className="pt-2">
                            <Form.Check
                                type="switch"
                                id="edit-is-active-switch"
                                label={formData.is_active ? 'Active' : 'Inactive'}
                                checked={formData.is_active}
                                onChange={(e) => handleFieldChange('is_active', e.target.checked)}
                                disabled={submitting}
                            />
                        </div>
                    </Col>

                    {/* 7. Allowances Multi-Select */}
                    <Col md={6}>
                        <Form.Label className="fs-12 fw-medium text-dark d-flex justify-content-between">
                            <span>Applicable Allowances</span>
                            <span className="text-muted fs-11">
                                {formData.allowances.length} selected
                            </span>
                        </Form.Label>
                        {utilsLoading ? (
                            <div className="text-muted py-2 fs-12">
                                <Spinner size="sm" animation="border" className="me-2" />
                                Loading allowances...
                            </div>
                        ) : (
                            <SearchableCheckboxList
                                items={allowanceItems}
                                selectedIds={formData.allowances.map(String)}
                                onToggle={handleToggleAllowance}
                                placeholder="Search allowances..."
                                emptyText="No allowance types available"
                                disabled={submitting}
                                dropdown={true}
                                showIdBadge={false}
                            />
                        )}
                    </Col>

                    {/* 8. Deductions Multi-Select */}
                    <Col md={6}>
                        <Form.Label className="fs-12 fw-medium text-dark d-flex justify-content-between">
                            <span>Applicable Deductions</span>
                            <span className="text-muted fs-11">
                                {formData.deductions.length} selected
                            </span>
                        </Form.Label>
                        {utilsLoading ? (
                            <div className="text-muted py-2 fs-12">
                                <Spinner size="sm" animation="border" className="me-2" />
                                Loading deductions...
                            </div>
                        ) : (
                            <SearchableCheckboxList
                                items={deductionItems}
                                selectedIds={formData.deductions.map(String)}
                                onToggle={handleToggleDeduction}
                                placeholder="Search deductions..."
                                emptyText="No deduction types available"
                                disabled={submitting}
                                dropdown={true}
                                showIdBadge={false}
                            />
                        )}
                    </Col>

                    {/* 9. Description */}
                    <Col md={12}>
                        <Form.Group>
                            <Form.Label className="fs-12 fw-medium text-dark">
                                Description / Notes
                            </Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={2}
                                value={formData.description}
                                onChange={(e) => handleFieldChange('description', e.target.value)}
                                placeholder="Enter optional notes or terms regarding this structure..."
                                disabled={submitting}
                            />
                        </Form.Group>
                    </Col>
                </Row>
            </Form>
        </AppModal>
    );
};

export default EditSalaryStructureModal;
