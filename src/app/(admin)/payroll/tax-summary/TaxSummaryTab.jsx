'use client';

import React, { useState, useCallback } from 'react';
import { Col, Row, Card, CardBody, CardHeader, CardTitle, Badge, Spinner } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import {
  AppButton,
  CrudFilterPanel,
  CrudHeaderActions,
  IconifyIcon,
  ModuleGuard,
  PageTitle,
  SmartTableSection,
  formatDateText,
  showToast,
  useCrudList,
} from '@/core';
import ExportDropdown from '@/components/ui/ExportDropdown';

import { TAX_SUMMARY_CONFIG } from './config/module.config';
import { taxSummaryApi } from './utils/taxSummaryApi';
import { formatTaxCurrency, parseProgressiveTaxBreakdown } from './utils/taxFormatters';
import { useTaxSummaryTableConfig } from './hooks/useTaxSummaryTableConfig';
import FiscalYearSummaryModal from './modals/FiscalYearSummaryModal';
import PayrollRunSummaryModal from './modals/PayrollRunSummaryModal';
import EmployeesWithTaxModal from './modals/EmployeesWithTaxModal';
import EmployeeTaxDetailsModal from './modals/EmployeeTaxDetailsModal';

export const TaxSummaryTab = ({ isTab = false }) => {
  const crud = useCrudList(TAX_SUMMARY_CONFIG, taxSummaryApi);
  const { can, company, filterValues } = crud;

  const payrollRun = filterValues?.payroll_run_id || '';
  const employee = filterValues?.employee_id || '';
  const fiscalStart = filterValues?.fiscal_start_year || '';
  const fiscalEnd = filterValues?.fiscal_end_year || '';

  const [submitting, setSubmitting] = useState(false);

  // Exports loading states
  const [exportFormatFiscal, setExportFormatFiscal] = useState(null);
  const [exportFormatPayroll, setExportFormatPayroll] = useState(null);
  const [exportFormatEmployee, setExportFormatEmployee] = useState(null);

  // Modal state (each response carries its own filter/run snapshot)
  const [fiscalSummaryState, setFiscalSummaryState] = useState({ data: null, params: null });
  const [payrollRunSummaryState, setPayrollRunSummaryState] = useState({ data: null, runId: null });
  const [employeesWithTaxState, setEmployeesWithTaxState] = useState({ list: [], runId: null });
  const [employeeTaxDetailsState, setEmployeeTaxDetailsState] = useState({ data: null, runId: null });

  const [showFiscalSummaryModal, setShowFiscalSummaryModal] = useState(false);
  const [showPayrollRunSummaryModal, setShowPayrollRunSummaryModal] = useState(false);
  const [showEmployeesWithTaxModal, setShowEmployeesWithTaxModal] = useState(false);
  const [showEmployeeTaxDetailsModal, setShowEmployeeTaxDetailsModal] = useState(false);

  // Direct detail views when Payroll Run (+ Employee) filters are active
  const {
    data: directEmployeeTaxDetails,
    isLoading: loadingDirectEmployee,
    error: directEmployeeError,
  } = useQuery({
    queryKey: ['tax-summary', 'direct-employee', company, payrollRun, employee],
    queryFn: () => taxSummaryApi.getEmployeeTaxDetails(payrollRun, employee),
    enabled: Boolean(company && payrollRun && employee),
    staleTime: 30 * 1000,
  });

  const {
    data: directPayrollRunSummary,
    isLoading: loadingDirectRun,
    error: directRunError,
  } = useQuery({
    queryKey: ['tax-summary', 'direct-run', company, payrollRun],
    queryFn: () => taxSummaryApi.getPayrollRunSummary(payrollRun),
    enabled: Boolean(company && payrollRun && !employee),
    staleTime: 30 * 1000,
  });

  const isDirectEmployeeView = Boolean(company && payrollRun && employee);
  const isDirectRunView = Boolean(company && payrollRun && !employee);
  const loadingDirectDetails = isDirectEmployeeView
    ? loadingDirectEmployee
    : isDirectRunView
    ? loadingDirectRun
    : false;
  const directError = isDirectEmployeeView
    ? directEmployeeError
    : isDirectRunView
    ? directRunError
    : null;

  // Modal API Operations
  const fetchFiscalYearSummary = useCallback(async () => {
    if (!company || !fiscalStart || !fiscalEnd) {
      showToast('Please select Company and Fiscal Start/End dates.', 'danger');
      return;
    }
    const requestParams = {
      company_id: company,
      fiscal_start_year: fiscalStart,
      fiscal_end_year: fiscalEnd,
    };
    setSubmitting(true);
    try {
      const data = await taxSummaryApi.getFiscalYearSummary(requestParams);
      setFiscalSummaryState({ data, params: requestParams });
      setShowFiscalSummaryModal(true);
    } catch (err) {
      showToast(err?.message || 'Failed to load Fiscal Year summary report.', 'danger');
    } finally {
      setSubmitting(false);
    }
  }, [company, fiscalStart, fiscalEnd]);

  const fetchPayrollRunSummary = useCallback(async (runId) => {
    if (!runId) return;
    setSubmitting(true);
    try {
      const data = await taxSummaryApi.getPayrollRunSummary(runId);
      setPayrollRunSummaryState({ data, runId });
      setShowPayrollRunSummaryModal(true);
    } catch (err) {
      showToast(err?.message || 'Failed to load payroll run summary report.', 'danger');
    } finally {
      setSubmitting(false);
    }
  }, []);

  const fetchEmployeesWithTax = useCallback(async (runId) => {
    if (!runId) return;
    setSubmitting(true);
    try {
      const data = await taxSummaryApi.getEmployeesWithTax(runId);
      const list = data?.employees || data?.results || (Array.isArray(data) ? data : []);
      setEmployeesWithTaxState({ list, runId });
      setShowEmployeesWithTaxModal(true);
    } catch (err) {
      showToast(err?.message || 'Failed to load employees tax deductions directory.', 'danger');
    } finally {
      setSubmitting(false);
    }
  }, []);

  const fetchEmployeeTaxDetails = useCallback(async (runId, employeeId) => {
    if (!runId || !employeeId) return;
    setSubmitting(true);
    try {
      const data = await taxSummaryApi.getEmployeeTaxDetails(runId, employeeId);
      setEmployeeTaxDetailsState({ data, runId });
      setShowEmployeeTaxDetailsModal(true);
    } catch (err) {
      showToast(err?.message || 'Failed to load detailed employee tax calculations.', 'danger');
    } finally {
      setSubmitting(false);
    }
  }, []);

  // File Exports (PDF / Excel)
  const handleExportFiscalYearSummary = useCallback(
    async (format, snapshotParams = null) => {
      const params = snapshotParams || {
        company_id: company,
        fiscal_start_year: fiscalStart,
        fiscal_end_year: fiscalEnd,
      };
      setExportFormatFiscal(format);
      try {
        await taxSummaryApi.exportFiscalYearSummary(params, format);
        showToast(format === 'excel' ? 'Excel downloaded successfully.' : 'PDF opened in a new tab.', 'success');
      } catch (err) {
        showToast(err?.message || 'Report generation failed.', 'danger');
      } finally {
        setExportFormatFiscal(null);
      }
    },
    [company, fiscalStart, fiscalEnd]
  );

  const handleExportPayrollRunSummary = useCallback(async (runId, format, withEmployees) => {
    const formatKey = `${format}-${withEmployees ? 'employees' : 'summary'}`;
    setExportFormatPayroll(formatKey);
    try {
      await taxSummaryApi.exportPayrollRunSummary(runId, format, withEmployees);
      showToast(format === 'excel' ? 'Excel downloaded successfully.' : 'PDF opened in a new tab.', 'success');
    } catch (err) {
      showToast(err?.message || 'Report generation failed.', 'danger');
    } finally {
      setExportFormatPayroll(null);
    }
  }, []);

  const handleExportEmployeeTaxDetails = useCallback(async (runId, employeeId, format) => {
    setExportFormatEmployee(format);
    try {
      await taxSummaryApi.exportEmployeeTaxDetails(runId, employeeId, format);
      showToast(format === 'excel' ? 'Excel downloaded successfully.' : 'PDF opened in a new tab.', 'success');
    } catch (err) {
      showToast(err?.message || 'Report generation failed.', 'danger');
    } finally {
      setExportFormatEmployee(null);
    }
  }, []);

  const { columns, actions, searchPlaceholder } = useTaxSummaryTableConfig({
    onViewSummary: fetchPayrollRunSummary,
    onViewEmployees: fetchEmployeesWithTax,
  });

  const fiscalActions =
    company && fiscalStart && fiscalEnd ? (
      <>
        <AppButton
          variant="soft-info"
          size="sm"
          icon="solar:chart-square-broken"
          onClick={fetchFiscalYearSummary}
          loading={submitting}
        >
          View Fiscal Summary
        </AppButton>
        <ExportDropdown
          onExport={handleExportFiscalYearSummary}
          can={can}
          exportFormat={exportFormatFiscal}
        />
      </>
    ) : null;

  return (
    <ModuleGuard
      config={TAX_SUMMARY_CONFIG}
      can={can}
      loading={crud.permissionsLoading || crud.companyLoading}
      apiError={crud.apiError}
    >
      {!isTab && <PageTitle title={TAX_SUMMARY_CONFIG.title} />}

      <CrudFilterPanel
        {...crud.filterProps}
        guideId="payroll.taxSummary.filters"
        defaultCollapsed={false}
      />

      <Row className="g-0 mb-2">
        <Col xs={12}>
          <CrudHeaderActions
            config={TAX_SUMMARY_CONFIG}
            guideId="payroll.taxSummary.filters"
            hasFilters={crud.totalFilterCount > 0}
            activeFilterCount={crud.activeFilterCount}
            onResetFilters={crud.handleResetFilters}
            canCreate={false}
            canAuditViewModel={false}
            canExport={false}
            extraActions={fiscalActions}
          />
        </Col>
      </Row>

      <Row className="g-0">
        <Col xl={12}>
          {loadingDirectDetails ? (
            <Card className="mt-2">
              <CardBody className="text-center py-5">
                <Spinner animation="border" variant="primary" size="sm" className="me-2" />
                <span>Loading details for current filter selection...</span>
              </CardBody>
            </Card>
          ) : directError ? (
            <Card className="mt-2 border-danger">
              <CardBody className="text-center py-4 text-danger">
                {directError.message || 'Failed to load details for current filter selection.'}
              </CardBody>
            </Card>
          ) : directEmployeeTaxDetails ? (
            <Card className="mt-2 border shadow-sm">
              <CardHeader className="bg-body border-bottom py-3 d-flex justify-content-between align-items-center flex-wrap gap-2">
                <CardTitle as="h4" className="mb-0">
                  <IconifyIcon icon="solar:document-text-broken" className="me-2 text-primary" />
                  Employee Tax Details: {directEmployeeTaxDetails.employee?.name}
                </CardTitle>
                <div className="d-flex gap-2">
                  <ExportDropdown
                    onExport={(format) => handleExportEmployeeTaxDetails(payrollRun, employee, format)}
                    can={can}
                    exportFormat={exportFormatEmployee}
                  />
                </div>
              </CardHeader>
              <CardBody>
                <Row className="mb-4 g-3">
                  <Col md={6}>
                    <div className="bg-body-tertiary rounded p-3 h-100">
                      <h6 className="fw-semibold mb-3">Employee Information</h6>
                      <Row className="g-2 fs-14">
                        <Col xs={4} className="text-muted">Employee ID:</Col>
                        <Col xs={8} className="fw-medium font-monospace">
                          {directEmployeeTaxDetails.employee?.employee_id}
                        </Col>

                        <Col xs={4} className="text-muted">Name:</Col>
                        <Col xs={8} className="fw-medium">
                          {directEmployeeTaxDetails.employee?.name}
                        </Col>

                        <Col xs={4} className="text-muted">Net Salary:</Col>
                        <Col xs={8} className="fw-medium font-monospace">
                          ৳{formatTaxCurrency(directEmployeeTaxDetails.net_salary)}
                        </Col>
                      </Row>
                    </div>
                  </Col>
                  <Col md={6}>
                    <div className="bg-warning bg-opacity-10 border border-warning border-opacity-25 rounded p-3 h-100 text-center d-flex flex-column justify-content-center align-items-center">
                      <IconifyIcon icon="solar:calculator-broken" className="text-warning fs-36 mb-2" />
                      <h3 className="text-warning mb-1">
                        ৳{formatTaxCurrency(directEmployeeTaxDetails.tax_summary?.total_tax_deducted)}
                      </h3>
                      <span className="text-muted fs-13">Total Tax Deducted</span>
                    </div>
                  </Col>
                </Row>

                {Array.isArray(directEmployeeTaxDetails.detailed_tax_information) &&
                  directEmployeeTaxDetails.detailed_tax_information.length > 0 && (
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
                            {directEmployeeTaxDetails.detailed_tax_information.map((taxInfo, index) => (
                              <tr key={taxInfo.id ?? index}>
                                <td>
                                  <Badge bg="info" className="fs-11">
                                    {taxInfo.line_item_type}
                                  </Badge>
                                </td>
                                <td style={{ maxWidth: '280px', whiteSpace: 'normal' }}>
                                  {taxInfo.line_item_type === 'PROGRESSIVE TAX' ? (
                                    <span className="text-success fw-medium">
                                      Progressive Tax Calculation
                                    </span>
                                  ) : (
                                    taxInfo.description
                                  )}
                                </td>
                                <td className="fw-medium font-monospace">
                                  ৳{formatTaxCurrency(taxInfo.amount)}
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
                                <td>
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

                      {directEmployeeTaxDetails.detailed_tax_information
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
                                          ৳{formatTaxCurrency(bracket.min_amount)} - ৳
                                          {formatTaxCurrency(bracket.max_amount)}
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
                                          ৳{formatTaxCurrency(bracket.taxable_amount)}
                                        </td>
                                        <td className="text-end fw-semibold font-monospace">
                                          ৳{formatTaxCurrency(bracket.tax_amount)}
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
                                        {formatTaxCurrency(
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
              </CardBody>
            </Card>
          ) : directPayrollRunSummary ? (
            <Card className="mt-2 border shadow-sm">
              <CardHeader className="bg-body border-bottom py-3 d-flex justify-content-between align-items-center flex-wrap gap-2">
                <CardTitle as="h4" className="mb-0">
                  <IconifyIcon icon="solar:chart-square-broken" className="me-2 text-primary" />
                  Payroll Run Summary: {directPayrollRunSummary.payroll_run?.run_name}
                </CardTitle>
                <div className="d-flex gap-2">
                  <AppButton
                    variant="outline-primary"
                    size="sm"
                    onClick={() => fetchEmployeesWithTax(payrollRun)}
                  >
                    <IconifyIcon
                      icon="solar:users-group-two-rounded-broken"
                      className="me-1"
                    />
                    View Employees
                  </AppButton>
                  <ExportDropdown
                    onExport={(format, withEmployees) =>
                      handleExportPayrollRunSummary(payrollRun, format, withEmployees)
                    }
                    can={can}
                    exportFormat={exportFormatPayroll}
                    hasEmployeeList={true}
                  />
                </div>
              </CardHeader>
              <CardBody>
                <div className="bg-body-tertiary rounded p-3 mb-4">
                  <h6 className="fw-semibold mb-2">Payroll Run Information</h6>
                  <Row className="g-2 fs-14">
                    <Col md={3}>
                      <small className="text-muted d-block">Run Name</small>
                      <span className="fw-medium">
                        {directPayrollRunSummary.payroll_run?.run_name}
                      </span>
                    </Col>
                    <Col md={3}>
                      <small className="text-muted d-block">Company</small>
                      <span className="fw-medium">
                        {directPayrollRunSummary.payroll_run?.company}
                      </span>
                    </Col>
                    <Col md={3}>
                      <small className="text-muted d-block">Pay Period</small>
                      <span className="fw-medium">
                        {directPayrollRunSummary.payroll_run?.pay_period}
                      </span>
                    </Col>
                    <Col md={3}>
                      <small className="text-muted d-block">Total Employees</small>
                      <span className="fw-medium">{directPayrollRunSummary.employees_count}</span>
                    </Col>
                  </Row>
                </div>

                <Row className="g-3">
                  <Col md={6}>
                    <div className="bg-primary bg-opacity-10 border border-primary border-opacity-25 rounded p-4 text-center">
                      <IconifyIcon
                        icon="solar:wallet-money-broken"
                        className="text-primary fs-36 mb-2"
                      />
                      <h3 className="text-primary mb-1">
                        ৳{formatTaxCurrency(directPayrollRunSummary.total_net_salary)}
                      </h3>
                      <span className="text-muted">Total Net Salary Paid</span>
                    </div>
                  </Col>
                  <Col md={6}>
                    <div className="bg-warning bg-opacity-10 border border-warning border-opacity-25 rounded p-4 text-center">
                      <IconifyIcon
                        icon="solar:calculator-broken"
                        className="text-warning fs-36 mb-2"
                      />
                      <h3 className="text-warning mb-1">
                        ৳{formatTaxCurrency(directPayrollRunSummary.total_tax_deducted)}
                      </h3>
                      <span className="text-muted">Total Tax Deducted</span>
                    </div>
                  </Col>
                </Row>
              </CardBody>
            </Card>
          ) : (
            <SmartTableSection
              title="Payroll Runs Tax Directory"
              titleIcon="solar:pie-chart-broken"
              columns={columns}
              actions={actions}
              can={can}
              isNavigation={false}
              searchPlaceholder={searchPlaceholder}
              showSerial={true}
              striped={false}
              bordered={true}
              emptyText="No payroll run tax records found."
              guideId="payroll.taxSummary.list"
              {...crud.tableProps}
            />
          )}
        </Col>
      </Row>

      <FiscalYearSummaryModal
        show={showFiscalSummaryModal}
        onHide={() => setShowFiscalSummaryModal(false)}
        submitting={submitting}
        fiscalYearSummary={fiscalSummaryState.data}
        formatCurrency={formatTaxCurrency}
        can={can}
        onExport={(format) => handleExportFiscalYearSummary(format, fiscalSummaryState.params)}
        exportFormat={exportFormatFiscal}
      />

      <PayrollRunSummaryModal
        show={showPayrollRunSummaryModal}
        onHide={() => setShowPayrollRunSummaryModal(false)}
        payrollRunSummary={payrollRunSummaryState.data}
        selectedPayrollRunId={payrollRunSummaryState.runId}
        formatCurrency={formatTaxCurrency}
        can={can}
        onExport={handleExportPayrollRunSummary}
        onViewEmployees={fetchEmployeesWithTax}
        exportFormat={exportFormatPayroll}
        onRefresh={() => fetchPayrollRunSummary(payrollRunSummaryState.runId)}
        loading={submitting}
      />

      <EmployeesWithTaxModal
        show={showEmployeesWithTaxModal}
        onHide={() => setShowEmployeesWithTaxModal(false)}
        employeesWithTax={employeesWithTaxState.list}
        formatCurrency={formatTaxCurrency}
        selectedPayrollRunId={employeesWithTaxState.runId}
        onViewDetails={fetchEmployeeTaxDetails}
      />

      <EmployeeTaxDetailsModal
        show={showEmployeeTaxDetailsModal}
        onHide={() => setShowEmployeeTaxDetailsModal(false)}
        employeeTaxDetails={employeeTaxDetailsState.data}
        selectedPayrollRunId={employeeTaxDetailsState.runId}
        formatCurrency={formatTaxCurrency}
        parseProgressiveTaxBreakdown={parseProgressiveTaxBreakdown}
        can={can}
        onExport={handleExportEmployeeTaxDetails}
        onBackToEmployees={fetchEmployeesWithTax}
        exportFormat={exportFormatEmployee}
      />
    </ModuleGuard>
  );
};

export default TaxSummaryTab;
