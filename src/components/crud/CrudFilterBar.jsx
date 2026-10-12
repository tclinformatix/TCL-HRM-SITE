'use client';

import React, { useMemo } from 'react';
import { Row, Col } from 'react-bootstrap';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import CompanyFilter from '@/components/ui/CompanyFilter';
import GlobalDropdown from '@/components/form/GlobalDropdown';
import { getDropdownConfig } from '@/config/dropdownRegistry';

/**
 * Universal declarative CrudFilterBar component.
 * Automatically generates filter dropdowns based on moduleConfig.filterKeys and DROPDOWN_REGISTRY.
 */
export default function CrudFilterBar({
  config = {},
  company = '',
  onCompanyChange,
  companyOptions = [],
  filterValues = {},
  onFilterChange,
  onResetFilters,
  utilsApi,
  canCreate = false,
  canAuditViewModel = false,
  onCreateClick,
  onOpenHistory,
  showReset = true,
  resetDisabled,
  extraFilters = null,
  extraActions = null,
  secondaryActions = null,
  preActions = null,
  postActions = null,
  children = null,
  defaultCollapsed = true,
}) {
  const filterKeys = config.filterKeys || [];

  // Calculate active filters count
  const activeFilterCount = useMemo(() => {
    let count = 0;
    Object.entries(filterValues).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') {
        count += 1;
      }
    });
    return count;
  }, [filterValues]);

  const isResetDisabled = resetDisabled !== undefined ? resetDisabled : activeFilterCount === 0;

  // Compute applied filter badge items for FilterContainer
  const appliedFilters = useMemo(() => {
    const list = [];
    Object.entries(filterValues).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') {
        const itemConfig = getDropdownConfig(k);
        list.push({
          key: k,
          label: itemConfig?.label || k,
          value: String(v),
        });
      }
    });
    return list;
  }, [filterValues]);

  return (
    <FilterContainer
      activeFilterCount={activeFilterCount}
      appliedFilters={appliedFilters}
      onRemoveFilter={(key) => onFilterChange?.(key, '')}
      onClearFilters={onResetFilters}
      defaultCollapsed={defaultCollapsed}
    >
      <Row className="align-items-end g-2">
        {/* 1. Global Company Selector */}
        {companyOptions.length > 0 && (
          <Col xs={12} xl={3} lg={3} md={6}>
            <CompanyFilter
              options={companyOptions}
              value={company}
              onChange={(e) => onCompanyChange?.(e.target.value)}
              valueKey="id"
              labelKey="name"
              placeholder="Select Company"
            />
          </Col>
        )}

        {/* 2. Registered Filter Keys from moduleConfig */}
        {filterKeys.map((typeKey) => {
          const itemConfig = getDropdownConfig(typeKey) || {};
          const queryKey = itemConfig.queryParamKey || typeKey;
          const currentValue = filterValues[queryKey] || filterValues[typeKey] || '';

          return (
            <Col key={typeKey} xs={12} xl={3} lg={3} md={6}>
              <GlobalDropdown
                type={typeKey}
                utilsApi={utilsApi}
                companyId={company}
                value={currentValue}
                onChange={(newVal) => onFilterChange?.(queryKey, newVal)}
                label={itemConfig.label}
                placeholder={`All ${itemConfig.label || typeKey}s`}
                isClearable
                disabled={Boolean(itemConfig.requiresCompany) && !company}
              />
            </Col>
          );
        })}

        {/* 3. Extra Custom Filters */}
        {extraFilters}
      </Row>

      {/* 4. Action Buttons (Direct child of FilterContainer so action extractor places it below cleanly) */}
      <FilterActionButtons
        preActions={preActions}
        showReset={showReset && Boolean(onResetFilters)}
        onReset={onResetFilters}
        resetDisabled={isResetDisabled}
        showCreate={canCreate}
        onCreate={onCreateClick}
        createLabel={`Create ${config.modelName || 'Record'}`}
        showHistory={canAuditViewModel}
        onHistory={onOpenHistory}
        postActions={postActions}
      >
        {secondaryActions}
        {extraActions}
        {children}
      </FilterActionButtons>
    </FilterContainer>
  );
}
