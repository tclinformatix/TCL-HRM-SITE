'use client'

import { useMemo } from 'react'
import { Col, Row } from 'react-bootstrap'
import Button from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'

const ProjectFilters = ({
  filters = {},
  onClearFilters = () => {},
  companyOptions = [],
  company = '',
  onCompanyChange = () => {},
}) => {
  const activeFilterCount = useMemo(() => {
    return Object.entries(filters).filter(([k, v]) => k !== 'company_id' && v !== '' && v !== null && v !== undefined).length
  }, [filters])

  return (
    <FilterContainer activeFilterCount={activeFilterCount}>
      <Row className="g-2 align-items-stretch">
        {/* Company Selection */}
        <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
          <CompanyFilter
            options={companyOptions}
            value={company}
            onChange={(e) => onCompanyChange(e.target.value)}
            placeholder="Select Company"
            truncateLength={30}
          />
        </Col>
      </Row>

      {/* Filter Actions */}
      <Row className="mt-2">
        <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
          <Button
            variant="outline-secondary"
            size="sm"
            onClick={onClearFilters}
            style={{ height: 38 }}
            className="d-inline-flex align-items-center gap-1"
            disabled={!company}
          >
            <IconifyIcon icon="solar:restart-broken" className="fs-16" /> Reset
          </Button>
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default ProjectFilters
