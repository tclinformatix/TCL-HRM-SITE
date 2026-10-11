'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Row, Col, Spinner } from 'react-bootstrap';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CrudModal } from '@/components/crud/CrudModal';
import { RHFDropdown, RHFNumberInput, RHFPercentInput } from '@/components/form/rhf';
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList';
import {
  companySalaryAppraisalSettingsApi,
  MONTH_OPTIONS,
  formatEmployeeFullName,
} from '../utils/companySalaryAppraisalSettingsApi';
import { salaryAppraisalSettingsSchema } from '../schemas/salaryAppraisalSettingsSchema';

export default function CreateCompanySalaryAppraisalSettingModal({
  show,
  onHide,
  onSubmit,
  companies = [],
  preselectedCompany = '',
  submitting = false,
}) {
  const form = useForm({
    resolver: zodResolver(salaryAppraisalSettingsSchema),
    defaultValues: {
      company: preselectedCompany ? Number(preselectedCompany) : '',
      policy: '',
      month: 7, // Default July
      date: 1, // Default 1st
      skip_employees: [],
    },
  });

  const { watch, setValue, reset } = form;
  const selectedCompany = watch('company');
  const selectedSkipEmployees = watch('skip_employees') || [];

  // Employees state for skip_employees picker
  const [employeesList, setEmployeesList] = useState([]);
  const [loadingEmployees, setLoadingEmployees] = useState(false);
  const [loadingMoreEmployees, setLoadingMoreEmployees] = useState(false);
  const [employeesPage, setEmployeesPage] = useState(1);
  const [employeesHasMore, setEmployeesHasMore] = useState(false);
  const [employeeSearchTerm, setEmployeeSearchTerm] = useState('');
  const searchDebounceRef = useRef(null);

  // Reset form on open
  useEffect(() => {
    if (show) {
      reset({
        company: preselectedCompany ? Number(preselectedCompany) : (companies[0]?.id ? Number(companies[0].id) : ''),
        policy: '',
        month: 7,
        date: 1,
        skip_employees: [],
      });
      setEmployeesList([]);
      setEmployeesPage(1);
      setEmployeesHasMore(false);
      setEmployeeSearchTerm('');
    }
  }, [show, preselectedCompany, companies, reset]);

  // Fetch employees for selected company
  const fetchEmployees = useCallback(
    async (companyId, page = 1, search = '', append = false) => {
      if (!companyId) {
        setEmployeesList([]);
        setEmployeesHasMore(false);
        return;
      }

      if (append) {
        setLoadingMoreEmployees(true);
      } else {
        setLoadingEmployees(true);
      }

      try {
        const params = {
          employee: 'true',
          company_id: companyId,
          employees_page: page,
        };
        if (search.trim()) {
          params.employee_search = search.trim();
        }

        const res = await companySalaryAppraisalSettingsApi.getUtils(params);
        const results = res?.employees?.results || [];
        const nextUrl = res?.employees?.next;

        setEmployeesList((prev) => {
          const existingMap = new Map(prev.map((e) => [String(e.employee_id), e]));
          if (append) {
            results.forEach((e) => {
              if (!existingMap.has(String(e.employee_id))) {
                existingMap.set(String(e.employee_id), e);
              }
            });
            return Array.from(existingMap.values());
          }

          const selectedSet = new Set((selectedSkipEmployees || []).map(String));
          const preservedSelected = prev.filter((e) => selectedSet.has(String(e.employee_id)));

          const resultMap = new Map(results.map((e) => [String(e.employee_id), e]));
          preservedSelected.forEach((e) => {
            if (!resultMap.has(String(e.employee_id))) {
              resultMap.set(String(e.employee_id), e);
            }
          });

          return Array.from(resultMap.values());
        });

        setEmployeesHasMore(Boolean(nextUrl));
        setEmployeesPage(page);
      } catch (err) {
        console.error('Failed to fetch employees:', err);
      } finally {
        setLoadingEmployees(false);
        setLoadingMoreEmployees(false);
      }
    },
    [selectedSkipEmployees]
  );

  // Re-fetch employees when company changes
  useEffect(() => {
    if (selectedCompany) {
      setEmployeesPage(1);
      fetchEmployees(selectedCompany, 1, employeeSearchTerm, false);
    } else {
      setEmployeesList([]);
    }
  }, [selectedCompany]);

  const handleSearchEmployees = (term) => {
    setEmployeeSearchTerm(term);
    if (searchDebounceRef.current) {
      clearTimeout(searchDebounceRef.current);
    }
    searchDebounceRef.current = setTimeout(() => {
      if (selectedCompany) {
        setEmployeesPage(1);
        fetchEmployees(selectedCompany, 1, term, false);
      }
    }, 350);
  };

  const handleLoadMoreEmployees = () => {
    if (!employeesHasMore || loadingMoreEmployees || !selectedCompany) return;
    fetchEmployees(selectedCompany, employeesPage + 1, employeeSearchTerm, true);
  };

  const companyOptions = useMemo(() => {
    return (companies || []).map((c) => ({
      value: Number(c.id),
      label: c.name || `Company #${c.id}`,
    }));
  }, [companies]);

  const monthOptions = useMemo(() => {
    return MONTH_OPTIONS.map((m) => ({
      value: m.value,
      label: m.label,
    }));
  }, []);

  const employeeItems = useMemo(() => {
    return employeesList.map((emp) => {
      const id = String(emp.employee_id);
      const name = formatEmployeeFullName(emp);
      const desig = emp.employee_designation__title || emp.designation_name || emp.designation || '';
      return {
        id,
        label: `${name} (${id})`,
        subLabel: desig,
      };
    });
  }, [employeesList]);

  const handleFormSubmit = (data) => {
    onSubmit?.(data);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Create Salary Appraisal Setting"
      size="lg"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel="Create Setting"
    >
      <Row className="g-3">
        {/* 1. Company Selection */}
        <Col md={12}>
          <RHFDropdown
            name="company"
            label="Company"
            placeholder="Select Company..."
            options={companyOptions}
            required
          />
        </Col>

        {/* 2. Appraisal Policy Percentage */}
        <Col md={12}>
          <RHFPercentInput
            name="policy"
            label="Appraisal Policy Percentage"
            placeholder="e.g. 5.00"
            required
          />
        </Col>

        {/* 3. Execution Month */}
        <Col md={6}>
          <RHFDropdown
            name="month"
            label="Execution Month"
            placeholder="Select Month..."
            options={monthOptions}
            required
          />
        </Col>

        {/* 4. Execution Day */}
        <Col md={6}>
          <RHFNumberInput
            name="date"
            label="Execution Day of Month"
            placeholder="Day 1 - 31"
            min={1}
            max={31}
            required
          />
        </Col>

        {/* 5. Exempt Employees Multi-Select */}
        <Col md={12}>
          <div className="d-flex align-items-center justify-content-between mb-1">
            <label className="form-label mb-0 fs-13 fw-medium text-dark">
              Exempted Employees (Optional)
            </label>
            {loadingEmployees && (
              <span className="text-muted fs-11 d-flex align-items-center gap-1">
                <Spinner size="sm" animation="border" style={{ width: '12px', height: '12px' }} />
                Loading employees...
              </span>
            )}
          </div>
          <p className="text-muted fs-11 mb-2">
            Selected employees will be skipped during automatic appraisal runs for this company.
          </p>

          <Controller
            name="skip_employees"
            control={form.control}
            render={({ field }) => (
              <SearchableCheckboxList
                items={employeeItems}
                selectedIds={field.value || []}
                onChange={field.onChange}
                onSearch={handleSearchEmployees}
                onLoadMore={handleLoadMoreEmployees}
                hasMore={employeesHasMore}
                loadingMore={loadingMoreEmployees}
                placeholder="Search employees by name or ID..."
                listHeight={220}
              />
            )}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
