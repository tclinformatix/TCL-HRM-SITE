'use client'

import { useEffect, useState, useMemo, useCallback } from 'react'
import { Col, Row, Card, CardBody, CardHeader, CardTitle, Badge, Dropdown, Spinner } from 'react-bootstrap'
import { useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModulePermissions from '@/hooks/useModulePermissions'
import { showToast } from '@/utils/toast'
import useFetchList from '@/hooks/useFetchList'
import useCompanyFilter from '@/hooks/useCompanyFilter'
import useModuleFilters from '@/hooks/useModuleFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import ExportDropdown from '@/components/ui/ExportDropdown'

import { taxSummaryApi } from './utils/taxSummaryApi'
import TaxSummaryFilters from './components/TaxSummaryFilters'
import { useTaxSummaryTableConfig } from './hooks/useTaxSummaryTableConfig'

// Extracted Modals
import FiscalYearSummaryModal from './modals/FiscalYearSummaryModal'
import PayrollRunSummaryModal from './modals/PayrollRunSummaryModal'
import EmployeesWithTaxModal from './modals/EmployeesWithTaxModal'
import EmployeeTaxDetailsModal from './modals/EmployeeTaxDetailsModal'

export const TaxSummaryTab = ({ isTab = false }) => {
  const searchParams = useSearchParams()
  const [submitting, setSubmitting] = useState(false)

  // 1. Permission checks
  const { loading: permissionsLoading, can } = useModulePermissions('tax-summary', [
    'view', 'export', 'excel_export'
  ])

  // Filters State
  const [company, setCompany] = useState(() => searchParams.get('company') || '')
  const [location, setLocation] = useState('')
  const [payrollRun, setPayrollRun] = useState('')
  const [employee, setEmployee] = useState('')
  const [fiscalStart, setFiscalStart] = useState('')
  const [fiscalEnd, setFiscalEnd] = useState('')

  // Module filters hook for search, pagination, and URL state sync
  const {
    pageNo,
    pageSize,
    searchText,
    setSearchText,
    patchUrl,
    activeFilters,
    handlePageChange,
    handlePageSizeChange,
  } = useModuleFilters({
    selectedCompany: company,
    setSelectedCompany: setCompany,
    defaultPageSize: 20,
  })

  // 2. Global Company Context via useCompanyFilter hook
  const {
    companies,
    loading: initLoading,
  } = useCompanyFilter(
    async () => {
      try {
        const res = await taxSummaryApi.getUtils({ static: 'true' })
        if (res) {
          return res.companies || []
        }
      } catch (err) {
        console.error('Error fetching tax summary utils:', err)
      }
      return []
    },
    {
      onCompanySelected: (id) => {
        setCompany(id)
      },
    }
  )

  // 3. Paginated List Fetching via standard useFetchList hook
  const fetchListFilters = useMemo(() => ({
    location_id: location || undefined,
    fiscal_start_year: fiscalStart || undefined,
    fiscal_end_year: fiscalEnd || undefined,
    company_id: company,
    search: activeFilters.search || undefined,
  }), [company, location, fiscalStart, fiscalEnd, activeFilters.search])

  const {
    dataList: payrollRunsData,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
  } = useFetchList(taxSummaryApi.list, {
    companyId: company,
    page: pageNo,
    pageSize: pageSize,
    filters: fetchListFilters,
    passAsObject: true,
    autoFetch: !initLoading && !!company,
  })

  // Exports Loading states
  const [exportFormatFiscal, setExportFormatFiscal] = useState(null)
  const [exportFormatPayroll, setExportFormatPayroll] = useState(null)
  const [exportFormatEmployee, setExportFormatEmployee] = useState(null)

  // Report details state for modals
  const [fiscalYearSummary, setFiscalYearSummary] = useState(null)
  const [payrollRunSummary, setPayrollRunSummary] = useState(null)
  const [employeesWithTax, setEmployeesWithTax] = useState([])
  const [employeeTaxDetails, setEmployeeTaxDetails] = useState(null)

  // Single active state details when viewing directly via filters
  const [directPayrollRunSummary, setDirectPayrollRunSummary] = useState(null)
  const [directEmployeeTaxDetails, setDirectEmployeeTaxDetails] = useState(null)
  const [loadingDirectDetails, setLoadingDirectDetails] = useState(false)

  // Modals visibility states
  const [showFiscalSummaryModal, setShowFiscalSummaryModal] = useState(false)
  const [showPayrollRunSummaryModal, setShowPayrollRunSummaryModal] = useState(false)
  const [showEmployeesWithTaxModal, setShowEmployeesWithTaxModal] = useState(false)
  const [showEmployeeTaxDetailsModal, setShowEmployeeTaxDetailsModal] = useState(false)
  const [selectedPayrollRunId, setSelectedPayrollRunId] = useState(null)

  // 4. Fetch direct detail views when Company + Run (+ Employee) filters are set
  useEffect(() => {
    if (!company) {
      setDirectPayrollRunSummary(null)
      setDirectEmployeeTaxDetails(null)
      return
    }

    const fetchDirectDetails = async () => {
      setLoadingDirectDetails(true)
      try {
        if (employee && payrollRun) {
          // Employee tax breakdown details
          const data = await taxSummaryApi.getEmployeeTaxDetails(payrollRun, employee)
          setDirectEmployeeTaxDetails(data)
          setDirectPayrollRunSummary(null)
        } else if (payrollRun) {
          // Payroll run tax summary
          const data = await taxSummaryApi.getPayrollRunSummary(payrollRun)
          setDirectPayrollRunSummary(data)
          setDirectEmployeeTaxDetails(null)
        } else {
          setDirectPayrollRunSummary(null)
          setDirectEmployeeTaxDetails(null)
        }
      } catch (err) {
        console.error('Failed to load direct tax details:', err)
        showToast('Failed to load details for current filter selection', 'danger')
      } finally {
        setLoadingDirectDetails(false)
      }
    }

    const timer = setTimeout(() => {
      fetchDirectDetails()
    }, 100)

    return () => clearTimeout(timer)
  }, [company, payrollRun, employee])

  // Company selection change
  const handleCompanyFilterChange = useCallback((newCompanyId) => {
    setCompany(newCompanyId)
    setLocation('')
    setPayrollRun('')
    setEmployee('')
    setFiscalStart('')
    setFiscalEnd('')
    setSearchText('')
    setDirectPayrollRunSummary(null)
    setDirectEmployeeTaxDetails(null)
    patchUrl({ company: newCompanyId, page: '1' }, ['search', 'location', 'payroll_run', 'employee', 'fiscal_start', 'fiscal_end'])
  }, [patchUrl, setSearchText])

  // Reset Filters Wrapper
  const handleResetFilters = useCallback(() => {
    setLocation('')
    setPayrollRun('')
    setEmployee('')
    setFiscalStart('')
    setFiscalEnd('')
    setSearchText('')
    setDirectPayrollRunSummary(null)
    setDirectEmployeeTaxDetails(null)
    patchUrl({}, ['search', 'page', 'page_size'])
  }, [patchUrl, setSearchText])

  // 5. Actions / API Operations for Modal Displays
  const fetchFiscalYearSummary = async () => {
    if (!company || !fiscalStart || !fiscalEnd) {
      showToast('Please select Company and Fiscal Start/End dates', 'danger')
      return
    }
    setSubmitting(true)
    try {
      const data = await taxSummaryApi.getFiscalYearSummary({
        company_id: company,
        fiscal_start_year: fiscalStart,
        fiscal_end_year: fiscalEnd,
      })
      setFiscalYearSummary(data)
      setShowFiscalSummaryModal(true)
    } catch (err) {
      console.error('Failed to fetch fiscal summary:', err)
      showToast('Failed to load Fiscal Year summary reports', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // API Call: Payroll Run Summary Modal
  const fetchPayrollRunSummary = async (runId) => {
    setSubmitting(true)
    try {
      const data = await taxSummaryApi.getPayrollRunSummary(runId)
      setPayrollRunSummary(data)
      setSelectedPayrollRunId(runId)
      setShowPayrollRunSummaryModal(true)
    } catch (err) {
      console.error('Failed to fetch payroll run summary:', err)
      showToast('Failed to load payroll run summary report', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // API Call: Employees list with Tax Modal
  const fetchEmployeesWithTax = async (runId) => {
    setSubmitting(true)
    try {
      const data = await taxSummaryApi.getEmployeesWithTax(runId)
      const list = data.employees || data.results || (Array.isArray(data) ? data : [])
      setEmployeesWithTax(list)
      setSelectedPayrollRunId(runId)
      setShowEmployeesWithTaxModal(true)
    } catch (err) {
      console.error('Failed to fetch employees with tax:', err)
      showToast('Failed to load employees tax deductions directory', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // API Call: Individual Employee Detailed Breakdown Modal
  const fetchEmployeeTaxDetails = async (runId, employeeId) => {
    setSubmitting(true)
    try {
      const data = await taxSummaryApi.getEmployeeTaxDetails(runId, employeeId)
      setEmployeeTaxDetails(data)
      setSelectedPayrollRunId(runId)
      setShowEmployeeTaxDetailsModal(true)
    } catch (err) {
      console.error('Failed to fetch employee tax details:', err)
      showToast('Failed to load detailed employee calculations', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // 6. Reports File Exports (PDF / Excel)
  const handleExportFiscalYearSummary = async (format) => {
    setExportFormatFiscal(format)
    try {
      await taxSummaryApi.exportFiscalYearSummary(
        {
          company_id: company,
          fiscal_start_year: fiscalStart,
          fiscal_end_year: fiscalEnd,
        },
        format
      )
      showToast(`${format === 'excel' ? 'Excel' : 'PDF'} downloaded successfully`, 'success')
    } catch (err) {
      console.error('Failed to export fiscal summary:', err)
      showToast('Report generation failed', 'danger')
    } finally {
      setExportFormatFiscal(null)
    }
  }

  const handleExportPayrollRunSummary = async (runId, format, withEmployees) => {
    const formatKey = `${format}-${withEmployees ? 'employees' : 'summary'}`
    setExportFormatPayroll(formatKey)
    try {
      await taxSummaryApi.exportPayrollRunSummary(runId, format, withEmployees)
      showToast(`${format === 'excel' ? 'Excel' : 'PDF'} downloaded successfully`, 'success')
    } catch (err) {
      console.error('Failed to export payroll run summary:', err)
      showToast('Report generation failed', 'danger')
    } finally {
      setExportFormatPayroll(null)
    }
  }

  const handleExportEmployeeTaxDetails = async (runId, employeeId, format) => {
    setExportFormatEmployee(format)
    try {
      await taxSummaryApi.exportEmployeeTaxDetails(runId, employeeId, format)
      showToast(`${format === 'excel' ? 'Excel' : 'PDF'} downloaded successfully`, 'success')
    } catch (err) {
      console.error('Failed to export employee details:', err)
      showToast('Report generation failed', 'danger')
    } finally {
      setExportFormatEmployee(null)
    }
  }

  // Utilities / Format Helpers
  const formatCurrency = (amount) => {
    if (!amount && amount !== 0) return '0.00'
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount
    return new Intl.NumberFormat('en-US', {
      style: 'decimal',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(numAmount)
  }

  // Helper: Python Decimal/String progressive tax list parser
  const parseProgressiveTaxBreakdown = (description) => {
    try {
      if (!description || typeof description !== 'string') return null
      const lines = description.split('\n')
      const breakdownLine = lines.find((line) => line.includes('Total breakdown :'))
      if (!breakdownLine) return null

      const jsonPart = breakdownLine.split('Total breakdown : ')[1]
      if (!jsonPart) return null

      const cleanJsonString = jsonPart
        .replace(/Decimal\('([^']+)'\)/g, '"$1"')
        .replace(/'/g, '"')

      return JSON.parse(cleanJsonString)
    } catch (error) {
      console.error('Error parsing progressive tax breakdown:', error)
      return null
    }
  }

  // Table Configuration for Payroll Runs List via separate hook
  const { columns, actions, searchPlaceholder } = useTaxSummaryTableConfig({
    onViewSummary: fetchPayrollRunSummary,
    onViewEmployees: fetchEmployeesWithTax,
  })

  return (
    <PageAccessGuard featureName="tax-summary" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Payroll Management"
        title="Tax Summary"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        {!isTab && <PageTitle title="Tax Summary" />}

        <Row>
          <Col xl={12}>
            {/* Filter Panel */}
            <TaxSummaryFilters
              companies={companies}
              company={company}
              onCompanyChange={handleCompanyFilterChange}
              location={location}
              onLocationChange={setLocation}
              payrollRun={payrollRun}
              onPayrollRunChange={setPayrollRun}
              employee={employee}
              onEmployeeChange={setEmployee}
              fiscalStart={fiscalStart}
              onFiscalStartChange={setFiscalStart}
              fiscalEnd={fiscalEnd}
              onFiscalEndChange={setFiscalEnd}
              onResetFilters={handleResetFilters}
              isResetDisabled={!company && !location && !payrollRun && !employee && !fiscalStart && !fiscalEnd && !searchText}
              onFiscalSummaryClick={fetchFiscalYearSummary}
              hasExportPermission={can.export}
              hasExcelExportPermission={can.excel_export}
              onExportFiscalSummary={handleExportFiscalYearSummary}
              exportFormat={exportFormatFiscal}
            />

            {/* Direct Details Views */}
            {loadingDirectDetails ? (
              <Card className="mt-3">
                <CardBody className="text-center py-5">
                  <Spinner animation="border" variant="primary" size="sm" className="me-2" />
                  <span>Loading details for current filters selection...</span>
                </CardBody>
              </Card>
            ) : directEmployeeTaxDetails ? (
              /* CASE 1: DIRECT VIEW EMPLOYEE CALCULATION DETAILS CARD */
              <Card className="mt-3 border shadow-sm">
                <CardHeader className="bg-white border-bottom py-3 d-flex justify-content-between align-items-center">
                  <CardTitle as="h4" className="mb-0">
                    <IconifyIcon icon="solar:document-text-broken" className="me-2 text-primary" />
                    Employee Tax Details: {directEmployeeTaxDetails.employee.name}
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
                  <Row className="mb-4">
                    <Col md={6}>
                      <div className="bg-light rounded p-3 h-100">
                        <h6 className="fw-semibold mb-3">Employee Information</h6>
                        <Row className="g-2 fs-14">
                          <Col xs={4} className="text-muted">Employee ID:</Col>
                          <Col xs={8} className="fw-medium">{directEmployeeTaxDetails.employee.employee_id}</Col>

                          <Col xs={4} className="text-muted">Name:</Col>
                          <Col xs={8} className="fw-medium">{directEmployeeTaxDetails.employee.name}</Col>

                          <Col xs={4} className="text-muted">Net Salary:</Col>
                          <Col xs={8} className="fw-medium">৳{formatCurrency(directEmployeeTaxDetails.net_salary)}</Col>
                        </Row>
                      </div>
                    </Col>
                    <Col md={6}>
                      <div className="bg-warning bg-opacity-10 border border-warning border-opacity-20 rounded p-3 h-100 text-center d-flex flex-column justify-content-center align-items-center">
                        <IconifyIcon icon="solar:calculator-broken" className="text-warning fs-36 mb-2" />
                        <h3 className="text-warning mb-1">৳{formatCurrency(directEmployeeTaxDetails.tax_summary.total_tax_deducted)}</h3>
                        <span className="text-muted fs-13">Total Tax Deducted</span>
                      </div>
                    </Col>
                  </Row>

                  {/* Detailed Calculation */}
                  {directEmployeeTaxDetails.detailed_tax_information && directEmployeeTaxDetails.detailed_tax_information.length > 0 && (
                    <div className="mt-4">
                      <h5 className="mb-3">Detailed Tax Calculations</h5>
                      <div className="table-responsive">
                        <table className="table table-sm table-striped border align-middle">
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
                            {directEmployeeTaxDetails.detailed_tax_information.map((taxInfo, index) => (
                              <tr key={index}>
                                <td>
                                  <Badge bg="info" className="fs-11">
                                    {taxInfo.line_item_type}
                                  </Badge>
                                </td>
                                <td style={{ maxWidth: '280px', whiteSpace: 'normal' }}>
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
                                <td>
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

                      {/* Progressive Tax Breakdown if exists */}
                      {directEmployeeTaxDetails.detailed_tax_information
                        .filter(taxInfo => taxInfo.line_item_type === 'PROGRESSIVE TAX')
                        .map((taxInfo, index) => {
                          const brackets = parseProgressiveTaxBreakdown(taxInfo.description)
                          return brackets ? (
                            <div key={index} className="mt-4 p-3 bg-light rounded border">
                              <h6 className="mb-3 d-flex align-items-center">
                                <IconifyIcon icon="solar:calculator-broken" className="me-2 text-success" />
                                Progressive Tax Bracket Breakdown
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
                                      <td colSpan="4" className="text-end fw-bold text-success">Total Progressive Tax:</td>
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
                        })}
                    </div>
                  )}
                </CardBody>
              </Card>
            ) : directPayrollRunSummary ? (
              /* CASE 2: DIRECT VIEW RUN SUMMARY DETAILS CARD */
              <Card className="mt-3 border shadow-sm">
                <CardHeader className="bg-white border-bottom py-3 d-flex justify-content-between align-items-center">
                  <CardTitle as="h4" className="mb-0">
                    <IconifyIcon icon="solar:chart-square-broken" className="me-2 text-primary" />
                    Payroll Run summary: {directPayrollRunSummary.payroll_run.run_name}
                  </CardTitle>
                  <div className="d-flex gap-2">
                    <AppButton
                      variant="outline-primary"
                      size="sm"
                      onClick={() => fetchEmployeesWithTax(payrollRun)}
                    >
                      <IconifyIcon icon="solar:users-group-two-rounded-broken" className="me-1" />
                      View Employees
                    </AppButton>
                    <ExportDropdown
                      onExport={(format, withEmployees) => handleExportPayrollRunSummary(payrollRun, format, withEmployees)}
                      can={can}
                      exportFormat={exportFormatPayroll}
                      hasEmployeeList={true}
                    />
                  </div>
                </CardHeader>
                <CardBody>
                  <div className="bg-light rounded p-3 mb-4">
                    <h6 className="fw-semibold mb-2">Payroll Run Information</h6>
                    <Row className="g-2 fs-14">
                      <Col md={3}>
                        <small className="text-muted d-block">Run Name</small>
                        <span className="fw-medium">{directPayrollRunSummary.payroll_run.run_name}</span>
                      </Col>
                      <Col md={3}>
                        <small className="text-muted d-block">Company</small>
                        <span className="fw-medium">{directPayrollRunSummary.payroll_run.company}</span>
                      </Col>
                      <Col md={3}>
                        <small className="text-muted d-block">Pay Period</small>
                        <span className="fw-medium">{directPayrollRunSummary.payroll_run.pay_period}</span>
                      </Col>
                      <Col md={3}>
                        <small className="text-muted d-block">Total Employees</small>
                        <span className="fw-medium">{directPayrollRunSummary.employees_count}</span>
                      </Col>
                    </Row>
                  </div>

                  <Row className="g-3">
                    <Col md={6}>
                      <div className="bg-primary bg-opacity-10 border border-primary border-opacity-20 rounded p-4 text-center">
                        <IconifyIcon icon="solar:wallet-money-broken" className="text-primary fs-36 mb-2" />
                        <h3 className="text-primary mb-1">৳{formatCurrency(directPayrollRunSummary.total_net_salary)}</h3>
                        <span className="text-muted">Total Net Salary Paid</span>
                      </div>
                    </Col>
                    <Col md={6}>
                      <div className="bg-warning bg-opacity-10 border border-warning border-opacity-20 rounded p-4 text-center">
                        <IconifyIcon icon="solar:calculator-broken" className="text-warning fs-36 mb-2" />
                        <h3 className="text-warning mb-1">৳{formatCurrency(directPayrollRunSummary.total_tax_deducted)}</h3>
                        <span className="text-muted">Total Tax Deducted</span>
                      </div>
                    </Col>
                  </Row>
                </CardBody>
              </Card>
            ) : (
              /* DEFAULT: SHOW PAYROLL RUNS TABLE */
              <div className="mt-3">
                <SmartTableSection
                  title="Payroll Runs Tax Directory"
                  columns={columns}
                  data={payrollRunsData || []}
                  actions={actions}
                  can={can}
                  company={company}
                  loading={tableLoading}
                  pagination={pagination}
                  onPageChange={handlePageChange}
                  onPageSizeChange={handlePageSizeChange}
                  searchPlaceholder={searchPlaceholder}
                  searchText={searchText}
                  searchValue={searchText}
                  onSearchChange={setSearchText}
                  showSerial={true}
                  striped={false}
                  bordered={true}
                />
              </div>
            )}
          </Col>
        </Row>

        {/* MODAL: FISCAL YEAR SUMMARY */}
        <FiscalYearSummaryModal
          show={showFiscalSummaryModal}
          onHide={() => setShowFiscalSummaryModal(false)}
          submitting={submitting}
          fiscalYearSummary={fiscalYearSummary}
          formatCurrency={formatCurrency}
          can={can}
          onExport={handleExportFiscalYearSummary}
          exportFormat={exportFormatFiscal}
        />

        {/* MODAL: PAYROLL RUN SUMMARY */}
        <PayrollRunSummaryModal
          show={showPayrollRunSummaryModal}
          onHide={() => setShowPayrollRunSummaryModal(false)}
          payrollRunSummary={payrollRunSummary}
          selectedPayrollRunId={selectedPayrollRunId}
          formatCurrency={formatCurrency}
          can={can}
          onExport={handleExportPayrollRunSummary}
          onViewEmployees={fetchEmployeesWithTax}
          exportFormat={exportFormatPayroll}
          onRefresh={() => fetchPayrollRunSummary(selectedPayrollRunId)}
          loading={submitting}
        />

        {/* MODAL: EMPLOYEES WITH TAX LIST */}
        <EmployeesWithTaxModal
          show={showEmployeesWithTaxModal}
          onHide={() => setShowEmployeesWithTaxModal(false)}
          employeesWithTax={employeesWithTax}
          formatCurrency={formatCurrency}
          selectedPayrollRunId={selectedPayrollRunId}
          onViewDetails={fetchEmployeeTaxDetails}
        />

        {/* MODAL: EMPLOYEE TAX DETAILS SUMMARY */}
        <EmployeeTaxDetailsModal
          show={showEmployeeTaxDetailsModal}
          onHide={() => setShowEmployeeTaxDetailsModal(false)}
          employeeTaxDetails={employeeTaxDetails}
          selectedPayrollRunId={selectedPayrollRunId}
          formatCurrency={formatCurrency}
          parseProgressiveTaxBreakdown={parseProgressiveTaxBreakdown}
          can={can}
          onExport={handleExportEmployeeTaxDetails}
          onBackToEmployees={fetchEmployeesWithTax}
          exportFormat={exportFormatEmployee}
        />

      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default TaxSummaryTab
