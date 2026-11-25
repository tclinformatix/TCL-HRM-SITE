'use client';

import React from 'react';
import PropTypes from 'prop-types';
import { Card, Col, Table } from 'react-bootstrap';
import { AppBadge, IconifyIcon, formatCurrency } from '@/core';
import { salaryDirectionMeta } from '../utils/actionTypes';

/**
 * AppraisalTransitionCard
 *
 * Side-by-side transition table comparing current vs proposed placement
 * and compensation adjustments for an employee.
 */
export default function AppraisalTransitionCard({ details = {}, colProps = { xl: 12 } }) {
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

  const cardElement = (
    <Card className="border h-100 mb-0 shadow-none">
      <Card.Header className="bg-transparent border-bottom py-3">
        <div className="d-flex align-items-center justify-content-between">
          <div className="d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:transfer-horizontal-broken" className="text-primary fs-18" />
            <h5 className="card-title mb-0 fs-14">Position & Structure Transition Comparison</h5>
          </div>
          <span className="text-muted fs-11">Current vs Proposed</span>
        </div>
      </Card.Header>
      <Card.Body className="p-0">
        <div className="table-responsive">
          <Table hover className="table align-middle mb-0">
            <thead className="bg-light-subtle text-muted fs-12">
              <tr>
                <th style={{ width: '25%' }}>Specification</th>
                <th style={{ width: '35%' }}>Current Placement</th>
                <th style={{ width: '30%' }}>Final / Proposed Placement</th>
                <th style={{ width: '10%' }} className="text-center">Status</th>
              </tr>
            </thead>
            <tbody className="fs-13">
              {/* Designation */}
              <tr>
                <td className="fw-semibold text-muted">Designation</td>
                <td className="text-dark">{currentDesig || <span className="text-muted">—</span>}</td>
                <td className={isDesigChanged ? 'fw-bold text-primary' : 'text-dark'}>
                  {proposedDesig || <span className="text-muted">—</span>}
                </td>
                <td className="text-center">
                  {isDesigChanged ? (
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
                  )}
                </td>
              </tr>

              {/* Salary Structure */}
              <tr>
                <td className="fw-semibold text-muted">Salary Structure</td>
                <td className="text-dark">{currentStructure || <span className="text-muted">—</span>}</td>
                <td className={isStructureChanged ? 'fw-bold text-primary' : 'text-dark'}>
                  {proposedStructure || <span className="text-muted">—</span>}
                </td>
                <td className="text-center">
                  {isStructureChanged ? (
                    <AppBadge variant="warning" size="sm">
                      Revised
                    </AppBadge>
                  ) : (
                    <span className="text-muted fs-12">Unchanged</span>
                  )}
                </td>
              </tr>

              {/* Working Location */}
              <tr>
                <td className="fw-semibold text-muted">Working Location</td>
                <td className="text-dark">{currentLocation || <span className="text-muted">—</span>}</td>
                <td className={isLocationChanged ? 'fw-bold text-primary' : 'text-dark'}>
                  {proposedLocation || <span className="text-muted">—</span>}
                </td>
                <td className="text-center">
                  {isLocationChanged ? (
                    <AppBadge variant="primary" size="sm">
                      Transferred
                    </AppBadge>
                  ) : (
                    <span className="text-muted fs-12">Unchanged</span>
                  )}
                </td>
              </tr>

              {/* Department */}
              <tr>
                <td className="fw-semibold text-muted">Department</td>
                <td className="text-dark">{currentDept || <span className="text-muted">—</span>}</td>
                <td className={isDeptChanged ? 'fw-bold text-primary' : 'text-dark'}>
                  {proposedDept || <span className="text-muted">—</span>}
                </td>
                <td className="text-center">
                  {isDeptChanged ? (
                    <AppBadge variant="info" size="sm">
                      Reassigned
                    </AppBadge>
                  ) : (
                    <span className="text-muted fs-12">Unchanged</span>
                  )}
                </td>
              </tr>

              {/* Base Salary */}
              <tr>
                <td className="fw-semibold text-muted">Base Salary</td>
                <td className="text-dark font-monospace">
                  {formatCurrency(details?.current_salary)}
                </td>
                <td className={`fw-bold text-${salaryDirection.color} font-monospace`}>
                  {formatCurrency(details?.final_salary)}
                </td>
                <td className="text-center">
                  {salaryUnchanged ? (
                    <span className="text-muted fs-12">Unchanged</span>
                  ) : (
                    <AppBadge
                      variant={salaryDirection.color}
                      size="sm"
                      className="font-monospace"
                    >
                      {salaryDirection.sign}
                      {parseFloat(details?.change_by || 0).toFixed(2)}%
                    </AppBadge>
                  )}
                </td>
              </tr>
            </tbody>
          </Table>
        </div>
      </Card.Body>
    </Card>
  );

  return colProps ? <Col {...colProps}>{cardElement}</Col> : cardElement;
}

AppraisalTransitionCard.propTypes = {
  details: PropTypes.object,
  colProps: PropTypes.object,
};
