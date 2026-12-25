'use client';

import React, { useState, useEffect } from 'react';
import { Col } from 'react-bootstrap';
import { guideAnchor } from '@/core';

/**
 * Custom debounced numeric range filters for Salary Grades (Min & Max Salary)
 */
export default function SalaryGradeExtraFilters({ filterValues = {}, onFilterChange }) {
  const [minSalary, setMinSalary] = useState(filterValues.min_salary ?? '');
  const [maxSalary, setMaxSalary] = useState(filterValues.max_salary ?? '');

  useEffect(() => {
    setMinSalary(filterValues.min_salary ?? '');
  }, [filterValues.min_salary]);

  useEffect(() => {
    setMaxSalary(filterValues.max_salary ?? '');
  }, [filterValues.max_salary]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (minSalary !== (filterValues.min_salary ?? '')) {
        onFilterChange?.('min_salary', minSalary);
      }
    }, 450);
    return () => clearTimeout(timer);
  }, [minSalary, filterValues.min_salary, onFilterChange]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (maxSalary !== (filterValues.max_salary ?? '')) {
        onFilterChange?.('max_salary', maxSalary);
      }
    }, 450);
    return () => clearTimeout(timer);
  }, [maxSalary, filterValues.max_salary, onFilterChange]);

  return (
    <>
      <Col xs={12} xl={3} lg={3} md={6} {...guideAnchor('salary-grade.filters.min_salary')}>
        <div className="d-flex flex-column">
          <label className="form-label fs-13 fw-semibold">Min Salary</label>
          <input
            type="number"
            className="form-control"
            placeholder="Min Salary (≥ ৳)"
            value={minSalary}
            onChange={(e) => setMinSalary(e.target.value)}
          />
        </div>
      </Col>
      <Col xs={12} xl={3} lg={3} md={6} {...guideAnchor('salary-grade.filters.max_salary')}>
        <div className="d-flex flex-column">
          <label className="form-label fs-13 fw-semibold">Max Salary</label>
          <input
            type="number"
            className="form-control"
            placeholder="Max Salary (≤ ৳)"
            value={maxSalary}
            onChange={(e) => setMaxSalary(e.target.value)}
          />
        </div>
      </Col>
    </>
  );
}
