import React from 'react'
import { Col, Row } from 'react-bootstrap'
import Button from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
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
        <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
          {canCreate && (
            <Button
              variant="primary"
              size="sm"
              onClick={onCreateClick}
              disabled={!company}
              className="d-inline-flex align-items-center gap-1"
              style={{ height: 38 }}
            >
              <IconifyIcon icon="solar:plus-broken" className="fs-16" />
              Create Voucher Type
            </Button>
          )}
          <ModelHistoryButton
            show={canAuditViewModel}
            onClick={onOpenHistory}
            disabled={!company}
            style={{ height: 38 }}
          />
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default VoucherTypeFilters
