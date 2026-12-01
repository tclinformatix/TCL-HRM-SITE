'use client';

import React, { useState } from 'react';
import PropTypes from 'prop-types';
import { Card, Col, Collapse, Table } from 'react-bootstrap';
import { AppBadge, IconifyIcon, formatCurrency } from '@/core';
import { guideAnchor as buildGuideAnchor } from '@/guidance/anchor';

/**
 * AutomatedAppraisalTransitionCard
 *
 * Side-by-side transition table comparing current vs proposed placement
 * and compensation adjustments for an automated policy appraisal.
 */
export default function AutomatedAppraisalTransitionCard({
  details = {},
  colProps = { xl: 12 },
  collapsible = true,
  defaultCollapsed = false,
  guideAnchor,
}) {
  const [isCollapsed, setIsCollapsed] = useState(defaultCollapsed);

  const isIncrement = details?.appraisal_type === 'increment';
  const isDecrement = details?.appraisal_type === 'decrement';

  // Designation
  const currentDesig = details?.current_designation_details?.title || '—';
  const proposedDesig = details?.final_designation_details?.title || '—';
  const isDesigChanged = Boolean(
    details?.current_designation_details?.id &&
      details?.final_designation_details?.id &&
      details.current_designation_details.id !== details.final_designation_details.id
  );

  // Salary Structure
  const currentStructure = details?.current_salary_structure_details?.structure_name || '—';
  const proposedStructure = details?.final_salary_structure_details?.structure_name || '—';
  const isStructureChanged = Boolean(
    details?.current_salary_structure_details?.id &&
      details?.final_salary_structure_details?.id &&
      details.current_salary_structure_details.id !== details.final_salary_structure_details.id
  );

  // Location
  const currentLocation = details?.current_working_location_details?.name || '—';
  const proposedLocation = details?.final_working_location_details?.name || '—';
  const isLocationChanged = Boolean(
    details?.current_working_location_details?.id &&
      details?.final_working_location_details?.id &&
      details.current_working_location_details.id !== details.final_working_location_details.id
  );

  // Department
  const currentDept = details?.current_department_details?.name || '—';
  const proposedDept = details?.final_department_details?.name || '—';
  const isDeptChanged = Boolean(
    details?.current_department_details?.id &&
      details?.final_department_details?.id &&
      details.current_department_details.id !== details.final_department_details.id
  );

  const rows = [
    {
      label: 'Designation',
      current: currentDesig,
      proposed: proposedDesig,
      proposedClass: isDesigChanged ? 'fw-bold text-primary' : 'text-body-emphasis',
      status: isDesigChanged ? (
        <AppBadge variant="info" size="sm">Promoted</AppBadge>
      ) : (
        <span className="text-muted fs-12">—</span>
      ),
    },
    {
      label: 'Salary Structure',
      current: currentStructure,
      proposed: proposedStructure,
      proposedClass: isStructureChanged ? 'fw-bold text-primary' : 'text-body-emphasis',
      status: isStructureChanged ? (
        <AppBadge variant="warning" size="sm">Revised</AppBadge>
      ) : (
        <span className="text-muted fs-12">—</span>
      ),
    },
    {
      label: 'Working Location',
      current: currentLocation,
      proposed: proposedLocation,
      proposedClass: isLocationChanged ? 'fw-bold text-primary' : 'text-body-emphasis',
      status: isLocationChanged ? (
        <AppBadge variant="primary" size="sm">Transferred</AppBadge>
      ) : (
        <span className="text-muted fs-12">—</span>
      ),
    },
    {
      label: 'Department',
      current: currentDept,
      proposed: proposedDept,
      proposedClass: isDeptChanged ? 'fw-bold text-primary' : 'text-body-emphasis',
      status: isDeptChanged ? (
        <AppBadge variant="info" size="sm">Reassigned</AppBadge>
      ) : (
        <span className="text-muted fs-12">—</span>
      ),
    },
    {
      label: 'Base Salary',
      current: formatCurrency(details?.current_salary),
      proposed: formatCurrency(details?.final_salary),
      currentClass: 'text-body-emphasis font-monospace',
      proposedClass: 'fw-bold text-success font-monospace',
      status: (
        <AppBadge
          variant={isIncrement ? 'success' : isDecrement ? 'danger' : 'secondary'}
          size="sm"
          className="font-monospace"
        >
          {isIncrement ? '+' : isDecrement ? '-' : ''}
          {Number(details?.change_by ?? 0).toFixed(2)}%
        </AppBadge>
      ),
    },
  ];

  const headerBorderClass = isCollapsed ? '' : 'border-bottom';

  const cardElement = (
    <Card className="border h-auto mb-0 shadow-none details-card-animated" {...buildGuideAnchor(guideAnchor)}>
      <Card.Header className={`py-2 ${headerBorderClass}`}>
        {collapsible ? (
          <button
            type="button"
            aria-expanded={!isCollapsed}
            onClick={() => setIsCollapsed((prev) => !prev)}
            className="w-100 border-0 bg-transparent p-0 text-start d-flex align-items-center justify-content-between flex-wrap gap-2 cursor-pointer select-none"
          >
            <span className="d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:transfer-horizontal-broken" className="text-primary fs-18 flex-shrink-0" />
              <span className="h6 mb-0 fw-bold text-body-emphasis">Position & Structure Transition Comparison</span>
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
          <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
            <div className="d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:transfer-horizontal-broken" className="text-primary fs-18 flex-shrink-0" />
              <h6 className="mb-0 fw-bold text-body-emphasis">Position & Structure Transition Comparison</h6>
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
  guideAnchor: PropTypes.string,
};
