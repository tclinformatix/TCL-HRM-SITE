'use client';

import React from 'react';
import { Row, Col, Badge } from 'react-bootstrap';
import { AppButton, AppModal, IconifyIcon, formatDateText } from '@/core';
import ExportDropdown from '@/components/ui/ExportDropdown';

export default function EmployeeTaxDetailsModal({
  show,
  onHide,
  employeeTaxDetails,
  selectedPayrollRunId,
  formatCurrency,
  parseProgressiveTaxBreakdown,
  can,
  onExport,
  onBackToEmployees,
  exportFormat = null,
}) {
  return (
    <AppModal
      show={show}
      onHide={onHide}
      title={
        <div className="d-flex align-items-center">
          <IconifyIcon icon="solar:document-text-broken" className="me-2 text-primary" />
          <span>Employee Tax Details Summary</span>
        </div>
      }
      size="xl"
      showSubmit={false}
      cancelLabel="Close"
      extraFooterContent={
        employeeTaxDetails && (
          <ExportDropdown
            onExport={(format) =>
              onExport(selectedPayrollRunId, employeeTaxDetails.employee?.employee_id, format)
            }
            can={can}
            exportFormat={exportFormat}
          />
        )
      }
      extraRight={
        employeeTaxDetails && (
          <AppButton
            variant="outline-primary"
            size="sm"
            onClick={() => {
              onHide();
              onBackToEmployees(selectedPayrollRunId);
            }}
          >
            <IconifyIcon icon="solar:double-alt-arrow-left-broken" className="me-1" />
            Back to Employees
          </AppButton>
        )
      }
    >
      {employeeTaxDetails && (
        <div>
          <Row className="g-3 mb-4">
            <Col md={6}>
              <div className="bg-body-tertiary rounded p-3 h-100">
                <h6 className="fw-semibold mb-2">Employee Information</h6>
                <Row className="g-2 fs-14">
                  <Col xs={4} className="text-muted">Employee ID:</Col>
                  <Col xs={8} className="fw-medium font-monospace">
                    {employeeTaxDetails.employee?.employee_id}
                  </Col>

                  <Col xs={4} className="text-muted">Name:</Col>
                  <Col xs={8} className="fw-medium">{employeeTaxDetails.employee?.name}</Col>

                  <Col xs={4} className="text-muted">Net Salary:</Col>
                  <Col xs={8} className="fw-medium font-monospace">
                    ৳{formatCurrency(employeeTaxDetails.net_salary)}
                  </Col>
                </Row>
              </div>
            </Col>
            <Col md={6}>
              <div className="bg-warning bg-opacity-10 border border-warning border-opacity-25 rounded p-3 h-100 text-center d-flex flex-column justify-content-center align-items-center">
                <IconifyIcon icon="solar:calculator-broken" className="text-warning fs-36 mb-2" />
                <h3 className="text-warning mb-1">
                  ৳{formatCurrency(employeeTaxDetails.tax_summary?.total_tax_deducted)}
                </h3>
                <span className="text-muted fs-13">Total Tax Deducted</span>
              </div>
            </Col>
          </Row>

          {Array.isArray(employeeTaxDetails.detailed_tax_information) &&
            employeeTaxDetails.detailed_tax_information.length > 0 && (
              <div className="mt-4">
                <h5 className="mb-3">Detailed Tax Calculations</h5>
                <div className="table-responsive">
                  <table className="table table-sm table-striped border align-middle">
                    <thead className="table-light">
                      <tr>
                        <th>Type</th>
                        <th>Description</th>
                        <th>Amount</th>
                        <th>Formula</th>
                        <th>Explanation</th>
                        <th>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {employeeTaxDetails.detailed_tax_information.map((taxInfo, index) => (
                        <tr key={taxInfo.id ?? index}>
                          <td>
                            <Badge bg="secondary-subtle" className="text-body border fs-11 fw-medium">
                              {taxInfo.line_item_type}
                            </Badge>
                          </td>
                          <td style={{ maxWidth: '250px', whiteSpace: 'normal' }}>
                            {taxInfo.line_item_type === 'PROGRESSIVE TAX' ? (
                              <span className="text-success fw-medium">
                                Progressive Tax Calculation
                              </span>
                            ) : (
                              taxInfo.description
                            )}
                          </td>
                          <td className="fw-medium font-monospace">
                            ৳{formatCurrency(taxInfo.amount)}
                          </td>
                          <td>
                            {taxInfo.formula ? (
                              <code className="fs-12 bg-body-tertiary p-1 rounded">
                                {taxInfo.formula}
                              </code>
                            ) : (
                              '-'
                            )}
                          </td>
                          <td style={{ maxWidth: '250px', whiteSpace: 'normal' }}>
                            <small className="text-muted">{taxInfo.explanation}</small>
                          </td>
                          <td>
                            <small className="text-muted font-monospace">
                              {taxInfo.created_at ? formatDateText(taxInfo.created_at) : '—'}
                            </small>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {employeeTaxDetails.detailed_tax_information
                  .filter((taxInfo) => taxInfo.line_item_type === 'PROGRESSIVE TAX')
                  .map((taxInfo, index) => {
                    const brackets = parseProgressiveTaxBreakdown(taxInfo.description);
                    if (!brackets) return null;
                    return (
                      <div key={taxInfo.id ?? index} className="mt-4 p-3 bg-body-tertiary rounded border">
                        <h6 className="mb-3 d-flex align-items-center">
                          <IconifyIcon
                            icon="solar:calculator-broken"
                            className="me-2 text-success"
                          />
                          Progressive Tax Bracket Breakdown
                        </h6>
                        <div className="table-responsive bg-body rounded border">
                          <table className="table table-sm table-bordered mb-0">
                            <thead className="table-light">
                              <tr>
                                <th>Tax Bracket</th>
                                <th>Income Range</th>
                                <th className="text-center">Tax Rate (%)</th>
                                <th className="text-end">Taxable Amount</th>
                                <th className="text-end">Tax Amount</th>
                              </tr>
                            </thead>
                            <tbody>
                              {brackets.map((bracket, bracketIndex) => (
                                <tr key={bracketIndex}>
                                  <td className="fw-semibold text-primary">
                                    {bracket.bracket_name}
                                  </td>
                                  <td className="font-monospace">
                                    ৳{formatCurrency(bracket.min_amount)} - ৳
                                    {formatCurrency(bracket.max_amount)}
                                  </td>
                                  <td className="text-center">
                                    <Badge
                                      bg={parseFloat(bracket.tax_rate) === 0 ? 'secondary' : 'warning'}
                                      className="fs-11"
                                    >
                                      {bracket.tax_rate}%
                                    </Badge>
                                  </td>
                                  <td className="text-end font-monospace">
                                    ৳{formatCurrency(bracket.taxable_amount)}
                                  </td>
                                  <td className="text-end fw-semibold font-monospace">
                                    ৳{formatCurrency(bracket.tax_amount)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                            <tfoot className="table-light">
                              <tr>
                                <td colSpan="4" className="text-end fw-bold text-success">
                                  Total Progressive Tax:
                                </td>
                                <td className="text-end fw-bold text-success fs-15 font-monospace">
                                  ৳
                                  {formatCurrency(
                                    brackets.reduce(
                                      (sum, b) => sum + parseFloat(b.tax_amount || 0),
                                      0
                                    )
                                  )}
                                </td>
                              </tr>
                            </tfoot>
                          </table>
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
        </div>
      )}
    </AppModal>
  );
}
