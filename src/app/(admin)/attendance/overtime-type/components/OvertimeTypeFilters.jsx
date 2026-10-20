'use client'

import React from 'react'
import { Row, Col } from 'react-bootstrap'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'
import FilterActionButtons from '@/components/ui/FilterActionButtons'
import { guideAnchor } from '@/guidance/anchor'

const OvertimeTypeFilters = ({
  companies = [],
  company = '',
  onCompanyChange = () => { },
  onResetFilters = () => { },
  isResetDisabled = false,
  canCreate = false,
  onCreateClick = () => { },
  canAuditViewModel = false,
  onOpenHistory = () => { },
  activeFilterCount = 0,
  appliedFilters = [],
}) => {
  return (
    <FilterContainer
      activeFilterCount={activeFilterCount}
      onClearFilters={onResetFilters}
      appliedFilters={appliedFilters}
    >
      <Row className="align-items-end g-2">
        <Col xs={12} sm={6} md={4} lg={3} {...guideAnchor('overtime.type.filter.company')}>
          <CompanyFilter
            options={companies}
            value={company}
            onChange={(e) => onCompanyChange(e.target.value)}
            valueKey="id"
            labelKey={(c) => c.name || c.company_name}
          />
        </Col>
      </Row>

      <Row className="mt-3">
        <Col xs={12} className="d-flex justify-content-end align-items-center gap-2 flex-wrap pb-1">
          <FilterActionButtons
            guideId="overtime.type.filters"
            showCreate={canCreate && !!company}
            onCreate={onCreateClick}
            createLabel="Add Overtime Type"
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

export default OvertimeTypeFilters
