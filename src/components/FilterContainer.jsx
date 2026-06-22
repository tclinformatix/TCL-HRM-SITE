import React from 'react'
import { Badge, Card, CardBody, CardHeader } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

/**
 * FilterContainer standardizes the card outer shell and header for all filter panels in the ERP.
 * 
 * @param {Object} props
 * @param {React.ReactNode} props.children - The actual form fields/rows and action buttons
 * @param {number} props.activeFilterCount - Optional number of active filters to show in a Badge
 */
const FilterContainer = ({ children, activeFilterCount = 0 }) => {
  return (
    <Card 
      className="mb-3 border"
      style={{
        position: 'sticky',
        top: 'calc(var(--bs-topbar-height, 90px) + 10px)',
        zIndex: 990,
      }}
    >
      <CardHeader className="py-2 border-bottom">
        <div className="d-flex justify-content-between align-items-center">
          <span className="fw-medium d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:filter-broken" className="fs-16" />
            Filters
            {activeFilterCount > 0 && (
              <Badge bg="primary" pill>
                {activeFilterCount}
              </Badge>
            )}
          </span>
        </div>
      </CardHeader>
      <CardBody className="py-2">
        {children}
      </CardBody>
    </Card>
  )
}

export default FilterContainer
