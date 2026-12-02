'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Row, Col } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import { subAnchor } from '@/guidance/anchor';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList';

const TARGET_MODE_CONFIG = {
  department: {
    getTitle: (target) =>
      target ? `Bulk Assign Employees to ${target.name}` : 'Bulk Assign Employees to Department',
    companyLabel: 'Target Company',
    targetLabel: 'Target Department',
    targetPlaceholder: 'Select Target Department',
    optionalLabel: 'New Designation (Optional)',
    optionalPlaceholder: 'Keep Current or Select New Designation',
    optionalAnchorKey: 'field.designation',
    targetRequiredError: 'Target department is required.',
    utilParamKey: 'designation',
    utilResponseKey: 'designations',
    targetPayloadKey: 'department_id',
    optionalPayloadKey: 'designation_id',
    omitEmptyOptional: false,
    formatEntityLabel: (item) =>
      item.department_code ? `${item.name} (${item.department_code})` : item.name,
    formatOptionalLabel: (item) =>
      item.designation_code ? `${item.title} (${item.designation_code})` : item.title,
    formatItemSubtitle: (emp) =>
      emp.employee_designation__title
        ? `Designation: ${emp.employee_designation__title}`
        : 'No Designation',
    formatItemPill: (emp) => ({
      text: emp.employee_department__name
        ? `Dept: ${emp.employee_department__name}`
        : 'Unassigned Dept',
      variant: emp.employee_department__name ? 'primary' : 'secondary',
    }),
  },
  designation: {
    getTitle: (target) =>
      target ? `Bulk Assign Employees to ${target.title}` : 'Bulk Assign Employees to Designation',
    companyLabel: 'Company',
    targetLabel: 'Target Designation',
    targetPlaceholder: 'Select Target Designation',
    optionalLabel: 'Department (Optional)',
    optionalPlaceholder: 'Keep Current or Select Department',
    optionalAnchorKey: 'field.department',
    targetRequiredError: 'Target designation is required.',
    utilParamKey: 'department',
    utilResponseKey: 'departments',
    targetPayloadKey: 'designation_id',
    optionalPayloadKey: 'department_id',
    omitEmptyOptional: true,
    formatEntityLabel: (item) =>
      item.designation_code ? `${item.title} (${item.designation_code})` : item.title,
    formatOptionalLabel: (item) =>
      item.department_code ? `${item.name} (${item.department_code})` : item.name,
    formatItemSubtitle: (emp) =>
      emp.employee_department__name
        ? `Department: ${emp.employee_department__name}`
        : 'No Department',
    formatItemPill: (emp) => ({
      text: emp.employee_designation__title
        ? `Des: ${emp.employee_designation__title}`
        : 'Unassigned Des',
      variant: emp.employee_designation__title ? 'primary' : 'secondary',
    }),
  },
};

/**
 * Shared modal to bulk-assign active employees to a department or designation
 * with optional counterpart assignment and paginated employee search.
 */
