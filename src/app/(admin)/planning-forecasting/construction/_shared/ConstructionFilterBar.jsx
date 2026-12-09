'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { GlobalDropdown, UniversalDatePicker, readEventValue } from '@/core';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';

const DATE_KEYS = new Set(['date_from', 'date_to', 'from_date', 'to_date']);

const ConstructionFilterBar = ({
  utilsApi,
  companyId,
  filters = [],
  activeFilters = {},
  activeFilterCount = 0,
  handleFilterChange,
  handleClearFilters,
  showCreate = false,
  onCreate,
  createLabel = 'New Record',
  createDisabled = false,
  showHistory = false,
  onHistory,
  colWidths = {},
  className = '',
}) => {
  const [resolvedLabels, setResolvedLabels] = useState({});

  const handleOptionResolved = useCallback((filterKey, opt) => {
    if (!opt?.label) return;
    setResolvedLabels((prev) =>
      prev[filterKey] === opt.label ? prev : { ...prev, [filterKey]: opt.label }
    );
  }, []);

  const appliedFilters = useMemo(() => {
    const list = [];
    filters.forEach((f) => {
      const val = activeFilters?.[f.key];
      if (val === undefined || val === null || val === '') return;
      const staticMatch = Array.isArray(f.options)
        ? f.options.find((o) => String(o.value ?? o.id) === String(val))
        : null;
      const displayVal =
        resolvedLabels[f.key] ||
        staticMatch?.label ||
        staticMatch?.name ||
        String(val);
      list.push({
        key: f.key,
        label: f.label,
        value: displayVal,
      });
    });
    return list;
  }, [filters, activeFilters, resolvedLabels]);

  return (
    <FilterContainer
      activeFilterCount={activeFilterCount}
      appliedFilters={appliedFilters}
      onRemoveFilter={(key) => handleFilterChange?.(key, '')}
      className={className}
    >
      <Row className="align-items-end g-2">
        {filters.map((field) => {
          const isDate = field.type === 'date' || DATE_KEYS.has(field.key);
          const mdCol =
            colWidths[field.key] ||
            field.col ||
            (isDate ? 2 : filters.length >= 5 ? 2 : 3);
          const value = activeFilters?.[field.key] || '';

          if (isDate) {
            return (
              <Col xs={12} md={mdCol} key={field.key}>
                <UniversalDatePicker
                  label={field.label}
                  value={value}
                  onChange={(e) => handleFilterChange?.(field.key, readEventValue(e))}
                />
              </Col>
            );
          }

          const isStatic = Boolean(field.isStatic || field.apiKey === 'static');
          const dependencies = {};
          const requiredDependencies = [];

          if (field.dependsOn) {
            const parentKey = field.dependsOn;
            const paramKey = field.dependencyParam || parentKey;
            dependencies[paramKey] = activeFilters?.[parentKey] || '';
            requiredDependencies.push(paramKey);
          }

          if (field.optionalDependsOn) {
            const optList = Array.isArray(field.optionalDependsOn)
              ? field.optionalDependsOn
              : [field.optionalDependsOn];
            optList.forEach((optKey) => {
              const paramKey = field.optionalDependencyParams?.[optKey] || optKey;
              if (activeFilters?.[optKey]) {
                dependencies[paramKey] = activeFilters[optKey];
              }
            });
          }

          const parentFilter = field.dependsOn
            ? filters.find((f) => f.key === field.dependsOn)
            : null;
          const disabledPlaceholder =
            field.disabledPlaceholder ||
            (parentFilter ? `Select ${parentFilter.label} first` : undefined);

          return (
            <Col xs={12} md={mdCol} key={field.key}>
              <GlobalDropdown
                name={field.key}
                type={field.dropdownType || `construction_${field.key}`}
                utilsApi={field.utilsApi || utilsApi}
                companyId={companyId}
                companyParamKey={field.companyParamKey || 'company_id'}
                requiresCompany={
                  field.requiresCompany !== undefined ? field.requiresCompany : !isStatic
                }
                isStatic={isStatic}
                apiKey={isStatic ? undefined : (field.apiKey || field.key)}
                responseKey={field.responseKey || field.apiKey || field.key}
                searchParam={field.searchParam}
                pageParam={field.pageParam}
                valueKey={field.valueKey}
                labelKey={field.labelKey}
                humanize={field.humanize}
                options={field.options}
                dependencies={dependencies}
                requiredDependencies={requiredDependencies}
                value={value}
                onChange={(val, opt) => {
                  if (opt?.label) {
                    handleOptionResolved(field.key, opt);
                  }
                  handleFilterChange?.(field.key, readEventValue(val));
                }}
                onOptionResolved={(opt) => handleOptionResolved(field.key, opt)}
                label={field.label}
                placeholder={field.placeholder || `All ${field.label}`}
                disabledPlaceholder={disabledPlaceholder}
                disabled={Boolean(field.disabled)}
                showIcon={false}
                isClearable={field.isClearable !== false}
              />
            </Col>
          );
        })}
      </Row>

      <Row className="mt-2">
        <Col xs={12}>
          <FilterActionButtons
            showCreate={showCreate}
            onCreate={onCreate}
            createLabel={createLabel}
            createDisabled={createDisabled}
            showReset={true}
            onReset={handleClearFilters}
            resetDisabled={activeFilterCount === 0}
            showHistory={showHistory}
            onHistory={onHistory}
          />
        </Col>
      </Row>
    </FilterContainer>
  );
};

export default ConstructionFilterBar;
