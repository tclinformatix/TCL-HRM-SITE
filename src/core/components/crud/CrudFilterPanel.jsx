'use client';

import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { Card, CardHeader, CardBody, Row, Col, Collapse, Modal } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppBadge from '@/components/ui/AppBadge';
import GlobalDropdown from '@/components/form/GlobalDropdown';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import { getDropdownConfig, smartHumanizeLabel } from '@/config/dropdownRegistry';
import { getFilterPlaceholder } from '@/utils/filter';
import { guideAnchor, subAnchor } from '@/guidance/anchor';
import { readEventValue } from '../../utils/handleFormError';

/**
 * CrudFilterPanel
 *
 * Clean, lightweight, decoupled filter card.
 * Does ONE job: renders filter dropdowns in a collapsible card.
 * If totalFilterCount === 0 (no filters on the page), returns null cleanly.
 * Zero action buttons inside, zero AST tree-extraction hacks.
 *
 * @param {object} props
 * @param {object} [props.config={}] - Module configuration
 * @param {string} [props.company=''] - Selected company ID
 * @param {Function} [props.onCompanyChange] - Company change handler
 * @param {Array} [props.companyOptions=[]] - Available company options
 * @param {object} [props.filterValues={}] - Active filter values dictionary
 * @param {Function} [props.onFilterChange] - Handler for filter parameter change
 * @param {Function} [props.utilsApi] - Utils API endpoint for dropdown options
 * @param {number} [props.totalFilterCount] - Explicit filter count override
 * @param {React.ReactNode} [props.extraFilters] - Custom extra filter controls
 * @param {boolean} [props.defaultCollapsed=true] - Initial collapsed state (defaults to true)
 */
const EMPTY_OBJECT = {};
const EMPTY_ARRAY = [];