const BulkAssignEmployeesModal = ({
  show,
  onHide,
  onSubmit,
  targetType = 'department',
  targetEntity = null,
  targetOptions = [],
  fetchUtils,
  companies = [],
  preselectedCompany = '',
  submitting = false,
  guideId,
}) => {
  const mode = TARGET_MODE_CONFIG[targetType] || TARGET_MODE_CONFIG.department;

  const [selectedCompany, setSelectedCompany] = useState('');
  const [selectedTargetId, setSelectedTargetId] = useState('');
  const [selectedOptionalId, setSelectedOptionalId] = useState('');
  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState([]);

  const [employeesList, setEmployeesList] = useState([]);
  const [employeesPage, setEmployeesPage] = useState(1);
  const [employeesHasMore, setEmployeesHasMore] = useState(false);
  const [employeesSearchTerm, setEmployeesSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [optionalOptions, setOptionalOptions] = useState([]);
  const [errors, setErrors] = useState({});

  const fetchEmployeesData = useCallback(
    async (companyId, page = 1, search = '', append = false) => {
      if (!companyId || typeof fetchUtils !== 'function') {
        setEmployeesList([]);
        setEmployeesHasMore(false);
        return;
      }

      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }

      try {
        const params = {
          company_id: companyId,
          employee: 'true',
          employees_page: page,
        };
        if (search) {
          params.employee_search = search;
        }
        if (page === 1) {
          params[mode.utilParamKey] = 'true';
        }

        const res = await fetchUtils(params);
        const employeeData = res?.employees;
        const newEmps =
          employeeData?.results || (Array.isArray(employeeData) ? employeeData : []);
        const hasNext = Boolean(employeeData?.next);

        setEmployeesHasMore(hasNext);
        setEmployeesPage(page);

        setEmployeesList((prev) => {
          if (!append) return newEmps;
          const existingIds = new Set(prev.map((e) => e.employee_id));
          const filteredNew = newEmps.filter((e) => !existingIds.has(e.employee_id));
          return [...prev, ...filteredNew];
        });

        const rawOptional = res?.[mode.utilResponseKey];
        if (page === 1 && rawOptional) {
          const mapped = (rawOptional?.results || rawOptional || []).map((item) => ({
            value: String(item.id),
            label: mode.formatOptionalLabel(item),
          }));
          setOptionalOptions(mapped);
        }
      } catch (err) {
        console.error('Failed to load employees for bulk assignment:', err);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [fetchUtils, mode]
  );

  useEffect(() => {
    if (show) {
      const initialCompany =
        preselectedCompany ||
        targetEntity?.company ||
        (companies[0]?.id ? String(companies[0].id) : '');
      setSelectedCompany(String(initialCompany || ''));
      setSelectedTargetId(targetEntity?.id ? String(targetEntity.id) : '');
      setSelectedOptionalId('');
      setSelectedEmployeeIds([]);
      setEmployeesSearchTerm('');
      setEmployeesPage(1);
      setErrors({});

      if (initialCompany) {
        fetchEmployeesData(initialCompany, 1, '', false);
      } else {
        setEmployeesList([]);
        setEmployeesHasMore(false);
      }
    }
  }, [show, targetEntity, preselectedCompany, companies, fetchEmployeesData]);

  const handleCompanyChange = (newCompanyId) => {
    setSelectedCompany(newCompanyId);
    if (!targetEntity) {
      setSelectedTargetId('');
    }
    setSelectedOptionalId('');
    setSelectedEmployeeIds([]);
    setEmployeesSearchTerm('');
    setEmployeesPage(1);
    fetchEmployeesData(newCompanyId, 1, '', false);
  };

  const handleSearchChange = (searchTerm) => {
    setEmployeesSearchTerm(searchTerm);
    setEmployeesPage(1);
    if (selectedCompany) {
      fetchEmployeesData(selectedCompany, 1, searchTerm, false);
    }
  };

  const handleLoadMore = () => {
    if (loadingMore || !employeesHasMore || !selectedCompany) return;
    const nextPage = employeesPage + 1;
    fetchEmployeesData(selectedCompany, nextPage, employeesSearchTerm, true);
  };

  const resolvedTargetOptions = useMemo(() => {
    const list = Array.isArray(targetOptions) ? targetOptions : [];
    const filtered = selectedCompany
      ? list.filter((item) => String(item.company) === String(selectedCompany))
      : list;
    return filtered.map((item) => ({
      value: String(item.id),
      label: mode.formatEntityLabel(item),
    }));
  }, [targetOptions, selectedCompany, mode]);

  const employeeCheckboxItems = useMemo(
    () =>
      employeesList.map((emp) => {
        const fullName = [emp.employee_first_name, emp.employee_middle_name, emp.employee_last_name]
          .filter(Boolean)
          .join(' ');
        return {
          id: emp.employee_id,
          name: fullName || 'Unnamed Employee',
          subtitle: mode.formatItemSubtitle(emp),
          badgeText: emp.employee_id,
          pills: [mode.formatItemPill(emp)],
        };
      }),
    [employeesList, mode]
  );

  const clearEmployeeError = () => {
    setErrors((prev) => {
      if (!prev.employees) return prev;
      const next = { ...prev };
      delete next.employees;
      return next;
    });
  };

  const handleToggleEmployee = (employeeId) => {
    setSelectedEmployeeIds((prev) =>
      prev.includes(employeeId) ? prev.filter((id) => id !== employeeId) : [...prev, employeeId]
    );
    clearEmployeeError();
  };

  const handleSelectAll = (ids, select) => {
    if (select) {
      setSelectedEmployeeIds((prev) => Array.from(new Set([...prev, ...ids])));
    } else {
      setSelectedEmployeeIds((prev) => prev.filter((id) => !ids.includes(id)));
    }
    clearEmployeeError();
  };

  const validate = () => {
    const newErrors = {};
    if (!selectedCompany) newErrors.company = 'Company is required.';
    if (!selectedTargetId) newErrors.target = mode.targetRequiredError;
    if (selectedEmployeeIds.length === 0) {
      newErrors.employees = 'Select at least one employee to assign.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    if (e?.preventDefault) e.preventDefault();
    if (!validate()) return;

    const payload = {
      company_id: Number(selectedCompany),
      [mode.targetPayloadKey]: Number(selectedTargetId),
      employee_ids: selectedEmployeeIds,
      [mode.optionalPayloadKey]: selectedOptionalId
        ? Number(selectedOptionalId)
        : mode.omitEmptyOptional
        ? undefined
        : null,
    };

    onSubmit(payload);
  };

  return (
    <AppModal
      guideId={guideId}
      show={show}
      onHide={onHide}
      title={mode.getTitle(targetEntity)}
      size="xl"
      onSubmit={handleSubmit}
      submitLabel={`Assign ${selectedEmployeeIds.length} Employee${selectedEmployeeIds.length !== 1 ? 's' : ''}`}
      submitting={submitting || loading}
      submitDisabled={!selectedCompany || !selectedTargetId || selectedEmployeeIds.length === 0}
    >
      <Row className="g-3">
          {/* Company */}
          <Col md={targetEntity ? 6 : 4}>
            <CompanyFilter
              options={companies}
              value={selectedCompany}
              onChange={(e) => handleCompanyChange(e.target.value)}
              label={mode.companyLabel}
              required={true}
              disabled={submitting || Boolean(targetEntity?.company)}
            />
            {errors.company && <small className="text-danger d-block mt-1">{errors.company}</small>}
          </Col>

          {/* Primary Target - hidden when fixed by detail page or row action */}
          {!targetEntity && (
            <Col md={4}>
              <UniversalSearchableDropdown
                label={mode.targetLabel}
                options={resolvedTargetOptions}
                value={selectedTargetId}
                onChange={(e) => {
                  setSelectedTargetId(e.target.value);
                  setErrors((prev) => {
                    if (!prev.target) return prev;
                    const next = { ...prev };
                    delete next.target;
                    return next;
                  });
                }}
                placeholder={mode.targetPlaceholder}
                showIcon={false}
                required={true}
                disabled={submitting || !selectedCompany}
              />
              {errors.target && (
                <small className="text-danger d-block mt-1">{errors.target}</small>
              )}
            </Col>
          )}

          {/* Counterpart Optional Field */}
          <Col md={targetEntity ? 6 : 4} {...subAnchor(guideId, mode.optionalAnchorKey)}>
            <UniversalSearchableDropdown
              label={mode.optionalLabel}
              options={optionalOptions}
              value={selectedOptionalId}
              onChange={(e) => setSelectedOptionalId(e.target.value)}
              placeholder={mode.optionalPlaceholder}
              showIcon={false}
              disabled={submitting || loading || !selectedCompany}
            />
          </Col>

          {/* Searchable Checkbox List for Active Employees */}
          <Col md={12} {...subAnchor(guideId, 'field.employees')}>
            <SearchableCheckboxList
              label="Select Active Employees"
              items={employeeCheckboxItems}
              selectedIds={selectedEmployeeIds}
              onToggle={handleToggleEmployee}
              onSelectAll={handleSelectAll}
              onSearchChange={handleSearchChange}
              hasMore={employeesHasMore}
              onLoadMore={handleLoadMore}
              loadMoreLoading={loadingMore}
              loading={loading}
              placeholder="Search active employees by name, employee ID, current department, or designation..."
              emptyText={
                !selectedCompany
                  ? 'Select a company first to load active employees.'
                  : 'No active employees found for the selected company.'
              }
              maxHeight="380px"
              dropdown={false}
              showIdBadge={true}
              disabled={submitting || !selectedCompany}
            />
            {errors.employees && (
              <small className="text-danger d-block mt-1">{errors.employees}</small>
            )}
          </Col>
        </Row>
    </AppModal>
  );
};

export default BulkAssignEmployeesModal;
