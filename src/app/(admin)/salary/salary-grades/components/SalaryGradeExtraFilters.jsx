'use client';

import React, { useState, useEffect } from 'react';
import { Col } from 'react-bootstrap';
import { guideAnchor } from '@/core';

/**
 * Single debounced numeric salary filter field.
 * Render each instance as a direct child of a Fragment passed to CrudListPage `extraFilters`
 * so CrudFilterPanel places each field in its own responsive grid column.
 */
export function SalaryGradeFilterField({
  label,
  placeholder,
  filterKey,
  value = '',
  onFilterChange,
  anchor,
}) {
  const [localValue, setLocalValue] = useState(value ?? '');

  useEffect(() => {
    setLocalValue(value ?? '');
  }, [value]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (localValue !== (value ?? '')) {
        onFilterChange?.(filterKey, localValue);
      }
    }, 450);
    return () => clearTimeout(timer);
  }, [localValue, value, filterKey, onFilterChange]);

  return (
    <div className="d-flex flex-column" {...(anchor ? guideAnchor(anchor) : {})}>
      <label className="form-label fs-13 fw-semibold">{label}</label>
      <input
        type="number"
        className="form-control"
        placeholder={placeholder}
        value={localValue}
        onChange={(e) => setLocalValue(e.target.value)}
      />
    </div>
  );
}

/**
 * Custom debounced numeric range filters for Salary Grades (Min & Max Salary)
 */
export default function SalaryGradeExtraFilters({ filterValues = {}, onFilterChange }) {
  return (
    <>
      <Col xs={12} xl={3} lg={3} md={6}>
        <SalaryGradeFilterField
          label="Min Salary"
          placeholder="Min Salary (≥ ৳)"
          filterKey="min_salary"
          value={filterValues.min_salary}
          onFilterChange={onFilterChange}
          anchor="salary-grade.filters.min_salary"
        />
      </Col>
      <Col xs={12} xl={3} lg={3} md={6}>
        <SalaryGradeFilterField
          label="Max Salary"
          placeholder="Max Salary (≤ ৳)"
          filterKey="max_salary"
          value={filterValues.max_salary}
          onFilterChange={onFilterChange}
          anchor="salary-grade.filters.max_salary"
        />
      </Col>
    </>
  );
}
