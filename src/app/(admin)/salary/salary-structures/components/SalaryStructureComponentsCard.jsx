'use client';

import React, { useState } from 'react';
import PropTypes from 'prop-types';
import { Badge, Card, CardBody, Col, Collapse, Row } from 'react-bootstrap';
import { IconifyIcon, AppButton, guideAnchor } from '@/core';

/**
 * SalaryStructureComponentsCard
 *
 * Dedicated component for displaying and managing configured Allowances and Deductions
 * breakdown within a Salary Structure details view.
 */
const SalaryStructureComponentsCard = ({
  allowances = [],
  deductions = [],
  canUpdate = false,
  onAddAllowances,
  onAddDeductions,
  onRemoveAllowance,
  onRemoveDeduction,
  removingComponentId = null,
  defaultOpen = true,
  isOpen: controlledIsOpen,
  onToggle: controlledOnToggle,
  colProps = { xl: 12 },
  guideId,
}) => {
  const [internalIsOpen, setInternalIsOpen] = useState(defaultOpen);
  const isControlled = controlledIsOpen !== undefined;
  const isOpen = isControlled ? controlledIsOpen : internalIsOpen;

  const handleToggle = () => {
    if (controlledOnToggle) {
      controlledOnToggle(!isOpen);
    }
    if (!isControlled) {
      setInternalIsOpen((prev) => !prev);
    }
  };

  const cardElement = (
    <Card className="border shadow-none mb-3" {...guideAnchor(guideId)}>
      <div
        className={`card-header bg-transparent py-2 d-flex align-items-center justify-content-between flex-wrap gap-2 ${
          isOpen ? 'border-bottom' : ''
        }`}
        style={{ cursor: 'pointer', userSelect: 'none' }}
        onClick={handleToggle}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleToggle();
          }
        }}
      >
        <div className="d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:wallet-money-broken" className="fs-18 text-primary" />
          <h5 className="fs-14 fw-semibold mb-0 text-body-emphasis">
            Components & Structure Adjustments
          </h5>
          <div className="d-flex align-items-center gap-1 ms-1">
            <Badge
              bg="success"
              className="bg-opacity-10 text-success border border-success border-opacity-25 fs-11 fw-normal"
            >
              {allowances.length} Allowance{allowances.length !== 1 ? 's' : ''}
            </Badge>
            <Badge
              bg="warning"
              className="bg-opacity-10 text-warning border border-warning border-opacity-25 fs-11 fw-normal"
            >
              {deductions.length} Deduction{deductions.length !== 1 ? 's' : ''}
            </Badge>
          </div>
        </div>
        <div className="d-flex align-items-center gap-2">
          <span className="text-muted fs-12 d-none d-sm-inline">
            {isOpen ? 'Click to collapse' : 'Click to expand'}
          </span>
          <span
            className="btn btn-sm btn-ghost-secondary p-0 d-flex align-items-center justify-content-center text-muted"
            style={{ width: '26px', height: '26px' }}
          >
            <IconifyIcon
              icon={isOpen ? 'solar:alt-arrow-up-broken' : 'solar:alt-arrow-down-broken'}
              className="fs-16"
            />
          </span>
        </div>
      </div>
      <Collapse in={isOpen}>
        <div>
          <CardBody className="p-3">
            <Row className="g-3">
              {/* Allowances Column */}
              <Col md={6}>
                <div className="p-3 border rounded bg-body-tertiary h-100 d-flex flex-column">
                  <div className="d-flex align-items-center justify-content-between mb-3 border-bottom pb-2 flex-wrap gap-2">
                    <div className="d-flex align-items-center gap-2">
                      <IconifyIcon
                        icon="solar:add-circle-broken"
                        className="text-success fs-16"
                      />
                      <span className="fw-semibold text-body-emphasis fs-13">
                        Configured Allowances
                      </span>
                      <Badge
                        bg="success"
                        className="bg-opacity-10 text-success border border-success border-opacity-25 fs-11"
                      >
                        {allowances.length}
                      </Badge>
                    </div>
                    {canUpdate && onAddAllowances && (
                      <AppButton
                        size="sm"
                        variant="outline-success"
                        pill
                        icon="solar:add-circle-broken"
                        onClick={(e) => {
                          e.stopPropagation();
                          onAddAllowances();
                        }}
                        style={{ height: '28px', fontSize: '11.5px', padding: '0 10px' }}
                      >
                        Add Allowances
                      </AppButton>
                    )}
                  </div>

                  {allowances.length > 0 ? (
                    <div className="d-flex flex-column gap-2 flex-grow-1">
                      {allowances.map((item, idx) => {
                        const allowanceId = item.id || idx;
                        const isRemoving = removingComponentId === `allowance-${item.id}`;
                        return (
                          <div
                            key={allowanceId}
                            className="d-flex align-items-center justify-content-between p-2 bg-body rounded border"
                          >
                            <div className="d-flex align-items-center gap-2">
                              <span className="fw-medium text-body-emphasis fs-13">
                                {item.allowance_name ||
                                  item.name ||
                                  `Allowance #${item.id}`}
                              </span>
                              {item.allowance_code && (
                                <span className="badge bg-body-tertiary text-body-emphasis border font-monospace fs-11 px-2 py-1">
                                  {item.allowance_code}
                                </span>
                              )}
                            </div>
                            {canUpdate && onRemoveAllowance && (
                              <AppButton
                                size="sm"
                                variant="ghost-danger"
                                className="btn-icon p-1 text-danger border-0"
                                icon="solar:trash-bin-minimalistic-broken"
                                title="Remove this allowance"
                                loading={isRemoving}
                                disabled={isRemoving}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onRemoveAllowance(item);
                                }}
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-center py-4 text-muted fs-12 flex-grow-1 d-flex flex-column justify-content-center">
                      <IconifyIcon
                        icon="solar:wallet-broken"
                        className="fs-28 mb-1 opacity-50 d-block mx-auto"
                      />
                      <p className="mb-2">No allowances assigned to this structure.</p>
                      {canUpdate && onAddAllowances && (
                        <div>
                          <AppButton
                            size="sm"
                            variant="outline-success"
                            pill
                            icon="solar:add-circle-broken"
                            onClick={(e) => {
                              e.stopPropagation();
                              onAddAllowances();
                            }}
                          >
                            Add Allowances
                          </AppButton>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </Col>

              {/* Deductions Column */}
              <Col md={6}>
                <div className="p-3 border rounded bg-body-tertiary h-100 d-flex flex-column">
                  <div className="d-flex align-items-center justify-content-between mb-3 border-bottom pb-2 flex-wrap gap-2">
                    <div className="d-flex align-items-center gap-2">
                      <IconifyIcon
                        icon="solar:minus-circle-broken"
                        className="text-warning fs-16"
                      />
                      <span className="fw-semibold text-body-emphasis fs-13">
                        Configured Deductions
                      </span>
                      <Badge
                        bg="warning"
                        className="bg-opacity-10 text-warning border border-warning border-opacity-25 fs-11"
                      >
                        {deductions.length}
                      </Badge>
                    </div>
                    {canUpdate && onAddDeductions && (
                      <AppButton
                        size="sm"
                        variant="outline-warning"
                        pill
                        icon="solar:add-circle-broken"
                        onClick={(e) => {
                          e.stopPropagation();
                          onAddDeductions();
                        }}
                        style={{ height: '28px', fontSize: '11.5px', padding: '0 10px' }}
                      >
                        Add Deductions
                      </AppButton>
                    )}
                  </div>

                  {deductions.length > 0 ? (
                    <div className="d-flex flex-column gap-2 flex-grow-1">
                      {deductions.map((item, idx) => {
                        const deductionId = item.id || idx;
                        const isRemoving = removingComponentId === `deduction-${item.id}`;
                        return (
                          <div
                            key={deductionId}
                            className="d-flex align-items-center justify-content-between p-2 bg-body rounded border"
                          >
                            <div className="d-flex align-items-center gap-2">
                              <span className="fw-medium text-body-emphasis fs-13">
                                {item.deduction_name ||
                                  item.allowance_name ||
                                  item.name ||
                                  `Deduction #${item.id}`}
                              </span>
                              {(item.deduction_code || item.allowance_code) && (
                                <span className="badge bg-body-tertiary text-body-emphasis border font-monospace fs-11 px-2 py-1">
                                  {item.deduction_code || item.allowance_code}
                                </span>
                              )}
                            </div>
                            {canUpdate && onRemoveDeduction && (
                              <AppButton
                                size="sm"
                                variant="ghost-danger"
                                className="btn-icon p-1 text-danger border-0"
                                icon="solar:trash-bin-minimalistic-broken"
                                title="Remove this deduction"
                                loading={isRemoving}
                                disabled={isRemoving}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onRemoveDeduction(item);
                                }}
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-center py-4 text-muted fs-12 flex-grow-1 d-flex flex-column justify-content-center">
                      <IconifyIcon
                        icon="solar:hand-money-broken"
                        className="fs-28 mb-1 opacity-50 d-block mx-auto"
                      />
                      <p className="mb-2">No deductions assigned to this structure.</p>
                      {canUpdate && onAddDeductions && (
                        <div>
                          <AppButton
                            size="sm"
                            variant="outline-warning"
                            pill
                            icon="solar:add-circle-broken"
                            onClick={(e) => {
                              e.stopPropagation();
                              onAddDeductions();
                            }}
                          >
                            Add Deductions
                          </AppButton>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </Col>
            </Row>
          </CardBody>
        </div>
      </Collapse>
    </Card>
  );

  if (colProps) {
    return <Col {...colProps}>{cardElement}</Col>;
  }

  return cardElement;
};

SalaryStructureComponentsCard.propTypes = {
  allowances: PropTypes.array,
  deductions: PropTypes.array,
  canUpdate: PropTypes.bool,
  onAddAllowances: PropTypes.func,
  onAddDeductions: PropTypes.func,
  onRemoveAllowance: PropTypes.func,
  onRemoveDeduction: PropTypes.func,
  removingComponentId: PropTypes.string,
  defaultOpen: PropTypes.bool,
  isOpen: PropTypes.bool,
  onToggle: PropTypes.func,
  colProps: PropTypes.oneOfType([PropTypes.object, PropTypes.bool]),
  guideId: PropTypes.string,
};

export default SalaryStructureComponentsCard;
