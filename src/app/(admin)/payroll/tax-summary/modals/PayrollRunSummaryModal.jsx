import React from 'react'
import { Row, Col, Modal } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import ExportDropdown from '@/components/ui/ExportDropdown'

const PayrollRunSummaryModal = ({
  show,
  onHide,
  payrollRunSummary,
  selectedPayrollRunId,
  formatCurrency,
  can,
  onExport,
  onViewEmployees,
  exportFormat = null,
}) => {
  return (
    <AppModal
      show={show}
      onHide={onHide}
      title={
        <div className="d-flex align-items-center">
          <IconifyIcon icon="solar:chart-square-broken" className="me-2 text-primary" />
          <span>Payroll Run Tax Summary</span>
        </div>
      }
      size="lg"
      showFooter={false}
    >
      {payrollRunSummary && (
        <div>
          <div className="bg-light rounded p-3 mb-4">
            <h6 className="fw-semibold mb-2">Payroll Run Info</h6>
            <Row className="g-2 fs-14">
              <Col md={6}>
                <small className="text-muted">Run Name:</small>
                <div className="fw-medium">{payrollRunSummary.payroll_run.run_name}</div>
              </Col>
              <Col md={6}>
                <small className="text-muted">Company:</small>
                <div className="fw-medium">{payrollRunSummary.payroll_run.company}</div>
              </Col>
              <Col md={6} className="mt-2">
                <small className="text-muted">Pay Period:</small>
                <div className="fw-medium">{payrollRunSummary.payroll_run.pay_period}</div>
              </Col>
              <Col md={6} className="mt-2">
                <small className="text-muted">Employees:</small>
                <div className="fw-medium">{payrollRunSummary.employees_count}</div>
              </Col>
            </Row>
          </div>

          <Row className="g-3 mb-4">
            <Col md={6}>
              <div className="bg-primary bg-opacity-10 rounded p-3 text-center">
                <IconifyIcon icon="solar:wallet-money-broken" className="text-primary fs-24 mb-2" />
                <h4 className="text-primary mb-1">৳{formatCurrency(payrollRunSummary.total_net_salary)}</h4>
                <p className="text-muted mb-0 fs-13">Total Net Salary</p>
              </div>
            </Col>
            <Col md={6}>
              <div className="bg-warning bg-opacity-10 rounded p-3 text-center">
                <IconifyIcon icon="solar:calculator-broken" className="text-warning fs-24 mb-2" />
                <h4 className="text-warning mb-1">৳{formatCurrency(payrollRunSummary.total_tax_deducted)}</h4>
                <p className="text-muted mb-0 fs-13">Total Tax Deducted</p>
              </div>
            </Col>
          </Row>

          <Modal.Footer className="d-flex justify-content-between border-0 px-0 pb-0 pt-3">
            <div className="d-flex gap-2">
              <ExportDropdown
                onExport={(format, withEmployees) => onExport(selectedPayrollRunId, format, withEmployees)}
                can={can}
                exportFormat={exportFormat}
                hasEmployeeList={true}
              />
            </div>
            <div className="d-flex gap-2">
              <AppButton variant="secondary" size="sm" onClick={onHide}>
                Close
              </AppButton>
              <AppButton
                variant="primary"
                size="sm"
                onClick={() => {
                  onHide()
                  onViewEmployees(selectedPayrollRunId)
                }}
              >
                <IconifyIcon icon="solar:users-group-two-rounded-broken" className="me-1" />
                View Employees
              </AppButton>
            </div>
          </Modal.Footer>
        </div>
      )}
    </AppModal>
  )
}

export default PayrollRunSummaryModal
