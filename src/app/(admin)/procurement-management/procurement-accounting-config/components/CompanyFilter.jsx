import React from 'react'
import { Col, Row } from 'react-bootstrap'
import FilterContainer from '@/components/ui/FilterContainer'
import GlobalCompanyFilter from '@/components/ui/CompanyFilter'

const CompanyFilter = ({
  company,
  companyOptions = [],
  isEditing,
  configLoading,
  handleCompanyChange,
}) => {
  const isFieldDisabled = (companyOptions && companyOptions.length <= 1) || (isEditing && configLoading)

  return (
    <FilterContainer activeFilterCount={0}>
      <Row className="g-2 align-items-stretch">
        <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
          <GlobalCompanyFilter
            options={companyOptions}
            value={company}
            onChange={(e) => handleCompanyChange(e.target.value)}
            truncateLength={30}
            disabled={isFieldDisabled}
          />
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default CompanyFilter
