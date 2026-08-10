'use client'

import { useMemo } from 'react'
import { Col, Row } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import FilterActionButtons from '@/components/ui/FilterActionButtons'
import BulkActionsDropdown from '@/components/bulk/BulkActionsDropdown'
import CompanyFilter from '@/components/ui/CompanyFilter'
import ExportButtons from '@/components/ui/ExportButtons'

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
  canExport = false,
}) => {
  const activeFilterCount = useMemo(() => {
    return Object.entries(filters).filter(([k, v]) => k !== 'company_id' && k !== 'company' && v !== '' && v !== null && v !== undefined).length
  }, [filters])

  return (
    <FilterContainer activeFilterCount={activeFilterCount}>
      <Row className="g-2 align-items-stretch">
        {/* Company */}
        <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
          <CompanyFilter
            options={companyOptions}
            value={company}
            onChange={(e) => onCompanyChange(e.target.value)}
          />
        </Col>
      </Row>

      {/* Action Buttons in a separate row */}
      <Row className="mt-2">
        <Col xs={12}>
          <FilterActionButtons
            showHistory={canAuditViewModel}
            onHistory={onOpenHistory}
            showCreate={canCreate}
            onCreate={onCreateClick}
            createLabel="Create UOM"
            createDisabled={!company}
          >
            <BulkActionsDropdown
              can={can}
              onUpload={onBulkUpload}
              onHistory={onBulkHistory}
              disabled={!company}
            />
            <ExportButtons slug="uom" companyId={company} canExport={canExport} disabled={!company} />
          </FilterActionButtons>
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default UomFilters
