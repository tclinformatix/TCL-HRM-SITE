import React, { useMemo } from 'react'
import { Col, Row, Form } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'

function AssetAssignmentFilters({
  companyOptions = [],
  company = '',
  onCompanyChange,
  statusOptions = [],
  status = '',
  onStatusChange,
  assetOptions = [],
  asset = '',
  onAssetChange,
  operatorOptions = [],
  operator = '',
  onOperatorChange,
  locationOptions = [],
  location = '',
  onLocationChange,
  projectOptions = [],
  project = '',
  onProjectChange,
  assignedFrom = '',
  assignedTo = '',
  onAssignedFromChange,
  onAssignedToChange,
  onResetFilter,
  canResetFilter = false,
  canCreate = false,
  canAuditViewModel = false,
  onCreateAssignment,
  onOpenHistory,
  disabled = false,
}) {
  const activeFilterCount = useMemo(() => {
    return [status, asset, operator, location, project, assignedFrom, assignedTo].filter(Boolean).length
  }, [status, asset, operator, location, project, assignedFrom, assignedTo])

  const filterFieldMeta = [
    {
 key: 'status',
label: 'Status',
value: status,
options: statusOptions,
onChange: onStatusChange 
},
    {
 key: 'asset',
label: 'Asset',
value: asset,
options: assetOptions,
onChange: onAssetChange 
},
    {
 key: 'operator',
label: 'Operator',
value: operator,
options: operatorOptions,
onChange: onOperatorChange 
},
    {
 key: 'location',
label: 'Location',
value: location,
options: locationOptions,
onChange: onLocationChange 
},
    {
 key: 'project',
label: 'Project',
value: project,
options: projectOptions,
onChange: onProjectChange 
},
    {
 key: 'assignedFrom',
label: 'Assigned From',
value: assignedFrom,
options: null,
onChange: onAssignedFromChange 
},
    {
 key: 'assignedTo',
label: 'Assigned To',
value: assignedTo,
options: null,
onChange: onAssignedToChange 
},
  ]

  const appliedFilters = useMemo(() => {
    return filterFieldMeta
      .filter(({ value }) => value !== '' && value !== null && value !== undefined)
      .map(({ key, label, value, options }) => ({
        key,
        label,
        value: options ? (options.find((o) => String(o.value) === String(value))?.label ?? value) : value,
      }))
  }, [status, asset, operator, location, project, assignedFrom, assignedTo, statusOptions, assetOptions, operatorOptions, locationOptions, projectOptions])

  const handleRemoveFilter = (key) => {
    const field = filterFieldMeta.find((f) => f.key === key)
    field?.onChange?.('')
  }

  return (
    <FilterContainer activeFilterCount={activeFilterCount} appliedFilters={appliedFilters} onRemoveFilter={handleRemoveFilter}>
      <Row className="g-2 align-items-stretch">
        <Col xs={12} sm={6} lg={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            label="Company"
            required
            options={companyOptions}
            value={company}
            onChange={(e) => onCompanyChange(e.target.value)}
            placeholder="Select company..."
            showIcon={false}
            disabled={disabled}
          />
        </Col>

        <Col xs={12} sm={6} lg={2} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            label="Status"
            options={statusOptions}
            value={status}
            onChange={(e) => onStatusChange(e.target.value)}
            placeholder="All Statuses..."
            showIcon={false}
            disabled={disabled || !company}
            isClearable
            compact
          />
        </Col>

        <Col xs={12} sm={6} lg={2} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            label="Asset"
            options={assetOptions}
            value={asset}
            onChange={(e) => onAssetChange(e.target.value)}
            placeholder="All assets..."
            showIcon={false}
            disabled={disabled || !company}
            isClearable
            compact
          />
        </Col>

        <Col xs={12} sm={6} lg={2} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            label="Operator"
            options={operatorOptions}
            value={operator}
            onChange={(e) => onOperatorChange(e.target.value)}
            placeholder="All operators..."
            showIcon={false}
            disabled={disabled || !company}
            isClearable
            compact
          />
        </Col>

        <Col xs={12} sm={6} lg={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            label="Location"
            options={locationOptions}
            value={location}
            onChange={(e) => onLocationChange(e.target.value)}
            placeholder="All locations..."
            showIcon={false}
            disabled={disabled || !company}
            isClearable
            compact
          />
        </Col>

        <Col xs={12} sm={6} lg={4} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            label="Project"
            options={projectOptions}
            value={project}
            onChange={(e) => onProjectChange(e.target.value)}
            placeholder="All projects..."
            showIcon={false}
            disabled={disabled || !company}
            isClearable
            compact
          />
        </Col>

        <Col xs={12} sm={6} lg={2} className="d-flex">
          <div className="w-100 d-flex flex-column h-100 justify-content-end">
            <Form.Label className="mb-2">Assigned From</Form.Label>
            <Form.Control
              type="date"
              value={assignedFrom || ''}
              onChange={(e) => onAssignedFromChange?.(e.target.value)}
              disabled={disabled || !company}
              style={{ height: 38 }}
            />
          </div>
        </Col>

        <Col xs={12} sm={6} lg={2} className="d-flex">
          <div className="w-100 d-flex flex-column h-100 justify-content-end">
            <Form.Label className="mb-2">Assigned To</Form.Label>
            <Form.Control
              type="date"
              value={assignedTo || ''}
              onChange={(e) => onAssignedToChange?.(e.target.value)}
              disabled={disabled || !company}
              style={{ height: 38 }}
            />
          </div>
        </Col>
      </Row>

      <Row className="mt-2">
        <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
          {canCreate && typeof onCreateAssignment === 'function' && (
            <AppButton
              variant="primary"
              size="sm"
              className="d-inline-flex align-items-center gap-1"
              onClick={onCreateAssignment}
              disabled={disabled || !company}
              style={{ height: 38 }}
            >
              <IconifyIcon icon="solar:add-circle-broken" className="fs-16" /> Add Assignment
            </AppButton>
          )}

          <AppButton
            variant="outline-secondary"
            size="sm"
            className="d-inline-flex align-items-center gap-1"
            onClick={onResetFilter}
            disabled={disabled || !canResetFilter}
            style={{ height: 38 }}
          >
            <IconifyIcon icon="solar:restart-broken" className="fs-16" /> Reset
          </AppButton>

          <ModelHistoryButton
            show={canAuditViewModel && typeof onOpenHistory === 'function'}
            onClick={onOpenHistory}
            disabled={disabled}
          />
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default AssetAssignmentFilters
