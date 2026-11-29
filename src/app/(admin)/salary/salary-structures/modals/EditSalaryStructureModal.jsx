'use client';

import React, { useEffect, useCallback, useMemo, useState, useRef } from 'react';
import { Row, Col, Alert } from 'react-bootstrap';
import { useForm, useWatch } from 'react-hook-form';
import {
  CrudModal,
  RHFTextInput,
  RHFSearchableDropdown,
  RHFRadioGroup,
  RHFCurrencyInput,
  RHFSwitch,
  RHFTextarea,
  RHFMultiSelectDropdown,
  IconifyIcon,
  formatCurrency,
  zodResolver,
} from '@/core';
import { salaryStructureApi } from '../utils/salaryStructureApi';
import { editSalaryStructureSchema } from '../config/form.config';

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
  const [utilsError, setUtilsError] = useState(null);
  const [salaryGrades, setSalaryGrades] = useState([]);
  const [allowanceTypes, setAllowanceTypes] = useState([]);
  const [deductionTypes, setDeductionTypes] = useState([]);
  const utilsRequestIdRef = useRef(0);
  const activeSessionRef = useRef('');

  const companyId = useMemo(
    () => record?.company_details?.id || record?.company || record?.company_id,
    [record]
  );
  const sessionKey = show && record ? `${record.id ?? ''}|${companyId ?? ''}` : '';
  activeSessionRef.current = sessionKey;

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
  const loadCompanyUtils = useCallback(async (cId, expectedSessionKey) => {
    const targetCompany = cId ? String(cId) : '';
    setSalaryGrades([]);
    setAllowanceTypes([]);
    setDeductionTypes([]);
    setUtilsError(null);

    if (!targetCompany || !expectedSessionKey) {
      utilsRequestIdRef.current += 1;
      setUtilsLoading(false);
      return;
    }

    const requestId = ++utilsRequestIdRef.current;
    const isCurrent = () =>
      utilsRequestIdRef.current === requestId &&
      activeSessionRef.current === expectedSessionKey;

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
      setUtilsError(null);
    } catch (err) {
      if (!isCurrent()) return;
      console.error('Failed to load salary structure dependencies for editing:', err);
      setSalaryGrades([]);
      setAllowanceTypes([]);
      setDeductionTypes([]);
      setUtilsError(
        err?.detail || err?.message || 'Failed to load salary grades and components for this company.'
      );
    } finally {
      if (isCurrent()) {
        setUtilsLoading(false);
      }
    }
  }, []);

  // Synchronize form state from incoming record
  useEffect(() => {
    if (show && record) {
      reset(defaultValues);
      if (companyId) {
        loadCompanyUtils(companyId, sessionKey);
      } else {
        utilsRequestIdRef.current += 1;
        setSalaryGrades([]);
        setAllowanceTypes([]);
        setDeductionTypes([]);
        setUtilsError(null);
        setUtilsLoading(false);
      }
    } else {
      utilsRequestIdRef.current += 1;
      setSalaryGrades([]);
      setAllowanceTypes([]);
      setDeductionTypes([]);
      setUtilsError(null);
      setUtilsLoading(false);
    }
    return () => {
      utilsRequestIdRef.current += 1;
    };
  }, [show, record, companyId, sessionKey, defaultValues, reset, loadCompanyUtils]);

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
        {utilsError && (
          <Col md={12}>
            <Alert
              variant="danger"
              className="mb-0 py-2 px-3 fs-12 d-flex align-items-center justify-content-between gap-2"
            >
              <div className="d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:danger-triangle-broken" className="fs-18 flex-shrink-0" />
                <span>{utilsError}</span>
              </div>
              <button
                type="button"
                className="btn btn-sm btn-outline-danger flex-shrink-0 d-inline-flex align-items-center gap-1"
                onClick={() => loadCompanyUtils(companyId, sessionKey)}
                disabled={utilsLoading}
              >
                <IconifyIcon icon="solar:refresh-broken" className="fs-14" />
                Retry
              </button>
            </Alert>
          </Col>
        )}

        {/* 1. Structure Name */}
        <Col md={12}>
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
            placeholder={
              utilsLoading
                ? 'Loading grades...'
                : utilsError
                ? 'Failed to load grades'
                : 'Select Salary Grade'
            }
            disabled={utilsLoading || Boolean(utilsError) || submitting}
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
                : utilsError
                ? 'Failed to load allowances'
                : 'Search and select allowances...'
            }
            emptyText="No allowance types found"
            disabled={submitting || utilsLoading || Boolean(utilsError)}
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
                : utilsError
                ? 'Failed to load deductions'
                : 'Search and select deductions...'
            }
            emptyText="No deduction types found"
            disabled={submitting || utilsLoading || Boolean(utilsError)}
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
