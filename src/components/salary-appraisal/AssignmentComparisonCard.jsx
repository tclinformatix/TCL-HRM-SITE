'use client';

import React from 'react';
import PropTypes from 'prop-types';
import { Card, Col, Table } from 'react-bootstrap';
import { AppBadge, IconifyIcon } from '@/core';
import { guideAnchor as buildGuideAnchor } from '@/guidance/anchor';

const COMPARISON_FIELDS = [
  {
    label: 'Designation',
    finalKey: 'final_designation',
    currentDetailsKey: 'current_designation_details',
    finalDetailsKey: 'final_designation_details',
    valueKey: 'title',
    fallbackEmployeeKey: 'employee_designation_name',
  },
  {
    label: 'Salary Structure',
    finalKey: 'final_salary_structure',
    currentDetailsKey: 'current_salary_structure_details',
    finalDetailsKey: 'final_salary_structure_details',
    valueKey: 'structure_name',
  },
  {
    label: 'Working Location',
    finalKey: 'final_working_location',
    currentDetailsKey: 'current_working_location_details',
    finalDetailsKey: 'final_working_location_details',
    valueKey: 'name',
  },
  {
    label: 'Department',
    finalKey: 'final_department',
    currentDetailsKey: 'current_department_details',
    finalDetailsKey: 'final_department_details',
    valueKey: 'name',
    fallbackEmployeeKey: 'employee_department_name',
  },
];

/**
 * Shared side-by-side comparison card between an employee's current
 * assignment and proposed salary-appraisal assignment.
 */
export default function AssignmentComparisonCard({
  details = {},
  colProps = { xl: 12 },
  guideAnchor,
  title = 'Assignment Progression Comparison',
  attributeLabel = 'Attribute',
  icon = 'solar:transfer-horizontal-broken',
}) {
  const employee = details?.employee_details;

  const rows = COMPARISON_FIELDS.map((field) => {
    const currentDetails = details?.[field.currentDetailsKey];
    const finalDetails = details?.[field.finalDetailsKey];
    const finalId = details?.[field.finalKey];
    const currentId = currentDetails?.id;

    const current =
      currentDetails?.[field.valueKey] ||
      (field.fallbackEmployeeKey ? employee?.[field.fallbackEmployeeKey] : undefined) ||
      '—';
    const proposed = finalDetails?.[field.valueKey] || '—';
    const comparable = Boolean(finalId && currentId);

    return {
      label: field.label,
      current,
      proposed,
      comparable,
      changed: Boolean(comparable && finalId !== currentId),
    };
  });

  const cardElement = (
    <Card className="border h-100 mb-0 shadow-none" {...buildGuideAnchor(guideAnchor)}>
      <Card.Header className="bg-transparent border-bottom py-3">
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
          <div className="d-flex align-items-center gap-2">
            <IconifyIcon icon={icon} className="text-primary fs-18 flex-shrink-0" />
            <h5 className="card-title mb-0 fs-14">{title}</h5>
          </div>
          <span className="text-muted fs-11">Current vs Proposed</span>
        </div>
      </Card.Header>
      <Card.Body className="p-0">
        {/* Desktop & tablet side-by-side table */}
        <div className="table-responsive d-none d-md-block">
          <Table hover className="table align-middle mb-0">
            <thead className="bg-body-tertiary text-muted fs-12">
              <tr>
                <th style={{ width: '25%' }}>{attributeLabel}</th>
                <th style={{ width: '37.5%' }}>Current Assignment</th>
                <th style={{ width: '37.5%' }}>Proposed Assignment</th>
              </tr>
            </thead>
            <tbody className="fs-13">
              {rows.map((row) => (
                <tr key={row.label}>
                  <td className="fw-semibold text-muted">{row.label}</td>
                  <td>
                    <span className="fw-medium text-body-emphasis">{row.current}</span>
                  </td>
                  <td>
                    <span className={row.changed ? 'fw-bold text-primary' : 'text-body-emphasis'}>
                      {row.proposed}
                    </span>
                    {row.changed && (
                      <AppBadge variant="primary" size="sm" className="ms-2">
                        Changed
                      </AppBadge>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>

        {/* Mobile stacked comparison list */}
        <div className="d-md-none">
          {rows.map((row, idx) => (
            <div key={row.label} className={`p-3 ${idx > 0 ? 'border-top' : ''}`}>
              <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                <span className="fw-semibold text-muted fs-12 text-uppercase">{row.label}</span>
                {row.changed ? (
                  <AppBadge variant="primary" size="sm">Changed</AppBadge>
                ) : row.comparable ? (
                  <span className="text-muted fs-11">Unchanged</span>
                ) : null}
              </div>
              <div className="d-flex flex-column gap-1 fs-13">
                <div className="d-flex justify-content-between gap-2">
                  <span className="text-muted fs-12 flex-shrink-0">Current:</span>
                  <span className="text-body-emphasis text-end text-break">{row.current}</span>
                </div>
                <div className="d-flex justify-content-between gap-2">
                  <span className="text-muted fs-12 flex-shrink-0">Proposed:</span>
                  <span className={`text-end text-break ${row.changed ? 'fw-bold text-primary' : 'text-body-emphasis'}`}>
                    {row.proposed}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card.Body>
    </Card>
  );

  return colProps ? <Col {...colProps}>{cardElement}</Col> : cardElement;
}

AssignmentComparisonCard.propTypes = {
  details: PropTypes.object,
  colProps: PropTypes.object,
  guideAnchor: PropTypes.string,
  title: PropTypes.string,
  attributeLabel: PropTypes.string,
  icon: PropTypes.string,
};
