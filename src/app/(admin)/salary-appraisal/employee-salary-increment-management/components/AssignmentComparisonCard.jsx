import React from 'react';
import PropTypes from 'prop-types';
import { Card, Col, Table } from 'react-bootstrap';
import { AppBadge, IconifyIcon } from '@/core';
import { guideAnchor as buildGuideAnchor } from '@/guidance/anchor';

/**
 * AssignmentComparisonCard
 *
 * Dedicated component rendering side-by-side comparison between
 * an employee's current assignment and proposed assignment.
 */
export default function AssignmentComparisonCard({
  details = {},
  colProps = { xl: 12 },
  guideAnchor,
}) {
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

  const rows = [
    {
      label: 'Designation',
      current: currentDesignation,
      proposed: proposedDesignation,
      comparable: Boolean(details?.final_designation && details?.current_designation_details?.id),
      changed: isDesignationChanged,
    },
    {
      label: 'Salary Structure',
      current: currentStructure,
      proposed: proposedStructure,
      comparable: Boolean(details?.final_salary_structure && details?.current_salary_structure_details?.id),
      changed: isStructureChanged,
    },
    {
      label: 'Working Location',
      current: currentLocation,
      proposed: proposedLocation,
      comparable: Boolean(details?.final_working_location && details?.current_working_location_details?.id),
      changed: isLocationChanged,
    },
    {
      label: 'Department',
      current: currentDepartment,
      proposed: proposedDepartment,
      comparable: Boolean(details?.final_department && details?.current_department_details?.id),
      changed: isDepartmentChanged,
    },
  ];

  const cardElement = (
    <Card className="border h-100 mb-0 shadow-none" {...buildGuideAnchor(guideAnchor)}>
      <Card.Header className="bg-transparent border-bottom py-3">
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
          <div className="d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:transfer-horizontal-broken" className="text-primary fs-18 flex-shrink-0" />
            <h5 className="card-title mb-0 fs-14">Assignment Progression Comparison</h5>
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
                <th style={{ width: '25%' }}>Attribute</th>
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
};
