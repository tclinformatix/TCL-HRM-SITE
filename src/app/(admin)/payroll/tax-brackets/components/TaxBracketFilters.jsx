'use client'

import React, { useMemo } from 'react'
import { Row, Col, Form } from 'react-bootstrap'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'
import FilterActionButtons from '@/components/ui/FilterActionButtons'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'

const TaxBracketFilters = ({
  companies = [],
  company = '',
  onCompanyChange = () => {},
  genderOptions = [],
  gender = '',
  onGenderChange = () => {},
  onResetFilters = () => {},
  isResetDisabled = false,
  canCreate = false,
  onCreateClick = () => {},
  canAuditViewModel = false,
  onOpenHistory = () => {},
}) => {
  const activeFilterCount = useMemo(() => {
    let count = 0
    if (gender) count++
    return count
  }, [gender])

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
          <Col xs={12} sm={6} md={3} lg={2}>
            <Form.Group>
              <Form.Label className="fs-12 text-muted fw-semibold">Gender</Form.Label>
              <UniversalSearchableDropdown
                options={genderOptions}
                value={gender}
                onChange={(e) => onGenderChange(e.target.value)}
                placeholder="All Genders"
                showIcon={false}
                isClearable={true}
                name="gender"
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
            createLabel="Create Tax Bracket"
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

export default TaxBracketFilters
