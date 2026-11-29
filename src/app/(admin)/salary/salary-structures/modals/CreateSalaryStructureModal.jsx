'use client';

import React, { useEffect, useCallback, useMemo, useState, useRef } from 'react';
import { Row, Col, Spinner } from 'react-bootstrap';
import { useForm, useWatch } from 'react-hook-form';
import {
  CrudModal,
  RHFDropdown,
  RHFTextInput,
  RHFSearchableDropdown,
  RHFRadioGroup,
  RHFCurrencyInput,
  RHFSwitch,
  RHFTextarea,
  RHFMultiSelectDropdown,
  RHFCompanyField,
  IconifyIcon,
  formatCurrency,
  showToast,
  zodResolver,
} from '@/core';
import { salaryStructureApi } from '../utils/salaryStructureApi';
import { salaryStructureSchema } from '../config/form.config';

const SALARY_TYPE_OPTIONS = [
  { value: 'BASE_SALARY', label: 'Base Salary (Monthly)' },
  { value: 'HOURLY', label: 'Hourly Rate' },
];

export default function CreateSalaryStructureModal({
  show,
  onHide,
  onSubmit,
  submitting = false,
}) {
  const [utilsLoading, setUtilsLoading] = useState(false);
  const [salaryGrades, setSalaryGrades] = useState([]);
  const [allowanceTypes, setAllowanceTypes] = useState([]);
  const [deductionTypes, setDeductionTypes] = useState([]);
  const utilsRequestIdRef = useRef(0);
  const activeCompanyRef = useRef('');

  const defaultValues = useMemo(
    () => ({
      company: '',
      structure_name: '',
      salary_grade: '',
      salary_type: 'BASE_SALARY',
      base_salary: '',
      hourly_rate: '',
      allowances: [],
      deductions: [],
      is_active: true,
      description: '',
    }),
    []
  );

  const form = useForm({
    resolver: zodResolver(salaryStructureSchema),
    defaultValues,
  });

  const { reset, setValue, control } = form;

  const watchedCompany = useWatch({ control, name: 'company' });
  const watchedSalaryType = useWatch({ control, name: 'salary_type' });
  const watchedSalaryGrade = useWatch({ control, name: 'salary_grade' });
  const watchedAllowances = useWatch({ control, name: 'allowances' }) || [];
  const watchedDeductions = useWatch({ control, name: 'deductions' }) || [];
  activeCompanyRef.current = show && watchedCompany ? String(watchedCompany) : '';

  // Reset form when modal opens
  useEffect(() => {
    if (show) {
      reset(defaultValues);
      setSalaryGrades([]);
      setAllowanceTypes([]);
      setDeductionTypes([]);
    }
  }, [show, reset, defaultValues]);

  // Load cascading dropdown options when company changes
  const loadCompanyUtils = useCallback(async (cId) => {
    const targetCompany = cId ? String(cId) : '';
    setSalaryGrades([]);
    setAllowanceTypes([]);
    setDeductionTypes([]);

    if (!targetCompany) {
      utilsRequestIdRef.current += 1;
      setUtilsLoading(false);
      return;
    }

    const requestId = ++utilsRequestIdRef.current;
    const isCurrent = () =>
      utilsRequestIdRef.current === requestId && activeCompanyRef.current === targetCompany;

    setUtilsLoading(true);
    try {
      const [gradeRes, allowRes, deductRes] = await Promise.all([
        salaryStructureApi.getUtils({ company_id: targetCompany, salary_grade: 'true' }),
        salaryStructureApi.getUtils({ company_id: targetCompany, allowance_type: 'true' }),
        salaryStructureApi.getUtils({ company_id: targetCompany, deduction_type: 'true' }),
      ]);
      if (!isCurrent()) return;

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
      if (!isCurrent()) return;
      console.error('Failed to load salary structure dependencies:', err);
      setSalaryGrades([]);
      setAllowanceTypes([]);
      setDeductionTypes([]);
      showToast('Failed to load salary grades and components for the selected company.', 'warning');
    } finally {
      if (isCurrent()) {
        setUtilsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (show && watchedCompany) {
      loadCompanyUtils(watchedCompany);
    } else {
      utilsRequestIdRef.current += 1;
      setSalaryGrades([]);
      setAllowanceTypes([]);
      setDeductionTypes([]);
      setUtilsLoading(false);
    }
    return () => {
      utilsRequestIdRef.current += 1;
    };
  }, [show, watchedCompany, loadCompanyUtils]);

  // Grade options for RHFSearchableDropdown
  const gradeOptions = useMemo(
    () =>
      salaryGrades.map((g) => ({
        value: String(g.id),
        label: `${g.grade_name || g.name} (${formatCurrency(g.min_salary)} - ${formatCurrency(g.max_salary)})`,
        raw: g,
      })),
    [salaryGrades]
  );

  const selectedGrade = useMemo(() => {
    if (!watchedSalaryGrade) return null;
    return salaryGrades.find((g) => String(g.id) === String(watchedSalaryGrade));
  }, [watchedSalaryGrade, salaryGrades]);

  // Allowance items for multi-selector
  const allowanceItems = useMemo(
    () =>
      allowanceTypes.map((a) => ({
        id: String(a.id),
        name: a.allowance_name || a.name || `Allowance #${a.id}`,
        subtitle: a.allowance_code || a.code || '',
      })),
    [allowanceTypes]
  );

  // Deduction items for multi-selector
  const deductionItems = useMemo(
    () =>
      deductionTypes.map((d) => ({
        id: String(d.id),
        name: d.deduction_name || d.name || `Deduction #${d.id}`,
        subtitle: d.deduction_code || d.code || '',
      })),
    [deductionTypes]
  );



  const handleFormSubmit = (data) => {
    const payload = {
      company: Number(data.company),
      company_id: Number(data.company),
      structure_name: data.structure_name.trim(),
      salary_grade: Number(data.salary_grade),
      base_salary:
        data.salary_type === 'BASE_SALARY'
          ? String(Number(data.base_salary))
          : null,
      hourly_rate:
        data.salary_type === 'HOURLY'
          ? String(Number(data.hourly_rate))
          : null,
      allowances: (data.allowances || []).map(Number),
      deductions: (data.deductions || []).map(Number),
      is_active: Boolean(data.is_active),
      description: data.description ? data.description.trim() : '',
    };

    onSubmit(payload);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Create Salary Structure"
      titleIcon="solar:wallet-money-broken"
      size="lg"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel="Create Structure"
    >
      <Row className="g-3">
        {/* 1. Company Selection via RHFCompanyField */}
        <RHFCompanyField
          name="company"
          utilsApi={salaryStructureApi.getUtils}
          onValueChange={() => {
            setValue('salary_grade', '');
            setValue('allowances', []);
            setValue('deductions', []);
            setSalaryGrades([]);
            setAllowanceTypes([]);
            setDeductionTypes([]);
          }}
          col={6}
          required
        />

        {/* 2. Structure Name */}
        <Col md={6}>
          <RHFTextInput
            name="structure_name"
            label="Structure Name"
            placeholder="e.g. Site Supervisor, Junior Executive"
            required
            autoFocus
          />
        </Col>

        {/* 3. Salary Grade Dropdown (Cascading) */}
        <Col md={6}>
          <RHFSearchableDropdown
            name="salary_grade"
            label="Salary Grade"
            options={gradeOptions}
            placeholder={
              utilsLoading
                ? 'Loading grades...'
                : watchedCompany
                ? 'Select Salary Grade'
                : 'Select company first'
            }
            disabled={!watchedCompany || utilsLoading || submitting}
            required
          />
          {selectedGrade && (
            <div className="fs-11 text-muted mt-1 d-flex align-items-center gap-1">
              <IconifyIcon icon="solar:info-circle-broken" className="text-info fs-13" />
              <span>
                Grade Range: {formatCurrency(selectedGrade.min_salary)} – {formatCurrency(selectedGrade.max_salary)}
              </span>
            </div>
          )}
        </Col>

        {/* 4. Salary Type Selector */}
        <Col md={6}>
          <RHFRadioGroup
            name="salary_type"
            label="Salary Type"
            options={SALARY_TYPE_OPTIONS}
            inline
            required
          />
        </Col>

        {/* 5. Compensation Amount */}
        <Col md={6}>
          {watchedSalaryType === 'BASE_SALARY' ? (
            <RHFCurrencyInput
              name="base_salary"
              label="Base Salary"
              placeholder="0.00"
              suffixText="/ month"
              required
            />
          ) : (
            <RHFCurrencyInput
              name="hourly_rate"
              label="Hourly Rate"
              placeholder="0.00"
              suffixText="/ hr"
              required
            />
          )}
        </Col>

        {/* 6. Active Status Switch */}
        <Col md={6}>
          <div className="pt-3">
            <RHFSwitch
              name="is_active"
              label="Record Status"
              description="Enable this structure for active salary allocations"
            />
          </div>
        </Col>

        {/* 7. Allowances Multi-Select */}
        <Col md={6}>
          <RHFMultiSelectDropdown
            name="allowances"
            label="Applicable Allowances"
            items={allowanceItems}
            placeholder={
              utilsLoading
                ? 'Loading allowances...'
                : watchedCompany
                ? 'Search and select allowances...'
                : 'Select company first'
            }
            emptyText={watchedCompany ? 'No allowance types found' : 'Select company first'}
            disabled={!watchedCompany || submitting || utilsLoading}
            loading={utilsLoading}
            maxHeight="250px"
          />
        </Col>

        {/* 8. Deductions Multi-Select */}
        <Col md={6}>
          <RHFMultiSelectDropdown
            name="deductions"
            label="Applicable Deductions"
            items={deductionItems}
            placeholder={
              utilsLoading
                ? 'Loading deductions...'
                : watchedCompany
                ? 'Search and select deductions...'
                : 'Select company first'
            }
            emptyText={watchedCompany ? 'No deduction types found' : 'Select company first'}
            disabled={!watchedCompany || submitting || utilsLoading}
            loading={utilsLoading}
            maxHeight="250px"
          />
        </Col>

        {/* 9. Description */}
        <Col md={12}>
          <RHFTextarea
            name="description"
            label="Description / Notes"
            placeholder="Enter optional notes or terms regarding this structure..."
            rows={2}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
