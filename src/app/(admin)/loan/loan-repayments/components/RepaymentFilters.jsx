'use client';

import React, { useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import FilterContainer from '@/components/ui/FilterContainer';
import { GlobalDropdown, UniversalDatePicker, formatDateText, guideAnchor } from '@/core';
import { loanRepaymentApi } from '../utils/loanRepaymentApi';

/** Filters every tab offers, by who owes the loan. */
export const WHO_FIELDS = [
  { key: 'location_id', type: 'location', label: 'Location', placeholder: 'All locations' },
  { key: 'department_id', type: 'department', label: 'Department', placeholder: 'All departments' },
  { key: 'employee_id', type: 'employee', label: 'Employee', placeholder: 'All employees' },
  { key: 'loan_type_id', type: 'loan_type', label: 'Loan Type', placeholder: 'All loan types' },
];

export const DATE_FIELDS = [
  { key: 'date_from', label: 'From', date: true },
  { key: 'date_to', label: 'To', date: true },
];

const shownValue = (field, value, names) =>
  field.options?.find((option) => option.value === value)?.label ||
  (field.date ? formatDateText(value) : names[field.key]) ||
  value;

/**
 * @param {Array<{key, label, type?, options?, date?, placeholder?}>} props.fields
 * @param {object} props.list - from `useWorkspaceList`
 */
export default function RepaymentFilters({ companyId, fields, list, guideId }) {
  const [names, setNames] = useState({});
  const { activeFilters, activeFilterCount, handleFilterChange, handleClearFilters } = list;

  return (
    <div {...guideAnchor(guideId)}>
      <FilterContainer
        activeFilterCount={activeFilterCount}
        appliedFilters={fields
          .filter((field) => activeFilters[field.key])
          .map((field) => ({
            key: field.key,
            label: field.label,
            value: shownValue(field, activeFilters[field.key], names),
          }))}
        onRemoveFilter={(key) => handleFilterChange(key, '')}
        onClearFilters={handleClearFilters}
        defaultCollapsed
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
                  utilsApi={field.options ? undefined : loanRepaymentApi.getUtils}
                  companyId={companyId}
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
    </div>
  );
}
