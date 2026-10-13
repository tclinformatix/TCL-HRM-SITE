'use client';

import React, { useEffect, useCallback, useMemo, useState } from 'react';
import { Row, Col, Spinner } from 'react-bootstrap';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@/utils/zodResolver';
import CrudModal from '@/components/crud/CrudModal';
import {
  RHFTextInput,
  RHFSearchableDropdown,
  RHFRadioGroup,
  RHFCurrencyInput,
  RHFSwitch,
  RHFTextarea,
} from '@/components/form/rhf';
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { formatCurrency } from '@/utils/numberFormatter';
import { salaryStructureApi } from '../utils/salaryStructureApi';
import { editSalaryStructureSchema } from '../schemas/salaryStructureSchema';

const SALARY_TYPE_OPTIONS = [
  { value: 'BASE_SALARY', label: 'Base Salary (Monthly)' },
  { value: 'HOURLY', label: 'Hourly Rate' },
];

export default function EditSalaryStructureModal({
  show,
  onHide,
  onSubmit,
  record = null,
  submitting = false,
}) {
  const [utilsLoading, setUtilsLoading] = useState(false);
  const [salaryGrades, setSalaryGrades] = useState([]);
  const [allowanceTypes, setAllowanceTypes] = useState([]);
  const [deductionTypes, setDeductionTypes] = useState([]);

  const companyId = useMemo(
    () => record?.company_details?.id || record?.company || record?.company_id,
    [record]
  );

  const defaultValues = useMemo(() => {
    if (!record) {
      return {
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
      };
    }

    const rawAllowances = Array.isArray(record.allowances)
      ? record.allowances.map((a) => (typeof a === 'object' ? Number(a.id) : Number(a)))
      : [];
    const rawDeductions = Array.isArray(record.deductions)
      ? record.deductions.map((d) => (typeof d === 'object' ? Number(d.id) : Number(d)))
      : [];

    const isHourly =
      record.salary_type === 'HOURLY' ||
      record.salary_type === 'HOURLY_RATE' ||
      (!record.base_salary && Boolean(record.hourly_rate));

    return {
      company: companyId ? String(companyId) : '',
      structure_name: record.structure_name || '',
      salary_grade: record.salary_grade_details?.id
        ? String(record.salary_grade_details.id)
        : record.salary_grade
        ? String(record.salary_grade)
        : '',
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
    };
  }, [record, companyId]);

  const form = useForm({
    resolver: zodResolver(editSalaryStructureSchema),
    defaultValues,
  });

  const { reset, setValue, control } = form;

  const watchedSalaryType = useWatch({ control, name: 'salary_type' });
  const watchedSalaryGrade = useWatch({ control, name: 'salary_grade' });
  const watchedAllowances = useWatch({ control, name: 'allowances' }) || [];
  const watchedDeductions = useWatch({ control, name: 'deductions' }) || [];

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
      reset(defaultValues);
      if (companyId) {
        loadCompanyUtils(companyId);
      }
    }
  }, [show, record, companyId, defaultValues, reset, loadCompanyUtils]);

  // Salary grade options mapped for RHFSearchableDropdown
  const gradeOptions = useMemo(
    () =>
      salaryGrades.map((g) => ({
        value: String(g.id),
        label: `${g.grade_name || g.name} (${formatCurrency(g.min_salary)} - ${formatCurrency(g.max_salary)})`,
        raw: g,
      })),
    [salaryGrades]
  );

  // Selected grade object for min/max helper text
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

  const handleToggleAllowance = (id) => {
    const idNum = Number(id);
    const updated = watchedAllowances.includes(idNum)
      ? watchedAllowances.filter((item) => item !== idNum)
      : [...watchedAllowances, idNum];
    setValue('allowances', updated, { shouldValidate: true });
  };

  const handleToggleDeduction = (id) => {
    const idNum = Number(id);
    const updated = watchedDeductions.includes(idNum)
      ? watchedDeductions.filter((item) => item !== idNum)
      : [...watchedDeductions, idNum];
    setValue('deductions', updated, { shouldValidate: true });
  };

  const handleFormSubmit = (data) => {
    const payload = {
      structure_name: data.structure_name.trim(),
      salary_grade: Number(data.salary_grade),
      base_salary:
        data.salary_type === 'BASE_SALARY'
          ? String(Number(data.base_salary))
          : null,
      hourly_rate:
        data.salary_type === 'HOURLY' || data.salary_type === 'HOURLY_RATE'
          ? String(Number(data.hourly_rate))
          : null,
      allowances: data.allowances || [],
      deductions: data.deductions || [],
      is_active: Boolean(data.is_active),
      description: data.description ? data.description.trim() : '',
    };

    onSubmit(payload);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={`Edit Salary Structure: ${record?.structure_name || ''}`}
      titleIcon="solar:wallet-money-broken"
      size="lg"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel="Save Changes"
      submitIcon="solar:check-circle-broken"
    >
      <Row className="g-3">
        {/* 1. Read-only Company Info */}
        <Col md={6}>
          <label className="form-label fs-12 fw-medium text-dark mb-1">Company</label>
          <input
            type="text"
            className="form-control bg-light"
            value={record?.company_details?.name || record?.company_name || 'Assigned Company'}
            disabled
          />
        </Col>

        {/* 2. Structure Name */}
        <Col md={6}>
          <RHFTextInput
            name="structure_name"
            label="Structure Name"
            placeholder="Structure Name"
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
            placeholder={utilsLoading ? 'Loading grades...' : 'Select Salary Grade'}
            disabled={utilsLoading || submitting}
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
          <div className="d-flex justify-content-between align-items-center mb-1">
            <label className="form-label fs-12 fw-medium text-dark mb-0">Applicable Allowances</label>
            <span className="text-muted fs-11">{watchedAllowances.length} selected</span>
          </div>
          {utilsLoading ? (
            <div className="text-muted py-2 fs-12">
              <Spinner size="sm" animation="border" className="me-2" />
              Loading allowances...
            </div>
          ) : (
            <SearchableCheckboxList
              items={allowanceItems}
              selectedIds={watchedAllowances.map(String)}
              onToggle={handleToggleAllowance}
              placeholder="Search allowances..."
              emptyText="No allowance types found"
              disabled={submitting}
              dropdown={true}
              showIdBadge={false}
            />
          )}
        </Col>

        {/* 8. Deductions Multi-Select */}
        <Col md={6}>
          <div className="d-flex justify-content-between align-items-center mb-1">
            <label className="form-label fs-12 fw-medium text-dark mb-0">Applicable Deductions</label>
            <span className="text-muted fs-11">{watchedDeductions.length} selected</span>
          </div>
          {utilsLoading ? (
            <div className="text-muted py-2 fs-12">
              <Spinner size="sm" animation="border" className="me-2" />
              Loading deductions...
            </div>
          ) : (
            <SearchableCheckboxList
              items={deductionItems}
              selectedIds={watchedDeductions.map(String)}
              onToggle={handleToggleDeduction}
              placeholder="Search deductions..."
              emptyText="No deduction types found"
              disabled={submitting}
              dropdown={true}
              showIdBadge={false}
            />
          )}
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
