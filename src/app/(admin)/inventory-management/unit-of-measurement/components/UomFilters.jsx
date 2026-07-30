'use client'

import { useMemo } from 'react'
import { Col, Row } from 'react-bootstrap'
import Button from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import BulkActionsDropdown from '@/components/bulk/BulkActionsDropdown'

const UomFilters = ({
  filters = {},
  onClearFilters = () => {},
  companyOptions = [],
  company = '',
  onCompanyChange = () => {},
  canCreate = false,
  onCreateClick = () => {},
  canAuditViewModel = false,
  onOpenHistory = () => {},
  can = {},
  onBulkUpload,
  onBulkHistory,
}) => {
  const activeFilterCount = useMemo(() => {
    return Object.entries(filters).filter(([k, v]) => k !== 'company_id' && v !== '' && v !== null && v !== undefined).length
  }, [filters])

  return (
    <FilterContainer activeFilterCount={activeFilterCount}>
      <Row className="g-2 align-items-stretch">
        {/* Company */}
        <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={companyOptions}
            value={company}
            label="Company"
            onChange={(e) => onCompanyChange(e.target.value)}
            placeholder="Select Company"
            showIcon={false}
            required
            truncateLength={30}
          />
        </Col>
      </Row>

      {/* Action Buttons in a separate row */}
      <Row className="mt-2">
        {/* Ordered secondary → primary: the row ends on Create. */}
        <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
          <ModelHistoryButton show={canAuditViewModel} onClick={onOpenHistory} />
          <BulkActionsDropdown
            can={can}
            onUpload={onBulkUpload}
            onHistory={onBulkHistory}
            disabled={!company}
          />
          {canCreate && (
            <Button
              variant="primary"
              size="sm"
              onClick={onCreateClick}
              className="d-inline-flex align-items-center gap-1"
              style={{ height: 38, whiteSpace: 'nowrap' }}
              disabled={!company}>
              <IconifyIcon icon="solar:add-circle-broken" className="fs-16" />
              Create UOM
            </Button>
          )}
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default UomFilters
