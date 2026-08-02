'use client'

import React from 'react'
import { Row, Col, Form, Dropdown } from 'react-bootstrap'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const TaxSummaryFilters = ({
  companyOptions = [],
  company = '',
  onCompanyChange,
  fields = [],
  onFilterChange,
  onResetFilters,
  activeFilterCount = 0,
  appliedFilters = [],
  fiscalStart = '',
  onFiscalStartChange,
  fiscalEnd = '',
  onFiscalEndChange,
  onFiscalSummaryClick,
  hasExportPermission = false,
  hasExcelExportPermission = false,
  onExportFiscalSummary,
}) => {
  const locationField = fields.find((f) => f.apiKey === 'location') || {}
  const payrollRunField = fields.find((f) => f.apiKey === 'payroll_run') || {}
  const employeeField = fields.find((f) => f.apiKey === 'employee') || {}

  const handleRemoveFilter = (key) => {
    onFilterChange(key, '')
  }

  const isResetDisabled = !company && activeFilterCount === 0 && !fiscalStart && !fiscalEnd

  return (
    <FilterContainer
      activeFilterCount={activeFilterCount}
      appliedFilters={appliedFilters}
      onRemoveFilter={handleRemoveFilter}
    >
      <Row className="g-2 align-items-stretch">
        {/* Company Dropdown */}
        <Col xs={12} sm={6} lg={3} className="d-flex">
          <CompanyFilter
            options={companyOptions}
            value={company}
            onChange={(e) => onCompanyChange(e.target.value)}
            valueKey="id"
            labelKey={(c) => c.name || c.company_name || c.short_name}
          />
        </Col>

        {/* Location Dropdown */}
        <Col xs={12} sm={6} lg={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={locationField.options || []}
            value={locationField.value || ''}
            label="Location"
            onChange={(e) => onFilterChange(locationField.queryParamKey, e.target.value)}
            placeholder={locationField.placeholder}
            disabled={locationField.disabled}
            showIcon={false}
            fetchOptions={locationField.fetchOptions}
            hasMore={locationField.hasMore}
            nextUrl={locationField.nextUrl}
          />
        </Col>

        {/* Payroll Run Dropdown */}
        <Col xs={12} sm={6} lg={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={payrollRunField.options || []}
            value={payrollRunField.value || ''}
            label="Payroll Run"
            onChange={(e) => onFilterChange(payrollRunField.queryParamKey, e.target.value)}
            placeholder={payrollRunField.placeholder}
            disabled={payrollRunField.disabled}
            showIcon={false}
            fetchOptions={payrollRunField.fetchOptions}
            hasMore={payrollRunField.hasMore}
            nextUrl={payrollRunField.nextUrl}
          />
        </Col>

        {/* Employee Dropdown */}
        <Col xs={12} sm={6} lg={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={employeeField.options || []}
            value={employeeField.value || ''}
            label="Employee"
            onChange={(e) => onFilterChange(employeeField.queryParamKey, e.target.value)}
            placeholder={employeeField.placeholder}
            disabled={employeeField.disabled}
            showIcon={false}
            fetchOptions={employeeField.fetchOptions}
            hasMore={employeeField.hasMore}
            nextUrl={employeeField.nextUrl}
          />
        </Col>
      </Row>

      <Row className="mt-2 g-2 align-items-stretch">
        {/* Fiscal Start Date */}
        <Col xs={12} sm={6} lg={3} className="d-flex">
          <Form.Group className="w-100">
            <Form.Label>Fiscal Start Date</Form.Label>
            <Form.Control
              type="date"
              style={{ height: 40 }}
              value={fiscalStart}
              onChange={(e) => onFiscalStartChange(e.target.value)}
              disabled={!company}
            />
          </Form.Group>
        </Col>

        {/* Fiscal End Date */}
        <Col xs={12} sm={6} lg={3} className="d-flex">
          <Form.Group className="w-100">
            <Form.Label>Fiscal End Date</Form.Label>
            <Form.Control
              type="date"
              style={{ height: 40 }}
              value={fiscalEnd}
              onChange={(e) => onFiscalEndChange(e.target.value)}
              disabled={!company}
            />
          </Form.Group>
        </Col>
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
