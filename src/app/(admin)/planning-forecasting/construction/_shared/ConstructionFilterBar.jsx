'use client';

import React from 'react';
import { Col, Row } from 'react-bootstrap';
import { UniversalDatePicker, UniversalSearchableDropdown } from '@/core';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';

const DATE_KEYS = new Set(['date_from', 'date_to', 'from_date', 'to_date']);

const ConstructionFilterBar = ({
  fields = [],
  filterKeys = null,
  activeFilterCount = 0,
  appliedFilters = [],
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
  const visibleFields = Array.isArray(filterKeys)
    ? fields.filter((f) => filterKeys.includes(f.queryParamKey))
    : fields;

  return (
    <FilterContainer
      activeFilterCount={activeFilterCount}
      appliedFilters={appliedFilters}
      onRemoveFilter={(key) => handleFilterChange(key, '')}
      className={className}
    >
      <Row className="align-items-end g-2">
        {visibleFields.map((field) => {
          const isDate = field.type === 'date' || DATE_KEYS.has(field.queryParamKey);
          const mdCol =
            colWidths[field.queryParamKey] ||
            field.col ||
            (isDate ? 2 : visibleFields.length >= 5 ? 2 : 3);
          return (
            <Col xs={12} md={mdCol} key={field.queryParamKey}>
              {isDate ? (
                <UniversalDatePicker
                  label={field.label}
                  value={field.value}
                  onChange={(e) => handleFilterChange(field.queryParamKey, e.target.value)}
                />
              ) : (
                <UniversalSearchableDropdown
                  label={field.label}
                  options={field.options}
                  fetchOptions={field.fetchOptions}
                  value={field.value}
                  onChange={(e) => handleFilterChange(field.queryParamKey, e.target.value)}
                  placeholder={field.placeholder}
                  showIcon={false}
                  disabled={field.disabled}
                  valueKey="value"
                  labelKey="label"
                  hasMore={field.hasMore}
                  nextUrl={field.nextUrl}
                />
              )}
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
