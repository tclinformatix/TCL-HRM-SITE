'use client';

import React from 'react';
import PropTypes from 'prop-types';
import { Card, Col, Table } from 'react-bootstrap';
import { AppBadge, IconifyIcon, formatCurrency } from '@/core';
import { guideAnchor as buildGuideAnchor } from '@/guidance/anchor';
import { salaryDirectionMeta } from '../utils/actionTypes';

/**
 * AppraisalTransitionCard
 *
 * Side-by-side transition table comparing current vs proposed placement
 * and compensation adjustments for an employee.
 */
export default function AppraisalTransitionCard({
  details = {},
  colProps = { xl: 12 },
  guideAnchor,
}) {
  const emp = details?.employee_details || {};
  const isIncrement = (details?.appraisal_type || '').toLowerCase() === 'increment';
  const isDecrement = (details?.appraisal_type || '').toLowerCase() === 'decrement';
  const salaryUnchanged = !isIncrement && !isDecrement;
  const salaryDirection = salaryDirectionMeta(
    details?.appraisal_type,
    details?.appraisal_type_display
  );

  // Designation
  const currentDesig =
    details?.current_designation_details?.title || emp.employee_designation_name;
  const proposedDesig = details?.final_designation_details?.title;
  const isDesigChanged = Boolean(
    details?.current_designation_details?.id &&
      details?.final_designation_details?.id &&
      details.current_designation_details.id !== details.final_designation_details.id
  );

  // Salary Structure
  const currentStructure =
    details?.current_salary_structure_details?.structure_name;
  const proposedStructure =
    details?.final_salary_structure_details?.structure_name;
  const isStructureChanged = Boolean(
    details?.current_salary_structure_details?.id &&
      details?.final_salary_structure_details?.id &&
      details.current_salary_structure_details.id !== details.final_salary_structure_details.id
  );

  // Location
  const currentLocation =
    details?.current_working_location_details?.name;
  const proposedLocation =
    details?.final_working_location_details?.name;
  const isLocationChanged = Boolean(
    details?.current_working_location_details?.id &&
      details?.final_working_location_details?.id &&
      details.current_working_location_details.id !== details.final_working_location_details.id
  );

  // Department
  const currentDept =
    details?.current_department_details?.name || emp.employee_department_name;
  const proposedDept =
    details?.final_department_details?.name;
  const isDeptChanged = Boolean(
    details?.current_department_details?.id &&
      details?.final_department_details?.id &&
      details.current_department_details.id !== details.final_department_details.id
  );

  const desigBadge = isDesigChanged ? (
    <AppBadge
      variant={
        details?.action_type === 'demotion'
          ? 'danger'
          : details?.action_type === 'promotion'
            ? 'success'
            : 'info'
      }
      size="sm"
    >
      {details?.action_type === 'demotion'
        ? 'Demoted'
        : details?.action_type === 'promotion'
          ? 'Promoted'
          : 'Changed'}
    </AppBadge>
  ) : (
    <span className="text-muted fs-12">Unchanged</span>
  );

  const salaryBadge = salaryUnchanged ? (
    <span className="text-muted fs-12">Unchanged</span>
  ) : (
    <AppBadge variant={salaryDirection.color} size="sm" className="font-monospace">
      {salaryDirection.sign}
      {parseFloat(details?.change_by || 0).toFixed(2)}%
    </AppBadge>
  );

  const rows = [
    {
      label: 'Designation',
      current: currentDesig || '—',
      proposed: proposedDesig || '—',
      changed: isDesigChanged,
      proposedClass: isDesigChanged ? 'fw-bold text-primary' : 'text-body-emphasis',
      status: desigBadge,
    },
    {
      label: 'Salary Structure',
      current: currentStructure || '—',
      proposed: proposedStructure || '—',
      changed: isStructureChanged,
      proposedClass: isStructureChanged ? 'fw-bold text-primary' : 'text-body-emphasis',
      status: isStructureChanged ? (
        <AppBadge variant="warning" size="sm">Revised</AppBadge>
      ) : (
        <span className="text-muted fs-12">Unchanged</span>
      ),
    },
    {
      label: 'Working Location',
      current: currentLocation || '—',
      proposed: proposedLocation || '—',
      changed: isLocationChanged,
      proposedClass: isLocationChanged ? 'fw-bold text-primary' : 'text-body-emphasis',
      status: isLocationChanged ? (
        <AppBadge variant="primary" size="sm">Transferred</AppBadge>
      ) : (
        <span className="text-muted fs-12">Unchanged</span>
      ),
    },
    {
      label: 'Department',
      current: currentDept || '—',
      proposed: proposedDept || '—',
      changed: isDeptChanged,
      proposedClass: isDeptChanged ? 'fw-bold text-primary' : 'text-body-emphasis',
      status: isDeptChanged ? (
        <AppBadge variant="info" size="sm">Reassigned</AppBadge>
      ) : (
        <span className="text-muted fs-12">Unchanged</span>
      ),
    },
    {
      label: 'Base Salary',
      current: formatCurrency(details?.current_salary),
      proposed: formatCurrency(details?.final_salary),
      changed: !salaryUnchanged,
      currentClass: 'text-body-emphasis font-monospace',
      proposedClass: `fw-bold text-${salaryDirection.color} font-monospace`,
      status: salaryBadge,
    },
  ];

  const cardElement = (
    <Card className="border h-100 mb-0 shadow-none" {...buildGuideAnchor(guideAnchor)}>
      <Card.Header className="bg-transparent border-bottom py-3">
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
          <div className="d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:transfer-horizontal-broken" className="text-primary fs-18 flex-shrink-0" />
            <h5 className="card-title mb-0 fs-14">Position & Structure Transition Comparison</h5>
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
                <th style={{ width: '25%' }}>Specification</th>
                <th style={{ width: '35%' }}>Current Placement</th>
                <th style={{ width: '30%' }}>Final / Proposed Placement</th>
                <th style={{ width: '10%' }} className="text-center">Status</th>
              </tr>
            </thead>
            <tbody className="fs-13">
              {rows.map((row) => (
                <tr key={row.label}>
                  <td className="fw-semibold text-muted">{row.label}</td>
                  <td className={row.currentClass || 'text-body-emphasis'}>{row.current}</td>
                  <td className={row.proposedClass}>{row.proposed}</td>
                  <td className="text-center">{row.status}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>

        {/* Mobile stacked transition list */}
        <div className="d-md-none">
          {rows.map((row, idx) => (
            <div key={row.label} className={`p-3 ${idx > 0 ? 'border-top' : ''}`}>
              <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                <span className="fw-semibold text-muted fs-12 text-uppercase">{row.label}</span>
                {row.status}
              </div>
              <div className="d-flex flex-column gap-1 fs-13">
                <div className="d-flex justify-content-between gap-2">
                  <span className="text-muted fs-12 flex-shrink-0">Current:</span>
                  <span className={`text-end text-break ${row.currentClass || 'text-body-emphasis'}`}>
                    {row.current}
                  </span>
                </div>
                <div className="d-flex justify-content-between gap-2">
                  <span className="text-muted fs-12 flex-shrink-0">Proposed:</span>
                  <span className={`text-end text-break ${row.proposedClass}`}>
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

AppraisalTransitionCard.propTypes = {
  details: PropTypes.object,
  colProps: PropTypes.object,
  guideAnchor: PropTypes.string,
};
