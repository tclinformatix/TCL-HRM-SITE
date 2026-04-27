'use client'

import { Button, Card, CardBody, Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'

function AssetRequestFilters({
  companyOptions,
  company,
  onCompanyChange,
  disabled = false,
  requestTypeOptions,
  requestType,
  onRequestTypeChange,
  durationTypeOptions,
  durationType,
  onDurationTypeChange,
  statusOptions,
  status,
  onStatusChange,
  subCategoryOptions,
  subCategory,
  onSubCategoryChange,
  projectCodeOptions,
  projectCode,
  onProjectCodeChange,
  canCreate,
  canAuditViewModel,
  onCreateAssetRequest,
  onOpenHistory,
  categoryOptions,
  category,
  onCategoryChange,
  onResetFilter,
}) {
  return (
    <Card className="mb-3">
      <CardBody className="py-2">
        <Row className="align-items-end g-2">
          <Col xs={12} sm={6} lg={3}>
            <UniversalSearchableDropdown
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
          <Col xs={12} sm={6} lg={3}>
            <UniversalSearchableDropdown
              label="Category"
              options={categoryOptions}
              value={category}
              onChange={(e) => onCategoryChange(e.target.value)}
              placeholder="All Categories..."
              showIcon={false}
              disabled={disabled || !company}
              isClearable
            />
          </Col>
          <Col xs={12} sm={6} lg={3}>
            <UniversalSearchableDropdown
              label="Sub Category"
              options={subCategoryOptions}
              value={subCategory}
              onChange={(e) => onSubCategoryChange(e.target.value)}
              placeholder="All Sub Categories..."
              showIcon={false}
              disabled={disabled || !company || !category}
              isClearable
            />
          </Col>

          <Col xs={12} sm={6} lg={3}>
            <UniversalSearchableDropdown
              label="Project Code"
              options={projectCodeOptions}
              value={projectCode}
              onChange={(e) => onProjectCodeChange(e.target.value)}
              placeholder="Select project code..."
              showIcon={false}
              disabled={disabled || !company}
            />
          </Col>
        </Row>
        <Row className="align-items-end g-2 mt-sm-2">
          <Col xs={12} sm={6} lg={3}>
            <UniversalSearchableDropdown
              label="Request Type"
              options={requestTypeOptions}
              value={requestType}
              onChange={(e) => onRequestTypeChange(e.target.value)}
              placeholder="Select request type..."
              showIcon={false}
              disabled={disabled || !company}
            />
          </Col>
          <Col xs={12} sm={6} lg={3}>
            <UniversalSearchableDropdown
              label="Status"
              options={statusOptions}
              value={status}
              onChange={(e) => onStatusChange(e.target.value)}
              placeholder="Status..."
              showIcon={false}
              disabled={disabled || !company}
              isClearable
            />
          </Col>
          <Col xs={12} sm={6} lg={3}>
            <UniversalSearchableDropdown
              label="Duration Type"
              options={durationTypeOptions}
              value={durationType}
              onChange={(e) => onDurationTypeChange(e.target.value)}
              placeholder="Duration Types..."
              showIcon={false}
              disabled={disabled || !company}
              isClearable
            />
          </Col>

          <Col xs={12} lg={3} className="d-flex justify-content-lg-end justify-content-center gap-2 pb-1">
            <Button variant="light" size="sm" className="text-nowrap" onClick={onResetFilter} disabled={disabled}>
              <IconifyIcon icon="solar:restart-broken" className="me-1" /> Reset
            </Button>
            {canCreate && (
              <Button variant="primary" size="sm" className="text-nowrap" onClick={onCreateAssetRequest} disabled={disabled || !company}>
                <IconifyIcon icon="solar:add-circle-broken" className="me-1" /> Add Request
              </Button>
            )}
            {canAuditViewModel && (
              <Button variant="secondary" size="sm" className="text-nowrap" onClick={onOpenHistory} disabled={disabled}>
                <IconifyIcon icon="solar:clipboard-check-broken" className="me-1" /> History
              </Button>
            )}
          </Col>
        </Row>
      </CardBody>
    </Card>
  )
}

export default AssetRequestFilters
