import React from 'react'
import { Row, Col, Badge, Dropdown, Modal } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'

const EmployeeTaxDetailsModal = ({
  show,
  onHide,
  employeeTaxDetails,
  selectedPayrollRunId,
  formatCurrency,
  parseProgressiveTaxBreakdown,
  can,
  onExport,
  onBackToEmployees,
}) => {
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
      showFooter={false}
    >
      {employeeTaxDetails && (
        <div>
          <Row className="g-3 mb-4">
            <Col md={6}>
              <div className="bg-light rounded p-3 h-100">
                <h6 className="fw-semibold mb-2">Employee Information</h6>
                <Row className="g-2 fs-14">
                  <Col xs={4} className="text-muted">Employee ID:</Col>
                  <Col xs={8} className="fw-medium">{employeeTaxDetails.employee.employee_id}</Col>

                  <Col xs={4} className="text-muted">Name:</Col>
                  <Col xs={8} className="fw-medium">{employeeTaxDetails.employee.name}</Col>

                  <Col xs={4} className="text-muted">Net Salary:</Col>
                  <Col xs={8} className="fw-medium">৳{formatCurrency(employeeTaxDetails.net_salary)}</Col>
                </Row>
              </div>
            </Col>
            <Col md={6}>
              <div className="bg-warning bg-opacity-10 border border-warning border-opacity-20 rounded p-3 h-100 text-center d-flex flex-column justify-content-center align-items-center">
                <IconifyIcon icon="solar:calculator-broken" className="text-warning fs-30 mb-2" />
                <h4 className="text-warning mb-1">৳{formatCurrency(employeeTaxDetails.tax_summary.total_tax_deducted)}</h4>
                <p className="text-muted mb-0 fs-13">Total Tax Deducted</p>
              </div>
            </Col>
          </Row>

          {employeeTaxDetails.detailed_tax_information && employeeTaxDetails.detailed_tax_information.length > 0 && (
            <div>
              <h6 className="fw-semibold mb-3">Detailed Tax Calculations</h6>
              <div className="table-responsive bg-white rounded border">
                <table className="table table-sm align-middle text-nowrap table-striped mb-0">
                  <thead className="bg-light">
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
                      <tr key={index}>
                        <td>
                          <Badge bg="light" className="text-dark border fs-11 fw-medium">{taxInfo.line_item_type}</Badge>
                        </td>
                        <td style={{ maxWidth: '250px', whiteSpace: 'normal' }}>
                          {taxInfo.line_item_type === 'PROGRESSIVE TAX' ? (
                            <span className="text-success fw-medium">Progressive Tax Calculation</span>
                          ) : (
                            taxInfo.description
                          )}
                        </td>
                        <td className="fw-medium">৳{formatCurrency(taxInfo.amount)}</td>
                        <td>
                          {taxInfo.formula ? <code className="fs-12 bg-light p-1 rounded">{taxInfo.formula}</code> : '-'}
                        </td>
                        <td style={{ maxWidth: '250px', whiteSpace: 'normal' }}>
                          <small className="text-muted">{taxInfo.explanation}</small>
                        </td>
                        <td>
                          <small className="text-muted">
                            {new Date(taxInfo.created_at).toLocaleDateString()}
                          </small>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Progressive Tax Bracket Breakdown */}
              {employeeTaxDetails.detailed_tax_information
                .filter(taxInfo => taxInfo.line_item_type === 'PROGRESSIVE TAX')
                .map((taxInfo, index) => {
                  const brackets = parseProgressiveTaxBreakdown(taxInfo.description)
                  return brackets ? (
                    <div key={index} className="mt-4 p-3 bg-light rounded border">
                      <h6 className="mb-3 d-flex align-items-center">
                        <IconifyIcon icon="solar:calculator-broken" className="me-2 text-success" />
                        Progressive Tax Breakdown
                      </h6>
                      <div className="table-responsive bg-white rounded border">
                        <table className="table table-sm table-bordered mb-0">
                          <thead className="bg-light">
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
                                <td className="fw-semibold text-primary">{bracket.bracket_name}</td>
                                <td>৳{formatCurrency(bracket.min_amount)} - ৳{formatCurrency(bracket.max_amount)}</td>
                                <td className="text-center">
                                  <Badge bg={parseFloat(bracket.tax_rate) === 0 ? 'secondary' : 'warning'} className="fs-11">
                                    {bracket.tax_rate}%
                                  </Badge>
                                </td>
                                <td className="text-end">৳{formatCurrency(bracket.taxable_amount)}</td>
                                <td className="text-end fw-semibold">৳{formatCurrency(bracket.tax_amount)}</td>
                              </tr>
                            ))}
                          </tbody>
                          <tfoot className="bg-light-subtle">
                            <tr>
                              <td colSpan="4" className="text-end fw-bold text-success">
                                Total Progressive Tax:
                              </td>
                              <td className="text-end fw-bold text-success fs-15">
                                ৳{formatCurrency(
                                  brackets.reduce((sum, b) => sum + parseFloat(b.tax_amount || 0), 0)
                                )}
                              </td>
                            </tr>
                          </tfoot>
                        </table>
                      </div>
                    </div>
                  ) : null
                })
              }
            </div>
          )}

          <Modal.Footer className="d-flex justify-content-between border-0 px-0 pb-0 pt-3 mt-3">
            <div className="d-flex gap-2">
              {(can.export || can.excel_export) && (
                <Dropdown>
                  <Dropdown.Toggle
                    as={AppButton}
                    variant="outline-primary"
                    size="sm"
                    className="arrow-none d-inline-flex align-items-center gap-1"
                  >
                    <IconifyIcon icon="solar:download-minimalistic-broken" className="fs-16" />
                    Export
                    <IconifyIcon icon="solar:alt-arrow-down-linear" className="fs-14" />
                  </Dropdown.Toggle>
                  <Dropdown.Menu>
                    {can.export && (
                      <Dropdown.Item onClick={() => onExport(selectedPayrollRunId, employeeTaxDetails.employee.employee_id, 'pdf')}>
                        <IconifyIcon icon="solar:file-text-broken" className="me-2 text-danger" />
                        Export PDF
                      </Dropdown.Item>
                    )}
                    {can.excel_export && (
                      <Dropdown.Item onClick={() => onExport(selectedPayrollRunId, employeeTaxDetails.employee.employee_id, 'excel')}>
                        <IconifyIcon icon="solar:download-minimalistic-broken" className="me-2 text-success" />
                        Export Excel
                      </Dropdown.Item>
                    )}
                  </Dropdown.Menu>
                </Dropdown>
              )}
            </div>
            <div className="d-flex gap-2">
              <AppButton
                variant="outline-primary"
                size="sm"
                onClick={() => {
                  onHide()
                  onBackToEmployees(selectedPayrollRunId)
                }}
              >
                <IconifyIcon icon="solar:double-alt-arrow-left-broken" className="me-1" />
                Back to Employees
              </AppButton>
              <AppButton variant="secondary" size="sm" onClick={onHide}>
                Close
              </AppButton>
            </div>
          </Modal.Footer>
        </div>
      )}
    </AppModal>
  )
}

export default EmployeeTaxDetailsModal
