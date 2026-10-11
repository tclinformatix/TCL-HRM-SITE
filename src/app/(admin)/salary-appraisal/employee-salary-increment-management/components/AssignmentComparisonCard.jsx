'use client';

import React from 'react';
import PropTypes from 'prop-types';
import { Badge, Card, Col, Table } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

/**
 * AssignmentComparisonCard
 *
 * Dedicated component rendering side-by-side comparison between
 * an employee's current assignment and proposed assignment.
 */
export default function AssignmentComparisonCard({ details = {}, colProps = { xl: 12 } }) {
  const employee = details?.employee_details;

  // Designation
  const currentDesignation =
    details?.current_designation_details?.title ||
    employee?.employee_designation_name ||
    '—';
  const proposedDesignation = details?.final_designation_details?.title || '—';
  const isDesignationChanged = Boolean(
    details?.final_designation &&
      details?.current_designation_details?.id &&
      details.final_designation !== details.current_designation_details.id
  );

  // Structure
  const currentStructure =
    details?.current_salary_structure_details?.structure_name || '—';
  const proposedStructure =
    details?.final_salary_structure_details?.structure_name || '—';
  const isStructureChanged = Boolean(
    details?.final_salary_structure &&
      details?.current_salary_structure_details?.id &&
      details.final_salary_structure !== details.current_salary_structure_details.id
  );

  // Location
  const currentLocation =
    details?.current_working_location_details?.name || '—';
  const proposedLocation = details?.final_working_location_details?.name || '—';
  const isLocationChanged = Boolean(
    details?.final_working_location &&
      details?.current_working_location_details?.id &&
      details.final_working_location !== details.current_working_location_details.id
  );

  // Department
  const currentDepartment =
    details?.current_department_details?.name ||
    employee?.employee_department_name ||
    '—';
  const proposedDepartment = details?.final_department_details?.name || '—';
  const isDepartmentChanged = Boolean(
    details?.final_department &&
      details?.current_department_details?.id &&
      details.final_department !== details.current_department_details.id
  );

  const cardElement = (
    <Card className="border h-100 mb-0 shadow-none">
      <Card.Header className="bg-transparent border-bottom py-3">
        <div className="d-flex align-items-center justify-content-between">
          <div className="d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:transfer-horizontal-broken" className="text-primary fs-18" />
            <h5 className="card-title mb-0 fs-14">Assignment Progression Comparison</h5>
          </div>
          <span className="text-muted fs-11">Current vs Proposed</span>
        </div>
      </Card.Header>
      <Card.Body className="p-0">
        <div className="table-responsive">
          <Table hover className="table align-middle mb-0">
            <thead className="bg-light-subtle text-muted fs-12">
              <tr>
                <th style={{ width: '25%' }}>Attribute</th>
                <th style={{ width: '37.5%' }}>Current Assignment</th>
                <th style={{ width: '37.5%' }}>Proposed Assignment</th>
              </tr>
            </thead>
            <tbody className="fs-13">
              {/* Designation */}
              <tr>
                <td className="fw-semibold text-muted">Designation</td>
                <td>
                  <span className="fw-medium text-body">{currentDesignation}</span>
                </td>
                <td>
                  <span className={isDesignationChanged ? 'fw-bold text-primary' : ''}>
                    {proposedDesignation}
                  </span>
                  {isDesignationChanged && (
                    <Badge bg="primary-subtle" className="text-primary ms-2 fs-10">
                      Changed
                    </Badge>
                  )}
                </td>
              </tr>

              {/* Salary Structure */}
              <tr>
                <td className="fw-semibold text-muted">Salary Structure</td>
                <td>
                  <span className="fw-medium text-body">{currentStructure}</span>
                </td>
                <td>
                  <span className={isStructureChanged ? 'fw-bold text-primary' : ''}>
                    {proposedStructure}
                  </span>
                  {isStructureChanged && (
                    <Badge bg="primary-subtle" className="text-primary ms-2 fs-10">
                      Changed
                    </Badge>
                  )}
                </td>
              </tr>

              {/* Working Location */}
              <tr>
                <td className="fw-semibold text-muted">Working Location</td>
                <td>
                  <span className="fw-medium text-body">{currentLocation}</span>
                </td>
                <td>
                  <span className={isLocationChanged ? 'fw-bold text-primary' : ''}>
                    {proposedLocation}
                  </span>
                  {isLocationChanged && (
                    <Badge bg="primary-subtle" className="text-primary ms-2 fs-10">
                      Changed
                    </Badge>
                  )}
                </td>
              </tr>

              {/* Department */}
              <tr>
                <td className="fw-semibold text-muted">Department</td>
                <td>
                  <span className="fw-medium text-body">{currentDepartment}</span>
                </td>
                <td>
                  <span className={isDepartmentChanged ? 'fw-bold text-primary' : ''}>
                    {proposedDepartment}
                  </span>
                  {isDepartmentChanged && (
                    <Badge bg="primary-subtle" className="text-primary ms-2 fs-10">
                      Changed
                    </Badge>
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

AssignmentComparisonCard.propTypes = {
  details: PropTypes.object,
  colProps: PropTypes.object,
};
