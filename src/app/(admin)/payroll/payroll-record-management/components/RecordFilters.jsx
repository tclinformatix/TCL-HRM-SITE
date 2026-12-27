'use client';

import React, { useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import FilterContainer from '@/components/ui/FilterContainer';
import { GlobalDropdown, UniversalDatePicker, formatDateText } from '@/core';
import { payrollRecordApi } from '../utils/payrollRecordApi';

const labelOf = (field, value, names) =>
  field.options?.find((option) => option.value === value)?.label ||
  (field.date ? formatDateText(value) : names[field.key]) ||
  value;

/**
 * The filters a tab offers. Each field is a registry dropdown (`type`), a fixed list
 * (`options`) or a date (`date: true`).
 */
export default function RecordFilters({ companyId, fields, list }) {
  const [names, setNames] = useState({});
  const { activeFilters, activeFilterCount, handleFilterChange, handleClearFilters } = list;

  const appliedFilters = fields
    .filter((field) => activeFilters[field.key])
    .map((field) => ({
      key: field.key,
      label: field.label,
      value: labelOf(field, activeFilters[field.key], names),
    }));

  return (
    <FilterContainer
      activeFilterCount={activeFilterCount}
      appliedFilters={appliedFilters}
      onRemoveFilter={(key) => handleFilterChange(key, '')}
      onClearFilters={handleClearFilters}
      sticky={false}
    >
      <Row className="g-3">
        {fields.map((field) => (
          <Col key={field.key} xs={12} sm={6} lg={3}>
            {field.date ? (
              <>
                <label className="form-label fs-13 fw-semibold">{field.label}</label>
                <UniversalDatePicker
                  name={field.key}
                  value={activeFilters[field.key] || ''}
                  onChange={(event) => handleFilterChange(field.key, event)}
                />
              </>
            ) : (
              <GlobalDropdown
                type={field.type}
                options={field.options}
                utilsApi={field.options ? undefined : payrollRecordApi.getUtils}
                companyId={companyId}
                extraParams={field.params}
                label={field.label}
                placeholder={field.placeholder}
                value={activeFilters[field.key] || ''}
                onChange={(value) => handleFilterChange(field.key, value)}
                onOptionResolved={(option) =>
                  setNames((current) =>
                    current[field.key] === option.label
                      ? current
                      : { ...current, [field.key]: option.label }
                  )
                }
              />
            )}
          </Col>
        ))}
      </Row>
    </FilterContainer>
  );
}
