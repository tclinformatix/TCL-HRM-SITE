import React, { useMemo, useState, useCallback } from 'react';
import { Row, Col } from 'react-bootstrap';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import GlobalDropdown from '@/components/form/GlobalDropdown';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import { getDropdownConfig, smartHumanizeLabel } from '@/config/dropdownRegistry';
import { readEventValue } from '../../utils/handleFormError';

import { getFilterPlaceholder } from '@/utils/filter';

// Re-export for backward compatibility
export { getFilterPlaceholder };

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

  // Normalize and count extra filters (including flattening React Fragments)
  const extraFilterNodes = useMemo(() => {
    if (!extraFilters) return [];
    const flattenNodes = (node) => {
      if (!node) return [];
      if (Array.isArray(node)) {
        return node.flatMap(flattenNodes);
      }
      if (React.isValidElement(node) && node.type === React.Fragment) {
        return flattenNodes(node.props.children);
      }
      return [node];
    };
    return flattenNodes(extraFilters);
  }, [extraFilters]);

  // Determine active visible filter count:
  // - Company filter is visible if multiple companies exist (single company auto-hides)
  // - Registered filter keys
  // - Normalized extra filters
  const isCompanyFilterVisible = companyOptions && companyOptions.length > 1;
  const companyCount = isCompanyFilterVisible ? 1 : 0;
  const totalFilterCount = companyCount + filterKeys.length + extraFilterNodes.length;

  // Grid layout rules:
  // - 5 filters total: Accommodate all in 1 row (20% each on xl via .crud-filter-row-5)
  // - 6 filters total: 4 on row 1, 2 on row 2 (col-xl-3 creates 4-2)
  // - <= 4 filters: 1 row (col-xl-3)
  const isFiveFilterLayout = totalFilterCount === 5;

  // Render extra filters: ensure each element is wrapped in a Col if not already one
  const renderedExtraFilters = useMemo(() => {
    if (extraFilterNodes.length === 0) return null;

    return extraFilterNodes.map((child, idx) => {
      if (!React.isValidElement(child)) return child;

      // If child is already a Col (or has a col class), return as is
      const isCol =
        child.type === Col ||
        (typeof child.props?.className === 'string' &&
          child.props.className.includes('col'));

      if (isCol) {
        return child;
      }

      // Automatically wrap un-columned extra filter in standard Col
      return (
        <Col key={`extra-filter-${idx}`} xs={12} xl={3} lg={3} md={6}>
          {child}
        </Col>
      );
    });
  }, [extraFilterNodes]);

  const [filterLabels, setFilterLabels] = useState({});

  const handleOptionResolved = useCallback((key, opt) => {
    if (!opt || !opt.label) return;
    setFilterLabels((prev) => {
      if (prev[key] === opt.label) return prev;
      return { ...prev, [key]: opt.label };
    });
  }, []);

  const handleResetFilters = useCallback(() => {
    setFilterLabels({});
    onResetFilters?.();
  }, [onResetFilters]);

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

  // Compute applied filter badge items for FilterContainer with resolved human-readable labels
  const appliedFilters = useMemo(() => {
    const list = [];
    Object.entries(filterValues).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') {
        const itemConfig = getDropdownConfig(k);
        const staticOption = itemConfig?.options?.find((o) => String(o.value) === String(v));
        const resolvedLabel =
          filterLabels[k] ||
          (itemConfig?.queryParamKey && filterLabels[itemConfig.queryParamKey]) ||
          staticOption?.label ||
          (itemConfig?.isStatic ? smartHumanizeLabel(String(v)) : null);

        list.push({
          key: k,
          label: itemConfig?.label || smartHumanizeLabel(k),
          value: resolvedLabel || String(v),
        });
      }
    });
    return list;
  }, [filterValues, filterLabels]);

  return (
    <FilterContainer
      activeFilterCount={activeFilterCount}
      appliedFilters={appliedFilters}
      onRemoveFilter={(key) => onFilterChange?.(key, '')}
      onClearFilters={handleResetFilters}
      defaultCollapsed={defaultCollapsed}
    >
      <Row className={`align-items-end g-2 ${isFiveFilterLayout ? 'crud-filter-row-5' : ''}`}>
        {/* 1. Global Company Selector */}
        {companyOptions.length > 0 && (
          <Col
            xs={12}
            xl={3}
            lg={3}
            md={6}
            style={companyOptions.length <= 1 ? { display: 'none' } : undefined}
          >
            <GlobalDropdown
              type="company"
              options={companyOptions}
              value={company}
              onChange={(val) => onCompanyChange?.(readEventValue(val))}
              valueKey="id"
              labelKey="name"
              label="Company"
              placeholder="Select Company"
              required
              isClearable={false}
            />
          </Col>
        )}

        {/* 2. Registered Filter Keys from moduleConfig */}
        {filterKeys.map((typeKey) => {
          const itemConfig = getDropdownConfig(typeKey) || {};
          const queryKey = itemConfig.queryParamKey || typeKey;
          const currentValue = filterValues[queryKey] || filterValues[typeKey] || '';

          const isDateFilter =
            itemConfig.type === 'date' ||
            typeKey === 'start_date' ||
            typeKey === 'end_date' ||
            typeKey === 'date_from' ||
            typeKey === 'date_to' ||
            typeKey === 'from_date' ||
            typeKey === 'to_date';

          if (isDateFilter) {
            const isCompanyRequired = config?.requireCompany !== false;
            const isDisabled = Boolean(itemConfig.requiresCompany && isCompanyRequired && !company);

            // Cross-date min/max resolution
            let minVal = itemConfig.min;
            if (itemConfig.minKey) {
              const minQueryKey = getDropdownConfig(itemConfig.minKey)?.queryParamKey || itemConfig.minKey;
              minVal = filterValues[minQueryKey] || filterValues[itemConfig.minKey] || undefined;
            } else if (typeKey === 'end_date' || queryKey === 'end_date') {
              minVal = filterValues.start_date || undefined;
            } else if (typeKey === 'date_to' || queryKey === 'date_to') {
              minVal = filterValues.date_from || undefined;
            } else if (typeKey === 'to_date' || queryKey === 'to_date') {
              minVal = filterValues.from_date || undefined;
            }

            let maxVal = itemConfig.max;
            if (itemConfig.maxKey) {
              const maxQueryKey = getDropdownConfig(itemConfig.maxKey)?.queryParamKey || itemConfig.maxKey;
              maxVal = filterValues[maxQueryKey] || filterValues[itemConfig.maxKey] || undefined;
            } else if (typeKey === 'start_date' || queryKey === 'start_date') {
              maxVal = filterValues.end_date || undefined;
            } else if (typeKey === 'date_from' || queryKey === 'date_from') {
              maxVal = filterValues.date_to || undefined;
            } else if (typeKey === 'from_date' || queryKey === 'from_date') {
              maxVal = filterValues.to_date || undefined;
            }

            return (
              <Col key={typeKey} xs={12} xl={3} lg={3} md={6}>
                <UniversalDatePicker
                  label={itemConfig.label || smartHumanizeLabel(typeKey)}
                  value={currentValue}
                  onChange={(e) => {
                    const val = e?.target?.value !== undefined ? e.target.value : e;
                    onFilterChange?.(queryKey, val || '');
                  }}
                  disabled={isDisabled}
                  min={minVal}
                  max={maxVal}
                />
              </Col>
            );
          }

          return (
            <Col key={typeKey} xs={12} xl={3} lg={3} md={6}>
              <GlobalDropdown
                type={typeKey}
                utilsApi={utilsApi}
                companyId={company}
                value={currentValue}
                onChange={(newVal, opt) => {
                  if (opt?.label) {
                    handleOptionResolved(queryKey, opt);
                    handleOptionResolved(typeKey, opt);
                  }
                  onFilterChange?.(queryKey, newVal);
                }}
                onOptionResolved={(opt) => {
                  handleOptionResolved(queryKey, opt);
                  handleOptionResolved(typeKey, opt);
                }}
                label={itemConfig.label}
                placeholder={getFilterPlaceholder(itemConfig, typeKey)}
                isClearable
                disabled={Boolean(itemConfig.requiresCompany) && !company}
              />
            </Col>
          );
        })}

        {/* 3. Extra Custom Filters */}
        {renderedExtraFilters}
      </Row>

      {/* 4. Action Buttons (Direct child of FilterContainer so action extractor places it below cleanly) */}
      <FilterActionButtons
        preActions={preActions}
        showReset={totalFilterCount > 0 && showReset && Boolean(onResetFilters)}
        onReset={handleResetFilters}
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
