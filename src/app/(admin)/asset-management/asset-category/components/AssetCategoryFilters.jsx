import React from 'react'
import { Col, Row } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import FilterActionButtons from '@/components/ui/FilterActionButtons'

const AssetCategoryFilters = ({
  companyOptions = [],
  company = '',
  onCompanyChange,
  canCreate = false,
  canAuditViewModel = false,
  onCreateCategory,
  onOpenHistory,
}) => {
  return (
    <FilterContainer activeFilterCount={0}>
      <Row className="g-2 align-items-stretch">
        <Col xs={12} sm={6} md={4} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            label="Company"
            required
            options={companyOptions}
            value={company}
            onChange={(e) => onCompanyChange(e.target.value)}
            placeholder="Select company…"
            showIcon={false}
          />
        </Col>
      </Row>

      <Row className="mt-2">
        <Col xs={12}>
          <FilterActionButtons
            showCreate={canCreate}
            onCreate={onCreateCategory}
            createLabel="Create Category"
            createDisabled={!company}
            
            showHistory={canAuditViewModel}
            onHistory={onOpenHistory}
          />
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default AssetCategoryFilters
