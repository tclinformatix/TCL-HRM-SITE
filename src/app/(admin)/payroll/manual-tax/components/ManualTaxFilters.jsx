'use client'

import React, { useMemo } from 'react'
import { Row, Col, Form } from 'react-bootstrap'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'
import FilterActionButtons from '@/components/ui/FilterActionButtons'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { manualTaxApi } from '../utils/manualTaxApi'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'

const ManualTaxFilters = ({
  companies = [],
  company = '',
  onCompanyChange = () => {},
  employee = '',
  onEmployeeChange = () => {},
  onResetFilters = () => {},
  isResetDisabled = false,
  canCreate = false,
  onCreateClick = () => {},
  canAuditViewModel = false,
  onOpenHistory = () => {},
}) => {
  const activeFilterCount = useMemo(() => {
    let count = 0
    if (employee) count++
    return count
  }, [employee])

  const {
    fields,
    handleFilterChange,
  } = useDependencyDropdowns(
    manualTaxApi.getUtils,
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
    },
    { syncUrl: false }
  )

  const employeeField = fields.find((f) => f.queryParamKey === 'employee_id')

  return (
    <FilterContainer activeFilterCount={activeFilterCount} onClearFilters={onResetFilters}>
      <Row className="align-items-end g-2">
        <Col xs={12} sm={6} md={4} lg={3}>
          <CompanyFilter
            options={companies}
            value={company}
            onChange={(e) => onCompanyChange(e.target.value)}
            valueKey="id"
            labelKey={(c) => c.name || c.company_name}
          />
        </Col>

        {company && (
          <Col xs={12} sm={6} md={3} lg={3}>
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
        )}
      </Row>

      <Row className="mt-3">
        <Col xs={12} className="d-flex justify-content-end align-items-center gap-2 flex-wrap pb-1">
          <FilterActionButtons
            showCreate={canCreate && !!company}
            onCreate={onCreateClick}
            createLabel="Add Manual Tax"
            showReset={!!company}
            onReset={onResetFilters}
            resetDisabled={isResetDisabled}
            showHistory={canAuditViewModel && !!company}
            onHistory={onOpenHistory}
            className="d-flex gap-2"
          />
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default ManualTaxFilters
