'use client'

import { useEffect, useState, useMemo, useCallback } from 'react'
import { Col, Row, Card, CardBody, CardHeader, CardTitle, Badge, Modal, Form, InputGroup, Spinner, Alert, Dropdown } from 'react-bootstrap'
import { useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModulePermissions from '@/hooks/useModulePermissions'
import { showToast } from '@/utils/toast'
import useFetchList from '@/hooks/useFetchList'
import useModuleFilters from '@/hooks/useModuleFilters'
import useCompanyFilter from '@/hooks/useCompanyFilter'
import SmartTableSection from '@/components/table/SmartTableSection'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

import { taxSummaryApi } from './utils/taxSummaryApi'
import TaxSummaryFilters from './components/TaxSummaryFilters'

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

  // Report details state
  const [fiscalYearSummary, setFiscalYearSummary] = useState(null)
  const [payrollRunSummary, setPayrollRunSummary] = useState(null)
  const [employeesWithTax, setEmployeesWithTax] = useState([])
  const [employeeSearchTerm, setEmployeeSearchTerm] = useState('')
  const [employeeTaxDetails, setEmployeeTaxDetails] = useState(null)

  // Single active state details when viewing directly via filters
  const [directPayrollRunSummary, setDirectPayrollRunSummary] = useState(null)
  const [directEmployeeTaxDetails, setDirectEmployeeTaxDetails] = useState(null)
  const [loadingDirectDetails, setLoadingDirectDetails] = useState(false)

  // Modals state
  const [showFiscalSummaryModal, setShowFiscalSummaryModal] = useState(false)
  const [showPayrollRunSummaryModal, setShowPayrollRunSummaryModal] = useState(false)
  const [showEmployeesWithTaxModal, setShowEmployeesWithTaxModal] = useState(false)
  const [showEmployeeTaxDetailsModal, setShowEmployeeTaxDetailsModal] = useState(false)

  // Track the current payroll run ID selected for detail modals
  const [selectedPayrollRunId, setSelectedPayrollRunId] = useState(null)

  // 2. Global Company Filter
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
        console.error('Error fetching tax summary companies:', err)
      }
      return []
    },
    {
      onCompanySelected: (id) => {
        setCompany(id)
      },
    }
  )

  // 3. Module filters sync
  const {
    pageNo,
    pageSize,
    searchText,
    setSearchText,
    activeFilters,
    activeFilterCount,
    handleFilterChange,
    handleClearFilters,
    handleCompanyChange: handleCompanyFilterChange,
    handlePageChange,
    handlePageSizeChange,
  } = useModuleFilters({
    selectedCompany: company,
    setSelectedCompany: setCompany,
    filterKeys: ['location_id', 'payroll_run_id', 'employee_id'],
    defaultPageSize: 20,
  })

  // 4. Fetch list hook for payroll runs list
  const {
    dataList: payrollRunsData,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList: fetchPayrollRuns,
  } = useFetchList(taxSummaryApi.list, {
    errorMessage: 'Failed to fetch payroll runs.',
  })

  // Helper: Format Currency
  const formatCurrency = (amount) => {
    if (!amount && amount !== 0) return '0.00'
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount
    return new Intl.NumberFormat('en-US', {
      style: 'decimal',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(numAmount)
  }

  // Fetch list whenever company, location, fiscal period or pagination change
  useEffect(() => {
    if (company && !initLoading) {
      const queryFilters = {}
      if (location) queryFilters.location_id = location
      if (fiscalStart) queryFilters.fiscal_start_year = fiscalStart
      if (fiscalEnd) queryFilters.fiscal_end_year = fiscalEnd
      if (searchText) queryFilters.search = searchText

      fetchPayrollRuns(company, pageNo, pageSize, queryFilters)
    }
  }, [company, pageNo, pageSize, location, fiscalStart, fiscalEnd, searchText, fetchPayrollRuns, initLoading])

  // Fetch direct details if a payroll run and/or employee is selected in the filter section
  useEffect(() => {
    const fetchDirectDetails = async () => {
      if (!company) {
        setDirectPayrollRunSummary(null)
        setDirectEmployeeTaxDetails(null)
        return
      }

      // If both Employee and Payroll Run are selected
      if (employee && payrollRun) {
        setLoadingDirectDetails(true)
        try {
          const details = await taxSummaryApi.getEmployeeTaxDetails(payrollRun, employee)
          setDirectEmployeeTaxDetails(details)
          setDirectPayrollRunSummary(null)
        } catch (err) {
          showToast(err.message || 'Failed to fetch employee tax details.', 'danger')
          setDirectEmployeeTaxDetails(null)
        } finally {
          setLoadingDirectDetails(false)
        }
      }
      // If only Payroll Run is selected
      else if (payrollRun) {
        setLoadingDirectDetails(true)
        try {
          const summary = await taxSummaryApi.getPayrollRunSummary(payrollRun)
          setDirectPayrollRunSummary(summary)
          setDirectEmployeeTaxDetails(null)
        } catch (err) {
          showToast(err.message || 'Failed to fetch payroll run summary.', 'danger')
          setDirectPayrollRunSummary(null)
        } finally {
          setLoadingDirectDetails(false)
        }
      } else {
        setDirectPayrollRunSummary(null)
        setDirectEmployeeTaxDetails(null)
      }
    }

    fetchDirectDetails()
  }, [company, payrollRun, employee])

  // Reset all local filters
  const handleResetFilters = () => {
    setLocation('')
    setPayrollRun('')
    setEmployee('')
    setFiscalStart('')
    setFiscalEnd('')
    setDirectPayrollRunSummary(null)
    setDirectEmployeeTaxDetails(null)
    handleClearFilters()
  }

  // Handle Export Downloads
  const downloadBlob = async (response, defaultFilename) => {
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Export failed' }))
      throw new Error(errorData.detail || errorData.error || `Export failed with status ${response.status}`)
    }

    const blob = await response.blob()
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url

    const contentDisposition = response.headers.get('content-disposition')
    let filename = defaultFilename

    if (contentDisposition && contentDisposition.indexOf('filename=') !== -1) {
      const filenameMatch = contentDisposition.match(/filename="(.+)"/)
      if (filenameMatch) {
        filename = filenameMatch[1]
      }
    }

    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
  }

  // API Call: Fiscal Year Summary Modal
  const fetchFiscalYearSummary = async () => {
    if (!fiscalStart || !fiscalEnd) {
      showToast('Please select both fiscal year start and end dates', 'warning')
      return
    }

    setSubmitting(true)
    try {
      const params = {
        fiscal_start_year: fiscalStart,
        fiscal_end_year: fiscalEnd,
      }
      if (location) params.location_id = location

      const data = await taxSummaryApi.getFiscalYearSummary(company, params)
      setFiscalYearSummary(data)
      setShowFiscalSummaryModal(true)
    } catch (err) {
      showToast(err.message || 'Failed to fetch fiscal year summary.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // API Call: Export Fiscal Year Summary
  const handleExportFiscalYearSummary = async (format) => {
    setSubmitting(true)
    try {
      const params = {
        fiscal_start_year: fiscalStart,
        fiscal_end_year: fiscalEnd,
        export_format: format,
      }
      if (location) params.location_id = location

      const res = await taxSummaryApi.exportFiscalYearSummary(company, params)
      const filename = `fiscal_year_tax_summary_${fiscalStart}_to_${fiscalEnd}.${format === 'excel' ? 'xlsx' : 'pdf'}`
      await downloadBlob(res, filename)
      showToast(`Fiscal Year Summary exported successfully as ${format.toUpperCase()}`, 'success')
    } catch (err) {
      showToast(err.message || 'Failed to export fiscal year summary.', 'danger')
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
      showToast(err.message || 'Failed to fetch payroll run summary.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // API Call: Export Payroll Run Summary
  const handleExportPayrollRunSummary = async (runId, format, includeEmployees) => {
    setSubmitting(true)
    try {
      const res = await taxSummaryApi.exportPayrollRunSummary(runId, company, {
        export_format: format,
        include_employees: includeEmployees ? 'true' : 'false',
      })
      const filename = `payroll_run_summary_${runId}.${format === 'excel' ? 'xlsx' : 'pdf'}`
      await downloadBlob(res, filename)
      showToast(`Payroll Run Summary exported successfully as ${format.toUpperCase()}`, 'success')
    } catch (err) {
      showToast(err.message || 'Failed to export payroll run summary.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // API Call: Employees list with Tax Modal
  const fetchEmployeesWithTax = async (runId) => {
    setSubmitting(true)
    try {
      const data = await taxSummaryApi.getEmployeesWithTax(runId)
      setEmployeesWithTax(data.employees || [])
      setSelectedPayrollRunId(runId)
      setShowEmployeesWithTaxModal(true)
    } catch (err) {
      showToast(err.message || 'Failed to fetch employees with tax.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Filter Employees within the modal
  const filteredEmployeesWithTax = useMemo(() => {
    if (!employeeSearchTerm) return employeesWithTax
    const term = employeeSearchTerm.toLowerCase()
    return employeesWithTax.filter(
      (emp) =>
        emp.employee_id.toLowerCase().includes(term) ||
        emp.employee_name.toLowerCase().includes(term)
    )
  }, [employeesWithTax, employeeSearchTerm])

  // API Call: Employee Tax Details Modal
  const fetchEmployeeTaxDetails = async (runId, empId) => {
    setSubmitting(true)
    try {
      const data = await taxSummaryApi.getEmployeeTaxDetails(runId, empId)
      setEmployeeTaxDetails(data)
      setShowEmployeeTaxDetailsModal(true)
    } catch (err) {
      showToast(err.message || 'Failed to fetch employee tax details.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // API Call: Export Employee Tax Details
  const handleExportEmployeeTaxDetails = async (runId, empId, format) => {
    setSubmitting(true)
    try {
      const res = await taxSummaryApi.exportEmployeeTaxDetails(company, {
        payroll_run_id: runId,
        employee_id: empId,
        export_format: format,
      })
      const filename = `employee_tax_details_${empId}_run_${runId}.${format === 'excel' ? 'xlsx' : 'pdf'}`
      await downloadBlob(res, filename)
      showToast(`Employee tax details exported successfully as ${format.toUpperCase()}`, 'success')
    } catch (err) {
      showToast(err.message || 'Failed to export employee tax details.', 'danger')
    } finally {
      setSubmitting(false)
    }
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

  // Table Configuration for Payroll Runs List
  const columns = useMemo(() => [
    {
      header: 'Payroll Run',
      accessorKey: 'run_name',
      cell: ({ row }) => (
        <div className="d-flex align-items-center gap-2">
          <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center" style={{ width: '32px', height: '32px' }}>
            <IconifyIcon icon="solar:calculator-broken" className="text-primary fs-16" />
          </div>
          <span className="text-dark fw-medium fs-14">
            {row.original.run_name}
          </span>
        </div>
      )
    },
    {
      header: 'Company',
      accessorKey: 'company_name',
      cell: ({ value }) => <span className="fw-medium text-dark">{value || 'N/A'}</span>
    },
    {
      header: 'Pay Period',
      accessorKey: 'pay_period_name',
      cell: ({ value }) => <span className="text-muted">{value || 'N/A'}</span>
    },
    {
      header: 'Fiscal Year',
      cell: ({ row }) => {
        const run = row.original
        return (
          <small className="text-muted">
            {run.fiscal_start_year && run.fiscal_end_year
              ? `${run.fiscal_start_year} to ${run.fiscal_end_year}`
              : 'N/A'}
          </small>
        )
      }
    },
    {
      header: 'Employees',
      accessorKey: 'total_employees',
      cell: ({ value }) => (
        <Badge bg="info" className="fs-12">
          {value || 0}
        </Badge>
      )
    },
    {
      header: 'Total Net Pay',
      accessorKey: 'total_net_pay',
      cell: ({ value }) => (
        <span className="fw-medium text-dark">
          ৳{formatCurrency(value || 0)}
        </span>
      )
    },
    {
      header: 'Status',
      accessorKey: 'status',
      cell: ({ row }) => {
        const run = row.original
        return (
          <Badge
            bg={run.status === 'PAID' ? 'success' : run.status === 'APPROVED' ? 'info' : 'warning'}
            className="fs-12"
          >
            {run.status_display || run.status || 'Unknown'}
          </Badge>
        )
      }
    }
  ], [])

  const tableActions = useMemo(() => [
    {
      label: 'View tax summary',
      icon: 'solar:chart-square-broken',
      variant: 'soft-info',
      onClick: (row) => fetchPayrollRunSummary(row.id),
    },
    {
      label: 'View employees with tax',
      icon: 'solar:users-group-two-rounded-broken',
      variant: 'soft-primary',
      onClick: (row) => fetchEmployeesWithTax(row.id),
    }
  ], [])

  return (
    <PageAccessGuard featureName="tax-summary" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Payroll Management"
        title="Tax Summary"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}>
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
              isResetDisabled={!company && !location && !payrollRun && !employee && !fiscalStart && !fiscalEnd}
              onFiscalSummaryClick={fetchFiscalYearSummary}
              hasExportPermission={can.export}
              hasExcelExportPermission={can.excel_export}
              onExportFiscalSummary={handleExportFiscalYearSummary}
            />

            {/* Direct Details View or General Runs List */}
            {loadingDirectDetails ? (
              <Card className="mt-3">
                <CardBody className="text-center py-5">
                  <Spinner animation="border" variant="primary" />
                  <div className="text-muted mt-2">Loading details...</div>
                </CardBody>
              </Card>
            ) : directEmployeeTaxDetails ? (
              /* DIRECT EMPLOYEE TAX DETAILS VIEW */
              <Card className="mt-3">
                <CardHeader className="border-bottom d-flex justify-content-between align-items-center">
                  <CardTitle as="h4" className="mb-0">
                    <IconifyIcon icon="solar:document-text-broken" className="me-2 text-primary" />
                    Employee Tax Details: {directEmployeeTaxDetails.employee.name}
                  </CardTitle>
                  <div className="d-flex gap-2">
                    {can.export && (
                      <AppButton
                        variant="outline-danger"
                        size="sm"
                        onClick={() => handleExportEmployeeTaxDetails(payrollRun, employee, 'pdf')}
                      >
                        <IconifyIcon icon="solar:file-text-broken" className="me-1" />
                        Export PDF
                      </AppButton>
                    )}
                    {can.excel_export && (
                      <AppButton
                        variant="outline-success"
                        size="sm"
                        onClick={() => handleExportEmployeeTaxDetails(payrollRun, employee, 'excel')}
                      >
                        <IconifyIcon icon="solar:download-minimalistic-broken" className="me-1" />
                        Export Excel
                      </AppButton>
                    )}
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
                </CardBody>
              </Card>
            ) : directPayrollRunSummary ? (
              /* DIRECT PAYROLL RUN SUMMARY VIEW */
              <Card className="mt-3">
                <CardHeader className="border-bottom d-flex justify-content-between align-items-center">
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
                    {can.export && (
                      <Dropdown>
                        <Dropdown.Toggle variant="outline-danger" size="sm">
                          <IconifyIcon icon="solar:file-text-broken" className="me-1" />
                          Export PDF
                        </Dropdown.Toggle>
                        <Dropdown.Menu>
                          <Dropdown.Item onClick={() => handleExportPayrollRunSummary(payrollRun, 'pdf', false)}>
                            Run Summary Only
                          </Dropdown.Item>
                          <Dropdown.Item onClick={() => handleExportPayrollRunSummary(payrollRun, 'pdf', true)}>
                            With Employee List
                          </Dropdown.Item>
                        </Dropdown.Menu>
                      </Dropdown>
                    )}
                    {can.excel_export && (
                      <Dropdown>
                        <Dropdown.Toggle variant="outline-success" size="sm">
                          <IconifyIcon icon="solar:download-minimalistic-broken" className="me-1" />
                          Export Excel
                        </Dropdown.Toggle>
                        <Dropdown.Menu>
                          <Dropdown.Item onClick={() => handleExportPayrollRunSummary(payrollRun, 'excel', false)}>
                            Run Summary Only
                          </Dropdown.Item>
                          <Dropdown.Item onClick={() => handleExportPayrollRunSummary(payrollRun, 'excel', true)}>
                            With Employee List
                          </Dropdown.Item>
                        </Dropdown.Menu>
                      </Dropdown>
                    )}
                  </div>
                </CardHeader>
                <CardBody>
                  <div className="bg-light rounded p-3 mb-4">
                    <h6 className="fw-semibold mb-3">Payroll Run Details</h6>
                    <Row className="g-3 fs-14">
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
                  actions={tableActions}
                  can={can}
                  company={company}
                  loading={tableLoading}
                  pagination={pagination}
                  onPageChange={handlePageChange}
                  onPageSizeChange={handlePageSizeChange}
                  searchPlaceholder="Search payroll runs..."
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
        <Modal show={showFiscalSummaryModal} onHide={() => setShowFiscalSummaryModal(false)} size="lg" centered>
          <Modal.Header closeButton>
            <Modal.Title>
              <IconifyIcon icon="solar:chart-square-broken" className="me-2 text-primary" />
              Fiscal Year Tax Summary
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            {fiscalYearSummary && (
              <div>
                <Row className="g-3 mb-4">
                  <Col md={6}>
                    <div className="bg-primary bg-opacity-10 rounded p-3 text-center">
                      <IconifyIcon icon="solar:wallet-money-broken" className="text-primary fs-24 mb-2" />
                      <h4 className="text-primary mb-1">৳{formatCurrency(fiscalYearSummary.total_net_salary)}</h4>
                      <p className="text-muted mb-0 fs-13">Total Net Salary</p>
                    </div>
                  </Col>
                  <Col md={6}>
                    <div className="bg-warning bg-opacity-10 rounded p-3 text-center">
                      <IconifyIcon icon="solar:calculator-broken" className="text-warning fs-24 mb-2" />
                      <h4 className="text-warning mb-1">৳{formatCurrency(fiscalYearSummary.total_tax_deducted)}</h4>
                      <p className="text-muted mb-0 fs-13">Total Tax Deducted</p>
                    </div>
                  </Col>
                </Row>

                <Row className="g-3 mb-4">
                  <Col md={6}>
                    <div className="bg-info bg-opacity-10 rounded p-3 text-center">
                      <IconifyIcon icon="solar:documents-broken" className="text-info fs-24 mb-2" />
                      <h4 className="text-info mb-1">{fiscalYearSummary.payroll_runs_count}</h4>
                      <p className="text-muted mb-0 fs-13">Payroll Runs count</p>
                    </div>
                  </Col>
                  <Col md={6}>
                    <div className="bg-success bg-opacity-10 rounded p-3 text-center">
                      <IconifyIcon icon="solar:calendar-broken" className="text-success fs-24 mb-2" />
                      <h4 className="text-success mb-1 fs-15">
                        {fiscalYearSummary.fiscal_year.start_date} to {fiscalYearSummary.fiscal_year.end_date}
                      </h4>
                      <p className="text-muted mb-0 fs-13">Fiscal Period</p>
                    </div>
                  </Col>
                </Row>

                <h6 className="fw-semibold mb-3">Payroll Runs Directory</h6>
                <div className="table-responsive bg-white rounded border">
                  <table className="table table-sm align-middle text-nowrap table-hover mb-0">
                    <thead className="bg-light">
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
                          <td className="fw-medium text-dark">{run.run_name}</td>
                          <td>{run.pay_period}</td>
                          <td className="text-center">
                            <Badge bg="info">{run.employees_count}</Badge>
                          </td>
                          <td className="text-end fw-semibold">৳{formatCurrency(run.total_net_salary)}</td>
                          <td className="text-end fw-bold text-warning">৳{formatCurrency(run.total_tax_deducted)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </Modal.Body>
          <Modal.Footer className="d-flex justify-content-between">
            <div className="d-flex gap-2">
              {can.export && (
                <AppButton
                  variant="outline-danger"
                  onClick={() => handleExportFiscalYearSummary('pdf')}
                  disabled={submitting}
                >
                  <IconifyIcon icon="solar:file-text-broken" className="me-1" />
                  Export PDF
                </AppButton>
              )}
              {can.excel_export && (
                <AppButton
                  variant="outline-success"
                  onClick={() => handleExportFiscalYearSummary('excel')}
                  disabled={submitting}
                >
                  <IconifyIcon icon="solar:download-minimalistic-broken" className="me-1" />
                  Export Excel
                </AppButton>
              )}
            </div>
            <AppButton variant="secondary" onClick={() => setShowFiscalSummaryModal(false)}>
              Close
            </AppButton>
          </Modal.Footer>
        </Modal>

        {/* MODAL: PAYROLL RUN SUMMARY */}
        <Modal show={showPayrollRunSummaryModal} onHide={() => setShowPayrollRunSummaryModal(false)} size="lg" centered>
          <Modal.Header closeButton>
            <Modal.Title>
              <IconifyIcon icon="solar:chart-square-broken" className="me-2 text-primary" />
              Payroll Run Tax Summary
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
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

                <Row className="g-3">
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
              </div>
            )}
          </Modal.Body>
          <Modal.Footer className="d-flex justify-content-between">
            <div className="d-flex gap-2">
              {can.export && (
                <Dropdown>
                  <Dropdown.Toggle variant="outline-danger">
                    <IconifyIcon icon="solar:file-text-broken" className="me-1" />
                    Export PDF
                  </Dropdown.Toggle>
                  <Dropdown.Menu>
                    <Dropdown.Item onClick={() => handleExportPayrollRunSummary(selectedPayrollRunId, 'pdf', false)}>
                      Summary Only
                    </Dropdown.Item>
                    <Dropdown.Item onClick={() => handleExportPayrollRunSummary(selectedPayrollRunId, 'pdf', true)}>
                      With Employees list
                    </Dropdown.Item>
                  </Dropdown.Menu>
                </Dropdown>
              )}
              {can.excel_export && (
                <Dropdown>
                  <Dropdown.Toggle variant="outline-success">
                    <IconifyIcon icon="solar:download-minimalistic-broken" className="me-1" />
                    Export Excel
                  </Dropdown.Toggle>
                  <Dropdown.Menu>
                    <Dropdown.Item onClick={() => handleExportPayrollRunSummary(selectedPayrollRunId, 'excel', false)}>
                      Summary Only
                    </Dropdown.Item>
                    <Dropdown.Item onClick={() => handleExportPayrollRunSummary(selectedPayrollRunId, 'excel', true)}>
                      With Employees list
                    </Dropdown.Item>
                  </Dropdown.Menu>
                </Dropdown>
              )}
            </div>
            <div className="d-flex gap-2">
              <AppButton variant="secondary" onClick={() => setShowPayrollRunSummaryModal(false)}>
                Close
              </AppButton>
              <AppButton
                variant="primary"
                onClick={() => {
                  setShowPayrollRunSummaryModal(false)
                  fetchEmployeesWithTax(selectedPayrollRunId)
                }}
              >
                <IconifyIcon icon="solar:users-group-two-rounded-broken" className="me-1" />
                View Employees
              </AppButton>
            </div>
          </Modal.Footer>
        </Modal>

        {/* MODAL: EMPLOYEES WITH TAX LIST */}
        <Modal show={showEmployeesWithTaxModal} onHide={() => setShowEmployeesWithTaxModal(false)} size="xl" centered>
          <Modal.Header closeButton>
            <Modal.Title>
              <IconifyIcon icon="solar:users-group-two-rounded-broken" className="me-2 text-primary" />
              Employees with Tax Deductions
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            {employeesWithTax.length > 0 ? (
              <div>
                <Row className="mb-3 align-items-center">
                  <Col md={6}>
                    <InputGroup>
                      <InputGroup.Text>
                        <IconifyIcon icon="solar:magnifer-broken" />
                      </InputGroup.Text>
                      <Form.Control
                        type="text"
                        placeholder="Search by Employee ID or Name..."
                        value={employeeSearchTerm}
                        onChange={(e) => setEmployeeSearchTerm(e.target.value)}
                      />
                    </InputGroup>
                  </Col>
                  <Col md={6} className="text-end">
                    <small className="text-muted fw-medium">
                      Showing {filteredEmployeesWithTax.length} of {employeesWithTax.length} employees with tax deductions
                    </small>
                  </Col>
                </Row>

                <div className="table-responsive bg-white rounded border">
                  <table className="table table-sm align-middle text-nowrap table-hover mb-0">
                    <thead className="bg-light">
                      <tr>
                        <th>Employee ID</th>
                        <th>Employee Name</th>
                        <th className="text-end">Net Salary</th>
                        <th className="text-end">Tax Deducted</th>
                        <th className="text-center" style={{ width: '100px' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredEmployeesWithTax.map((emp) => (
                        <tr key={emp.employee_id}>
                          <td className="fw-semibold text-primary">{emp.employee_id}</td>
                          <td className="fw-medium text-dark">{emp.employee_name}</td>
                          <td className="text-end">৳{formatCurrency(emp.net_salary)}</td>
                          <td className="text-end fw-semibold text-warning">৳{formatCurrency(emp.total_tax_deducted)}</td>
                          <td className="text-center">
                            <AppButton
                              variant="outline-primary"
                              size="sm"
                              title="View Tax Details"
                              onClick={() => {
                                setShowEmployeesWithTaxModal(false)
                                fetchEmployeeTaxDetails(selectedPayrollRunId, emp.employee_id)
                              }}
                            >
                              <IconifyIcon icon="solar:eye-broken" />
                            </AppButton>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {filteredEmployeesWithTax.length === 0 && employeeSearchTerm && (
                  <div className="text-center py-4">
                    <IconifyIcon icon="solar:magnifer-broken" className="fs-48 text-muted mb-3" />
                    <h5 className="text-muted">No employees found</h5>
                    <p className="text-muted">Try adjusting your search query</p>
                    <AppButton variant="outline-secondary" onClick={() => setEmployeeSearchTerm('')}>
                      Clear Search
                    </AppButton>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-5">
                <IconifyIcon icon="solar:users-group-two-rounded-broken" className="fs-48 text-muted mb-3" />
                <h5 className="text-muted">No employees with tax deductions found</h5>
              </div>
            )}
          </Modal.Body>
          <Modal.Footer>
            <AppButton variant="secondary" onClick={() => setShowEmployeesWithTaxModal(false)}>
              Close
            </AppButton>
          </Modal.Footer>
        </Modal>

        {/* MODAL: EMPLOYEE TAX DETAILS SUMMARY */}
        <Modal show={showEmployeeTaxDetailsModal} onHide={() => setShowEmployeeTaxDetailsModal(false)} size="xl" centered>
          <Modal.Header closeButton>
            <Modal.Title>
              <IconifyIcon icon="solar:document-text-broken" className="me-2 text-primary" />
              Employee Tax Details Summary
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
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
                                <Badge bg="info" className="fs-11">{taxInfo.line_item_type}</Badge>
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
              </div>
            )}
          </Modal.Body>
          <Modal.Footer className="d-flex justify-content-between">
            <div className="d-flex gap-2">
              {can.export && (
                <AppButton
                  variant="outline-danger"
                  onClick={() => handleExportEmployeeTaxDetails(selectedPayrollRunId, employeeTaxDetails.employee.employee_id, 'pdf')}
                >
                  <IconifyIcon icon="solar:file-text-broken" className="me-1" />
                  Export PDF
                </AppButton>
              )}
              {can.excel_export && (
                <AppButton
                  variant="outline-success"
                  onClick={() => handleExportEmployeeTaxDetails(selectedPayrollRunId, employeeTaxDetails.employee.employee_id, 'excel')}
                >
                  <IconifyIcon icon="solar:download-minimalistic-broken" className="me-1" />
                  Export Excel
                </AppButton>
              )}
            </div>
            <div className="d-flex gap-2">
              <AppButton
                variant="outline-primary"
                onClick={() => {
                  setShowEmployeeTaxDetailsModal(false)
                  fetchEmployeesWithTax(selectedPayrollRunId)
                }}
              >
                <IconifyIcon icon="solar:double-alt-arrow-left-broken" className="me-1" />
                Back to Employees
              </AppButton>
              <AppButton variant="secondary" onClick={() => setShowEmployeeTaxDetailsModal(false)}>
                Close
              </AppButton>
            </div>
          </Modal.Footer>
        </Modal>

      </ModuleStateGuard>
    </PageAccessGuard>
  )
}
export default TaxSummaryTab
