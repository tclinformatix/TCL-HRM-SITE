import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { Icon } from '@iconify/react/dist/iconify.js'
import { Button, Card, CardBody, Col, Row } from 'react-bootstrap'

function AssetReturnrequestFilters({
  companyOptions,
  company = '',
  handleCompanyChange,
  disabled = false,
  categoryOptions = [],
  category,
  handleCategoryChange,
  subcategoryOptions = [],
  subcategory,
  handleSubcategoryChange,
  statusOptions = [],
  status,
  handleStatusChange,
  handleResetFilter,
  canResetFilter,
  canCreate,
  handleReturnAsset,
  canAuditViewModel,
  modelHistoryData,
  modelHistoryOpen,
  modelHistoryShow,
  modelHistoryHide,
}) {
  return (
    <Card className="mb-3">
      <CardBody className="py-2">
        <Row className="">
          <Col>
            <UniversalSearchableDropdown
              name="filter_company"
              label={'Company'}
              options={companyOptions}
              value={company}
              required
              onChange={(e) => handleCompanyChange(e.target.value)}
              placeholder="Select Company..."
              showIcon={false}
              disabled={disabled}
            />
          </Col>
          <Col>
            <UniversalSearchableDropdown
              name="filter_category"
              label={'Category'}
              options={categoryOptions}
              value={category}
              placeholder="Select Category"
              onChange={(e) => handleCategoryChange(e.target.value)}
              required
              showIcon={false}
              disabled={disabled}
            />
          </Col>
          <Col>
            <UniversalSearchableDropdown
              name="filter_subcategory"
              label={'Sub Category'}
              options={subcategoryOptions}
              value={subcategory}
              placeholder="Select Sub Category"
              onChange={(e) => handleSubcategoryChange(e.target.value)}
              required
              showIcon={false}
              disabled={disabled}
            />
          </Col>
          <Col>
            <UniversalSearchableDropdown
              name="filter_status"
              label={'Status'}
              options={statusOptions}
              value={status}
              placeholder="Select Status"
              onChange={(e) => handleStatusChange(e.target.value)}
              required
              showIcon={false}
              disabled={disabled}
            />
          </Col>
        </Row>
        <Row className="align-items-end mt-2 g-2">
          <Col className="d-flex justify-content-end flex-wrap gap-2 pb-1">
            <Button variant="light" size="sm" className="text-nowrap" onClick={handleResetFilter} disabled={disabled || !canResetFilter}>
              <IconifyIcon icon="solar:restart-broken" className="me-1" /> Reset
            </Button>
            {canCreate && (
              <Button variant="primary" size="sm" className="text-nowrap" onClick={handleReturnAsset} disabled={disabled || !company}>
                <IconifyIcon icon="solar:undo-left-round-broken" className="me-1" /> Return Asset
              </Button>
            )}
            {canAuditViewModel && (
              <Button variant="secondary" size="sm" className="text-nowrap" onClick={modelHistoryShow} disabled={disabled}>
                <IconifyIcon icon="solar:clipboard-check-broken" className="me-1" /> History
              </Button>
            )}
          </Col>
          <RecordHistoryModal show={modelHistoryOpen} fetchData={() => modelHistoryData} onHide={modelHistoryHide} />
        </Row>
      </CardBody>
    </Card>
  )
}

export default AssetReturnrequestFilters