export default function CrudFilterPanel({
  config = EMPTY_OBJECT,
  company = '',
  onCompanyChange,
  companyOptions = EMPTY_ARRAY,
  filterValues = EMPTY_OBJECT,
  onFilterChange,
  onResetFilters,
  utilsApi,
  totalFilterCount,
  extraFilters = null,
  defaultCollapsed = true,
  guideId,
  guideFilterAliases,
}) {
  const filterKeys = config.filterKeys || [];
  const initialCollapsed =
    defaultCollapsed !== undefined
      ? defaultCollapsed
      : config?.defaultCollapsedFilters !== undefined
      ? config.defaultCollapsedFilters
      : true;

  const [collapsed, setCollapsed] = useState(initialCollapsed);
  const [showMobileModal, setShowMobileModal] = useState(false);
  const [filterLabels, setFilterLabels] = useState({});

  const handleOptionResolved = useCallback((key, opt) => {
    if (!opt || !opt.label) return;
    setFilterLabels((prev) => {
      if (prev[key] === opt.label) return prev;
      return { ...prev, [key]: opt.label };
    });
  }, []);

  const handleRemoveFilter = useCallback((key) => {
    setFilterLabels((prev) => {
      const next = { ...prev };
      delete next[key];
      const itemCfg = getDropdownConfig(key);
      if (itemCfg?.queryParamKey) delete next[itemCfg.queryParamKey];
      return next;
    });
    onFilterChange?.(key, '');
  }, [onFilterChange]);

  // Clean up resolved labels when all filterValues are empty
  useEffect(() => {
    const hasActiveValues = Object.values(filterValues).some(
      (v) => v !== undefined && v !== null && v !== ''
    );
    if (!hasActiveValues) {
      setFilterLabels((prev) => (Object.keys(prev).length === 0 ? prev : EMPTY_OBJECT));
    }
  }, [filterValues]);

  // Determine company filter visibility (auto-hides when single or 0 company)
  const isCompanyFilterVisible = companyOptions && companyOptions.length > 1;
  const companyCount = isCompanyFilterVisible ? 1 : 0;

  // Flatten extra filters safely
  const extraFilterNodes = useMemo(() => {
    if (!extraFilters) return [];
    const flattenNodes = (node) => {
      if (!node) return [];
      if (Array.isArray(node)) return node.flatMap(flattenNodes);
      if (React.isValidElement(node) && node.type === React.Fragment) {
        return flattenNodes(node.props.children);
      }
      return [node];
    };
    return flattenNodes(extraFilters);
  }, [extraFilters]);

  const effectiveTotalCount =
    totalFilterCount !== undefined
      ? totalFilterCount
      : companyCount + filterKeys.length + extraFilterNodes.length;

  // Active filters list for display badges with resolved human-readable labels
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

  // If there are zero filters for this module, DO NOT RENDER ANYTHING
  if (effectiveTotalCount === 0) {
    return null;
  }

  const isFiveFilterLayout = effectiveTotalCount === 5;

  const renderFilterFields = (isModal = false) => (
    <Row className={`align-items-end g-2 ${!isModal && isFiveFilterLayout ? 'crud-filter-row-5' : ''}`}>
      {/* 1. Global Company Selector */}
      {isCompanyFilterVisible && (() => {
        const companyAnchor = guideFilterAliases?.company || config?.guideFilterAliases?.company || 'company';
        const companyGuideProps = !isModal
          ? companyAnchor.includes('.')
            ? guideAnchor(companyAnchor)
            : subAnchor(guideId, companyAnchor)
          : {};
        return (
        <Col
          xs={12}
          xl={isModal ? 12 : 3}
          lg={isModal ? 12 : 3}
          md={isModal ? 12 : 6}
          {...companyGuideProps}
        >
          <GlobalDropdown
            type="company"
            options={companyOptions}
            value={company}
            onChange={(val) => onCompanyChange?.(readEventValue(val))}
            valueKey="id"
            label="Company"
            placeholder="Select Company"
            required
            isClearable={false}
          />
        </Col>
        );
      })()}

      {/* 2. Registered Filter Keys from moduleConfig */}
      {filterKeys.map((typeKey) => {
        const itemConfig = getDropdownConfig(typeKey) || {};
        const queryKey = itemConfig.queryParamKey || typeKey;
        const filterAnchorKey =
          guideFilterAliases?.[typeKey] ||
          config?.guideFilterAliases?.[typeKey] ||
          typeKey;
        const filterGuideProps = !isModal
          ? filterAnchorKey.includes('.')
            ? guideAnchor(filterAnchorKey)
            : subAnchor(guideId, filterAnchorKey)
          : {};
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
          let minVal = typeof itemConfig.min === 'function' ? itemConfig.min() : itemConfig.min;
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

          let maxVal = typeof itemConfig.max === 'function' ? itemConfig.max() : itemConfig.max;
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
            <Col
              key={typeKey}
              xs={12}
              xl={isModal ? 12 : 3}
              lg={isModal ? 12 : 3}
              md={isModal ? 12 : 6}
              {...filterGuideProps}
            >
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

        const resolvedDependencies = itemConfig.optionalDependencies
          ? Object.entries(itemConfig.optionalDependencies).reduce((acc, [depKey, paramKey]) => {
              const val = filterValues[paramKey] || filterValues[depKey];
              if (val !== undefined && val !== null && val !== '') {
                acc[depKey] = val;
              }
              return acc;
            }, {})
          : undefined;

        return (
          <Col
            key={typeKey}
            xs={12}
            xl={isModal ? 12 : 3}
            lg={isModal ? 12 : 3}
            md={isModal ? 12 : 6}
            {...filterGuideProps}
          >
            <GlobalDropdown
              type={typeKey}
              utilsApi={utilsApi}
              lookupFn={config?.filterLookups?.[typeKey]}
              protocol={config?.filterLookups?.[typeKey] ? 'lookup' : config?.utilsMode}
              companyId={company}
              companyParamKey={config?.companyParamKey}
              dependencies={resolvedDependencies}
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
      {extraFilterNodes.map((child, idx) => {
        if (!React.isValidElement(child)) return child;
        const isCol =
          child.type === Col ||
          (typeof child.props?.className === 'string' &&
            /(^|\s)col(?:-(?:xs|sm|md|lg|xl|xxl))?(?:-(?:[1-9]|1[0-2]|auto))?(\s|$)/.test(
              child.props.className
            ));

        if (isCol) {
          return child.key != null
            ? child
            : React.cloneElement(child, { key: `extra-filter-${idx}` });
        }

        return (
          <Col key={`extra-filter-${idx}`} xs={12} xl={isModal ? 12 : 3} lg={isModal ? 12 : 3} md={isModal ? 12 : 6}>
            {child}
          </Col>
        );
      })}
    </Row>
  );

  return (
    <>
      {/* Desktop View: Collapsible Card (>= md) */}
      <Card className="mb-2 border d-none d-md-block">
        <CardHeader
          className="py-2 border-bottom cursor-pointer select-none"
          onClick={() => setCollapsed((prev) => !prev)}
        >
          <div className="d-flex align-items-center justify-content-between gap-2">
            <div className="d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:filter-broken" className="fs-16 text-primary" />
              <span className="fw-medium">Filters</span>
              {appliedFilters.length > 0 && (
                <AppBadge variant="primary" size="sm" pill>
                  {appliedFilters.length} active
                </AppBadge>
              )}
            </div>

            <div className="d-flex align-items-center gap-2">
              {/* Show active filter badges when collapsed */}
              {collapsed && appliedFilters.length > 0 && (
                <div className="d-flex align-items-center gap-1 flex-wrap">
                  {appliedFilters.map((f) => (
                    <AppBadge
                      key={f.key}
                      variant="secondary"
                      size="sm"
                      className="py-1 px-2 d-inline-flex align-items-center gap-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <span>
                        {f.label}: {f.value}
                      </span>
                      <IconifyIcon
                        icon="solar:close-circle-bold"
                        className="fs-14 text-secondary cursor-pointer"
                        onClick={() => handleRemoveFilter(f.key)}
                      />
                    </AppBadge>
                  ))}
                </div>
              )}
              <IconifyIcon
                icon={collapsed ? 'solar:alt-arrow-down-broken' : 'solar:alt-arrow-up-broken'}
                className="fs-16 text-muted"
              />
            </div>
          </div>
        </CardHeader>

        <Collapse in={!collapsed}>
          <div>
            <CardBody className="p-3">
              {renderFilterFields(false)}
            </CardBody>
          </div>
        </Collapse>
      </Card>

      {/* Mobile View: Compact Trigger Bar + Modal (< md) */}
      <div className="d-md-none mb-1">
        <div
          className="d-flex align-items-center justify-content-between gap-2 py-1 px-2 bg-light-subtle border rounded-pill"
          style={{ minHeight: '30px' }}
        >
          <button
            type="button"
            className="btn btn-xs btn-outline-secondary d-inline-flex align-items-center gap-1 rounded-pill py-0 px-2 flex-shrink-0"
            style={{ height: '24px', fontSize: '0.72rem', minHeight: '24px' }}
            onClick={() => setShowMobileModal(true)}
          >
            <IconifyIcon icon="solar:filter-broken" className="text-primary" style={{ fontSize: '12px' }} />
            <span className="fw-medium">Filters</span>
            {appliedFilters.length > 0 && (
              <AppBadge variant="primary" size="sm" pill className="py-0 px-1" style={{ fontSize: '9.5px', lineHeight: '1.2' }}>
                {appliedFilters.length}
              </AppBadge>
            )}
          </button>

          {appliedFilters.length > 0 ? (
            <div className="d-flex align-items-center gap-1 flex-wrap overflow-hidden justify-content-end min-w-0">
              {appliedFilters.slice(0, 2).map((f) => (
                <AppBadge
                  key={f.key}
                  variant="secondary"
                  size="sm"
                  className="py-0 px-1.5 d-inline-flex align-items-center gap-1"
                  style={{ fontSize: '10.5px', height: '20px' }}
                >
                  <span className="text-truncate" style={{ maxWidth: appliedFilters.length === 1 ? '170px' : '110px' }}>
                    {f.label}: {f.value}
                  </span>
                  <IconifyIcon
                    icon="solar:close-circle-bold"
                    className="text-secondary cursor-pointer flex-shrink-0 ms-1"
                    style={{ fontSize: '11px' }}
                    onClick={() => handleRemoveFilter(f.key)}
                  />
                </AppBadge>
              ))}
              {appliedFilters.length > 2 && (
                <span className="text-muted" style={{ fontSize: '10px' }}>+{appliedFilters.length - 2}</span>
              )}
            </div>
          ) : (
            <span className="text-muted pe-1" style={{ fontSize: '0.68rem' }}>No active filters</span>
          )}
        </div>

        {/* Mobile Filter Modal (rendered only when open for SSR portal safety) */}
        {showMobileModal && (
          <Modal
            show={showMobileModal}
            onHide={() => setShowMobileModal(false)}
            centered
            size="sm"
          >
            <Modal.Header closeButton className="py-2.5 px-3">
              <Modal.Title className="fs-15 fw-semibold d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:filter-broken" className="text-primary fs-18" />
                <span>Filters</span>
                {appliedFilters.length > 0 && (
                  <AppBadge variant="primary" size="sm" pill>
                    {appliedFilters.length} active
                  </AppBadge>
                )}
              </Modal.Title>
            </Modal.Header>
            <Modal.Body className="p-3">
              {renderFilterFields(true)}
            </Modal.Body>
            <Modal.Footer className="py-2 px-3 d-flex justify-content-between align-items-center">
              {appliedFilters.length > 0 ? (
                <button
                  type="button"
                  className="btn btn-sm btn-link text-danger p-0 text-decoration-none"
                  onClick={() => {
                    setFilterLabels({});
                    if (typeof onResetFilters === 'function') {
                      onResetFilters();
                      return;
                    }
                    filterKeys.forEach((typeKey) => {
                      const itemConfig = getDropdownConfig(typeKey) || {};
                      const queryKey = itemConfig.queryParamKey || typeKey;
                      if (filterValues[queryKey]) {
                        onFilterChange?.(queryKey, '');
                      }
                    });
                  }}
                >
                  Clear all
                </button>
              ) : <div />}
              <button
                type="button"
                className="btn btn-sm btn-primary rounded-pill px-3"
                onClick={() => setShowMobileModal(false)}
              >
                Apply Filters
              </button>
            </Modal.Footer>
          </Modal>
        )}
      </div>
    </>
  );
}
