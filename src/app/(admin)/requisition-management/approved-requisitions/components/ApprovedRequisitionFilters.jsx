import { useMemo } from 'react'
import { Row, Col, Form, Button } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import FilterContainer from '@/components/FilterContainer'

/**
 * ApprovedRequisitionFilters
 *
 * Renders the filter card for Approved Requisitions.
 * Features Company, Project, Priority, Approval Date From, and Approval Date To filters.
 */
const ApprovedRequisitionFilters = ({
  filters,
  onFilterChange,
  onClearFilters,
  canAuditViewModel = false,
  onOpenHistory,
  companyOptions = [],
  company = '',
  onCompanyChange = () => {},
  projectOptions = [],
  priorityOptions = [],
}) => {
  const ensureDateTimeFormat = (val, defaultTime = '00:00:00') => {
    if (!val) return ''
    const t = val.replace(' ', 'T')
    if (t.includes('T')) {
      const parts = t.split('T')
      const timeParts = parts[1].split(':')
      if (timeParts.length === 2) {
        return `${t}:00`
      }
      return t
    }
    return `${t}T${defaultTime}`
  }

  const getMaxDateTimeString = () => {
    const now = new Date()
    const yyyy = now.getFullYear()
    const mm = String(now.getMonth() + 1).padStart(2, '0')
    const dd = String(now.getDate()).padStart(2, '0')
    const hh = String(now.getHours()).padStart(2, '0')
    const min = String(now.getMinutes()).padStart(2, '0')
    const ss = String(now.getSeconds()).padStart(2, '0')
    return `${yyyy}-${mm}-${dd}T${hh}:${min}:${ss}`
  }

  const activeFilterCount = useMemo(() => {
    return [
      filters.project,
      filters.priority,
      filters.raised_for_po,
      filters.approval_date_from,
      filters.approval_date_to,
    ].filter(Boolean).length
  }, [filters])

  return (
    <FilterContainer activeFilterCount={activeFilterCount}>
      <Row className="align-items-end g-2">
        {/* Company */}
        <Col xs={12} sm={6} md={4} lg={2}>
          <UniversalSearchableDropdown
            className="w-100"
            options={companyOptions}
            value={company}
            label="Company"
            onChange={(e) => onCompanyChange(e.target.value)}
            placeholder="Select Company"
            showIcon={false}
            compact={true}
          />
        </Col>

        {/* Project */}
        <Col xs={12} sm={6} md={4} lg={2}>
          <UniversalSearchableDropdown
            className="w-100"
            options={projectOptions}
            value={filters.project || ''}
            label="Project"
            onChange={(e) => onFilterChange('project', e.target.value)}
            placeholder="All projects"
            showIcon={false}
            disabled={!company}
            compact={true}
          />
        </Col>

        {/* Priority */}
        <Col xs={12} sm={6} md={4} lg={2}>
          <UniversalSearchableDropdown
            className="w-100"
            options={priorityOptions}
            value={filters.priority || ''}
            label="Priority"
            onChange={(e) => onFilterChange('priority', e.target.value)}
            placeholder="All priorities"
            showIcon={false}
            compact={true}
          />
        </Col>

        {/* PO Raised Filter */}
        <Col xs={12} sm={6} md={4} lg={2}>
          <UniversalSearchableDropdown
            className="w-100"
            options={[
              { value: '', label: 'All PO' },
              { value: 'true', label: 'PO Raised' },
              { value: 'false', label: 'Pending PO' },
            ]}
            value={filters.raised_for_po || ''}
            label="PO Status"
            onChange={(e) => onFilterChange('raised_for_po', e.target.value)}
            placeholder="All PO"
            showIcon={false}
            compact={true}
          />
        </Col>

        {/* Approval Date From */}
        <Col xs={12} sm={6} md={6} lg={3}>
          <Form.Group>
            <Form.Label className="mb-2">Approval Date From</Form.Label>
            <Form.Control
              type="datetime-local"
              step="1"
              id="approval-date-from"
              max={filters.approval_date_to ? ensureDateTimeFormat(filters.approval_date_to, '23:59:59') : getMaxDateTimeString()}
              value={ensureDateTimeFormat(filters.approval_date_from, '00:00:00')}
              onChange={(e) => onFilterChange('approval_date_from', e.target.value.replace('T', ' '))}
              style={{ height: 38 }}
            />
          </Form.Group>
        </Col>

        {/* Approval Date To */}
        <Col xs={12} sm={6} md={6} lg={3}>
          <Form.Group>
            <Form.Label className="mb-2">Approval Date To</Form.Label>
            <Form.Control
              type="datetime-local"
              step="1"
              id="approval-date-to"
              min={filters.approval_date_from ? ensureDateTimeFormat(filters.approval_date_from, '00:00:00') : undefined}
              max={getMaxDateTimeString()}
              value={ensureDateTimeFormat(filters.approval_date_to, '23:59:59')}
              onChange={(e) => onFilterChange('approval_date_to', e.target.value.replace('T', ' '))}
              style={{ height: 38 }}
            />
          </Form.Group>
        </Col>
      </Row>

      {/* Action Buttons Row */}
      <Row className="mt-2">
        <Col className="d-flex justify-content-end gap-2 pb-1">
          <Button
            variant="outline-secondary"
            size="sm"
            onClick={onClearFilters}
            style={{ height: 38 }}
            className="d-inline-flex align-items-center gap-1"
          >
            <IconifyIcon icon="solar:restart-broken" className="fs-16" /> Reset
          </Button>
          {canAuditViewModel && (
            <Button
              variant="secondary"
              size="sm"
              onClick={onOpenHistory}
              style={{ height: 38 }}
              className="d-inline-flex align-items-center gap-1"
            >
              <IconifyIcon icon="solar:clipboard-check-broken" className="fs-16" /> History
            </Button>
          )}
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default ApprovedRequisitionFilters
