'use client';

import React from 'react';
import { Row, Col, Badge } from 'react-bootstrap';
import { AppModal, IconifyIcon } from '@/core';
import ExportDropdown from '@/components/ui/ExportDropdown';

export default function FiscalYearSummaryModal({
  show,
  onHide,
  submitting,
  fiscalYearSummary,
  formatCurrency,
  can,
  onExport,
  exportFormat = null,
}) {
  const exportDropdown = (
    <ExportDropdown
      onExport={onExport}
      can={can}
      exportFormat={exportFormat}
      disabled={submitting}
    />
  );

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title={
        <div className="d-flex align-items-center">
          <IconifyIcon icon="solar:chart-square-broken" className="me-2 text-primary" />
          <span>Fiscal Year Tax Summary</span>
        </div>
      }
      size="lg"
      showFooter={true}
      showSubmit={false}
      cancelLabel="Close"
      extraFooterContent={exportDropdown}
    >
      {fiscalYearSummary && (
        <div>
          <Row className="g-3 mb-4">
            <Col md={6}>
              <div className="bg-primary bg-opacity-10 rounded p-3 text-center">
                <IconifyIcon icon="solar:wallet-money-broken" className="text-primary fs-24 mb-2" />
                <h4 className="text-primary mb-1">
                  ৳{formatCurrency(fiscalYearSummary.total_net_salary)}
                </h4>
                <p className="text-muted mb-0 fs-13">Total Net Salary</p>
              </div>
            </Col>
            <Col md={6}>
              <div className="bg-warning bg-opacity-10 rounded p-3 text-center">
                <IconifyIcon icon="solar:calculator-broken" className="text-warning fs-24 mb-2" />
                <h4 className="text-warning mb-1">
                  ৳{formatCurrency(fiscalYearSummary.total_tax_deducted)}
                </h4>
                <p className="text-muted mb-0 fs-13">Total Tax Deducted</p>
              </div>
            </Col>
          </Row>

          <Row className="g-3 mb-4">
            <Col md={6}>
              <div className="bg-info bg-opacity-10 rounded p-3 text-center">
                <IconifyIcon icon="solar:documents-broken" className="text-info fs-24 mb-2" />
                <h4 className="text-info mb-1">{fiscalYearSummary.payroll_runs_count}</h4>
                <p className="text-muted mb-0 fs-13">Payroll Runs Count</p>
              </div>
            </Col>
            <Col md={6}>
              <div className="bg-success bg-opacity-10 rounded p-3 text-center">
                <IconifyIcon icon="solar:calendar-broken" className="text-success fs-24 mb-2" />
                <h4 className="text-success mb-1 fs-15">
                  {fiscalYearSummary.fiscal_year?.start_date} to{' '}
                  {fiscalYearSummary.fiscal_year?.end_date}
                </h4>
                <p className="text-muted mb-0 fs-13">Fiscal Period</p>
              </div>
            </Col>
          </Row>

          <h6 className="fw-semibold mb-3">Payroll Runs Directory</h6>
          <div className="table-responsive bg-body rounded border">
            <table className="table table-sm align-middle text-nowrap table-hover mb-0">
              <thead className="table-light">
                <tr>
                  <th>Payroll Run</th>
                  <th>Pay Period</th>
                  <th className="text-center">Employees</th>
                  <th className="text-end">Net Salary</th>
                  <th className="text-end">Tax Deducted</th>
                </tr>
              </thead>
              <tbody>
                {fiscalYearSummary.payroll_runs?.map((run) => (
                  <tr key={run.id}>
                    <td className="fw-medium text-body">{run.run_name}</td>
                    <td>{run.pay_period}</td>
                    <td className="text-center">
                      <Badge bg="secondary-subtle" className="text-body border fs-12 fw-semibold">
                        {run.employees_count}
                      </Badge>
                    </td>
                    <td className="text-end fw-semibold font-monospace">
                      ৳{formatCurrency(run.total_net_salary)}
                    </td>
                    <td className="text-end fw-bold text-warning font-monospace">
                      ৳{formatCurrency(run.total_tax_deducted)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </AppModal>
  );
}
