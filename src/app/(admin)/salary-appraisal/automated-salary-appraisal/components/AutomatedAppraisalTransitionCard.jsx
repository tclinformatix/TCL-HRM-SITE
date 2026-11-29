'use client';

import React, { useState } from 'react';
import PropTypes from 'prop-types';
import { Badge, Card, Col, Collapse, Table } from 'react-bootstrap';
import { IconifyIcon, formatCurrency } from '@/core';

/**
 * AutomatedAppraisalTransitionCard
 *
 * Side-by-side transition table comparing current vs proposed placement
 * and compensation adjustments for an automated policy appraisal.
 * Direct access from API response contracts without defensive fallback guessing ladders.
 */
export default function AutomatedAppraisalTransitionCard({
  details = {},
  colProps = { xl: 12 },
  collapsible = true,
  defaultCollapsed = false,
}) {
  const [isCollapsed, setIsCollapsed] = useState(defaultCollapsed);

  const isIncrement = details?.appraisal_type === 'increment';
  const isDecrement = details?.appraisal_type === 'decrement';

  // Designation
  const currentDesig = details?.current_designation_details?.title;
  const proposedDesig = details?.final_designation_details?.title;
  const isDesigChanged = Boolean(
    details?.current_designation_details?.id &&
      details?.final_designation_details?.id &&
      details.current_designation_details.id !== details.final_designation_details.id
  );

  // Salary Structure
  const currentStructure = details?.current_salary_structure_details?.structure_name;
  const proposedStructure = details?.final_salary_structure_details?.structure_name;
  const isStructureChanged = Boolean(
    details?.current_salary_structure_details?.id &&
      details?.final_salary_structure_details?.id &&
      details.current_salary_structure_details.id !== details.final_salary_structure_details.id
  );

  // Location
  const currentLocation = details?.current_working_location_details?.name;
  const proposedLocation = details?.final_working_location_details?.name;
  const isLocationChanged = Boolean(
    details?.current_working_location_details?.id &&
      details?.final_working_location_details?.id &&
      details.current_working_location_details.id !== details.final_working_location_details.id
  );

  // Department
  const currentDept = details?.current_department_details?.name;
  const proposedDept = details?.final_department_details?.name;
  const isDeptChanged = Boolean(
    details?.current_department_details?.id &&
      details?.final_department_details?.id &&
      details.current_department_details.id !== details.final_department_details.id
  );

  const headerBorderClass = isCollapsed ? '' : 'border-bottom';

  const cardElement = (
    <Card className="border h-auto mb-0 shadow-none details-card-animated">
      <Card.Header className={`py-2 ${headerBorderClass}`}>
        {collapsible ? (
          <button
            type="button"
            aria-expanded={!isCollapsed}
            onClick={() => setIsCollapsed((prev) => !prev)}
            className="w-100 border-0 bg-transparent p-0 text-start d-flex align-items-center justify-content-between gap-2 cursor-pointer select-none"
          >
            <span className="d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:transfer-horizontal-broken" className="text-primary fs-18" />
              <span className="h6 mb-0 fw-bold text-dark">Position & Structure Transition Comparison</span>
            </span>
            <span className="d-flex align-items-center gap-2">
              <span className="text-muted fs-11">Current vs Proposed</span>
              <IconifyIcon
                icon={isCollapsed ? 'solar:alt-arrow-down-broken' : 'solar:alt-arrow-up-broken'}
                className="text-muted fs-18 transition-transform"
                aria-hidden="true"
              />
            </span>
          </button>
        ) : (
          <div className="d-flex align-items-center justify-content-between gap-2">
            <div className="d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:transfer-horizontal-broken" className="text-primary fs-18" />
              <h6 className="mb-0 fw-bold text-dark">Position & Structure Transition Comparison</h6>
            </div>
            <div className="d-flex align-items-center gap-2">
              <span className="text-muted fs-11">Current vs Proposed</span>
            </div>
          </div>
        )}
      </Card.Header>
      <Collapse in={!isCollapsed}>
        <div>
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
                    <td className="text-dark">{currentDesig}</td>
                    <td className={isDesigChanged ? 'fw-bold text-primary' : 'text-dark'}>
                      {proposedDesig}
                    </td>
                    <td className="text-center">
                      {isDesigChanged ? (
                        <Badge bg="info-subtle" className="text-info fs-11">
                          Promoted
                        </Badge>
                      ) : (
                        <span className="text-muted fs-12">—</span>
                      )}
                    </td>
                  </tr>

                  {/* Salary Structure */}
                  <tr>
                    <td className="fw-semibold text-muted">Salary Structure</td>
                    <td className="text-dark">{currentStructure}</td>
                    <td className={isStructureChanged ? 'fw-bold text-primary' : 'text-dark'}>
                      {proposedStructure}
                    </td>
                    <td className="text-center">
                      {isStructureChanged ? (
                        <Badge bg="warning-subtle" className="text-warning fs-11">
                          Revised
                        </Badge>
                      ) : (
                        <span className="text-muted fs-12">—</span>
                      )}
                    </td>
                  </tr>

                  {/* Working Location */}
                  <tr>
                    <td className="fw-semibold text-muted">Working Location</td>
                    <td className="text-dark">{currentLocation}</td>
                    <td className={isLocationChanged ? 'fw-bold text-primary' : 'text-dark'}>
                      {proposedLocation}
                    </td>
                    <td className="text-center">
                      {isLocationChanged ? (
                        <Badge bg="primary-subtle" className="text-primary fs-11">
                          Transferred
                        </Badge>
                      ) : (
                        <span className="text-muted fs-12">—</span>
                      )}
                    </td>
                  </tr>

                  {/* Department */}
                  <tr>
                    <td className="fw-semibold text-muted">Department</td>
                    <td className="text-dark">{currentDept}</td>
                    <td className={isDeptChanged ? 'fw-bold text-primary' : 'text-dark'}>
                      {proposedDept}
                    </td>
                    <td className="text-center">
                      {isDeptChanged ? (
                        <Badge bg="info-subtle" className="text-info fs-11">
                          Reassigned
                        </Badge>
                      ) : (
                        <span className="text-muted fs-12">—</span>
                      )}
                    </td>
                  </tr>

                  {/* Base Salary */}
                  <tr>
                    <td className="fw-semibold text-muted">Base Salary</td>
                    <td className="text-dark font-monospace">
                      {formatCurrency(details?.current_salary)}
                    </td>
                    <td className="fw-bold text-success font-monospace">
                      {formatCurrency(details?.final_salary)}
                    </td>
                    <td className="text-center">
                      <Badge
                        bg={isIncrement ? 'success-subtle' : 'danger-subtle'}
                        className={`${isIncrement ? 'text-success' : 'text-danger'} fs-11 font-monospace`}
                      >
                        {isIncrement ? '+' : isDecrement ? '-' : ''}
                        {Number(details?.change_by ?? 0).toFixed(2)}%
                      </Badge>
                    </td>
                  </tr>
                </tbody>
              </Table>
            </div>
          </Card.Body>
        </div>
      </Collapse>
    </Card>
  );

  return colProps ? <Col {...colProps}>{cardElement}</Col> : cardElement;
}

AutomatedAppraisalTransitionCard.propTypes = {
  details: PropTypes.object,
  colProps: PropTypes.object,
  collapsible: PropTypes.bool,
  defaultCollapsed: PropTypes.bool,
};
