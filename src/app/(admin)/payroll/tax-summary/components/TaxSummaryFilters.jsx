'use client'

import React, { useMemo } from 'react'
import { Row, Col, Form, Dropdown } from 'react-bootstrap'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { taxSummaryApi } from '../utils/taxSummaryApi'

const TaxSummaryFilters = ({
  companies = [],
  company = '',
  onCompanyChange = () => {},
  location = '',
  onLocationChange = () => {},
  payrollRun = '',
  onPayrollRunChange = () => {},
  employee = '',
  onEmployeeChange = () => {},
  fiscalStart = '',
  onFiscalStartChange = () => {},
  fiscalEnd = '',
  onFiscalEndChange = () => {},
  onResetFilters = () => {},
  isResetDisabled = false,
  onFiscalSummaryClick = () => {},
  hasExportPermission = false,
  hasExcelExportPermission = false,
  onExportFiscalSummary = () => {},
}) => {
  const activeFilterCount = useMemo(() => {
    let count = 0
    if (location) count++
    if (payrollRun) count++
    if (employee) count++
    if (fiscalStart) count++
    if (fiscalEnd) count++
    return count
  }, [location, payrollRun, employee, fiscalStart, fiscalEnd])

  const {
    fields,
    handleFilterChange,
  } = useDependencyDropdowns(
    taxSummaryApi.getUtils,
    {
      company: { value: company, queryParamKey: 'company_id' },
      employee: {
        dependsOn: 'company',
        apiKey: 'employee',
        queryParamKey: 'employee_id',
        responseKey: 'employees',
        searchParam: 'employee_search',
        pageParam: 'employees_page',
        label: 'Employee',
        valueKey: 'employee_id',
        labelKey: (emp) => `${emp.employee_id} - ${[emp.employee_first_name, emp.employee_middle_name, emp.employee_last_name].filter(Boolean).join(' ')}`,
      },
      payroll_run: {
        dependsOn: 'company',
        apiKey: 'payroll_run',
        queryParamKey: 'payroll_run_id',
        responseKey: 'payroll_run',
        label: 'Payroll Run',
        valueKey: 'id',
        labelKey: (run) => run.run_name || run.pay_period__period_name,
      },
      location: {
        dependsOn: 'company',
        apiKey: 'location',
        queryParamKey: 'location_id',
        responseKey: 'locations',
        label: 'Location',
        valueKey: 'id',
        labelKey: (loc) => `${loc.location_code} - ${loc.name}`,
      },
    },
    { syncUrl: false }
  )

  const employeeField = fields.find((f) => f.queryParamKey === 'employee_id')
  const payrollRunField = fields.find((f) => f.queryParamKey === 'payroll_run_id')
  const locationField = fields.find((f) => f.queryParamKey === 'location_id')

  return (
    <FilterContainer activeFilterCount={activeFilterCount} onClearFilters={onResetFilters}>
      <Row className="align-items-end g-2">
        {/* Company Filter */}
        <Col xs={12} sm={6} md={4} lg={3}>
          <CompanyFilter
            options={companies}
            value={company}
            onChange={(e) => onCompanyChange(e.target.value)}
            valueKey="id"
            labelKey={(c) => c.name || c.company_name}
          />
        </Col>

        {/* Dependent Filters - only show if company selected */}
        {company && (
          <>
            {/* Location Filter */}
            <Col xs={12} sm={6} md={4} lg={3}>
              <Form.Group>
                <Form.Label className="fs-12 text-muted fw-semibold">Location</Form.Label>
                <UniversalSearchableDropdown
                  options={locationField?.options || []}
                  fetchOptions={locationField?.fetchOptions}
                  value={location}
                  onChange={(e) => {
                    onLocationChange(e.target.value)
                    handleFilterChange('location_id', e.target.value)
                  }}
                  placeholder="All Locations"
                  showIcon={false}
                  isClearable={true}
                  name="location"
                  hasMore={locationField?.hasMore}
                  nextUrl={locationField?.nextUrl}
                />
              </Form.Group>
            </Col>

            {/* Payroll Run Filter */}
            <Col xs={12} sm={6} md={4} lg={3}>
              <Form.Group>
                <Form.Label className="fs-12 text-muted fw-semibold">Payroll Run</Form.Label>
                <UniversalSearchableDropdown
                  options={payrollRunField?.options || []}
                  fetchOptions={payrollRunField?.fetchOptions}
                  value={payrollRun}
                  onChange={(e) => {
                    onPayrollRunChange(e.target.value)
                    handleFilterChange('payroll_run_id', e.target.value)
                  }}
                  placeholder="All Payroll Runs"
                  showIcon={false}
                  isClearable={true}
                  name="payroll_run"
                  hasMore={payrollRunField?.hasMore}
                  nextUrl={payrollRunField?.nextUrl}
                />
              </Form.Group>
            </Col>

            {/* Employee Filter */}
            <Col xs={12} sm={6} md={4} lg={3}>
              <Form.Group>
                <Form.Label className="fs-12 text-muted fw-semibold">Employee</Form.Label>
                <UniversalSearchableDropdown
                  options={employeeField?.options || []}
                  fetchOptions={employeeField?.fetchOptions}
                  value={employee}
                  onChange={(e) => {
                    onEmployeeChange(e.target.value)
                    handleFilterChange('employee_id', e.target.value)
                  }}
                  placeholder="All Employees"
                  showIcon={false}
                  isClearable={true}
                  name="employee"
                  hasMore={employeeField?.hasMore}
                  nextUrl={employeeField?.nextUrl}
                />
              </Form.Group>
            </Col>

            {/* Fiscal Year Start */}
            <Col xs={12} sm={6} md={3} lg={2}>
              <Form.Group>
                <Form.Label className="fs-12 text-muted fw-semibold">Fiscal Start Date</Form.Label>
                <Form.Control
                  type="date"
                  value={fiscalStart}
                  onChange={(e) => onFiscalStartChange(e.target.value)}
                  className="form-control-sm"
                  style={{ height: 38 }}
                />
              </Form.Group>
            </Col>

            {/* Fiscal Year End */}
            <Col xs={12} sm={6} md={3} lg={2}>
              <Form.Group>
                <Form.Label className="fs-12 text-muted fw-semibold">Fiscal End Date</Form.Label>
                <Form.Control
                  type="date"
                  value={fiscalEnd}
                  onChange={(e) => onFiscalEndChange(e.target.value)}
                  className="form-control-sm"
                  style={{ height: 38 }}
                />
              </Form.Group>
            </Col>
          </>
        )}
      </Row>

      {company && (
        <Row className="mt-3">
          <Col xs={12} className="d-flex justify-content-end align-items-center gap-2 flex-wrap pb-1">
            {/* Fiscal Summary Actions */}
            {fiscalStart && fiscalEnd && (
              <>
                <AppButton
                  variant="outline-info"
                  size="sm"
                  onClick={onFiscalSummaryClick}
                  className="d-flex align-items-center"
                >
                  <IconifyIcon icon="solar:chart-square-broken" className="me-1" />
                  View Fiscal Summary
                </AppButton>

                {(hasExportPermission || hasExcelExportPermission) && (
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
                      {hasExportPermission && (
                        <Dropdown.Item onClick={() => onExportFiscalSummary('pdf')} className="d-flex align-items-center">
                          <IconifyIcon icon="solar:file-text-broken" className="me-2 text-danger" />
                          Export PDF
                        </Dropdown.Item>
                      )}
                      {hasExcelExportPermission && (
                        <Dropdown.Item onClick={() => onExportFiscalSummary('excel')} className="d-flex align-items-center">
                          <IconifyIcon icon="solar:download-minimalistic-broken" className="me-2 text-success" />
                          Export Excel
                        </Dropdown.Item>
                      )}
                    </Dropdown.Menu>
                  </Dropdown>
                )}
              </>
            )}

            <AppButton
              variant="outline-secondary"
              size="sm"
              onClick={onResetFilters}
              disabled={isResetDisabled}
              className="d-flex align-items-center"
            >
              <IconifyIcon icon="solar:refresh-broken" className="me-1" />
              Reset Filters
            </AppButton>
          </Col>
        </Row>
      )}
    </FilterContainer>
  )
}

export default TaxSummaryFilters
