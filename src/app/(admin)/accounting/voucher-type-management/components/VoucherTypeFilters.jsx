import React from 'react'
import { Col, Row } from 'react-bootstrap'
import FilterActionButtons from '@/components/ui/FilterActionButtons'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'

const VoucherTypeFilters = ({
  companyOptions,
  company,
  onCompanyChange,
  canCreate,
  onCreateClick,
  canAuditViewModel,
  onOpenHistory,
}) => {
  return (
    <FilterContainer>
      <Row className="g-2 align-items-stretch">
        <Col xs={12} sm={6} md={4} className="d-flex">
          <CompanyFilter
            options={companyOptions}
            value={company}
            onChange={(e) => onCompanyChange(e.target.value)}
          />
        </Col>
      </Row>
      <Row className="mt-2">
        <Col xs={12}>
          <FilterActionButtons
            showCreate={canCreate}
            onCreate={onCreateClick}
            createLabel="Create Voucher Type"
            createDisabled={!company}
            showHistory={canAuditViewModel}
            onHistory={onOpenHistory}
            historyDisabled={!company}
          />
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default VoucherTypeFilters
