import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import { Card, CardBody, Col, Row } from 'react-bootstrap'

function AssetReturnrequestFilters({
  companyOptions,
  company = '',
  handleCompanyChange,
  disabled,
  categoryOptions = [],
  category,
  handleCategoryChange,
}) {
  return (
    <Card className="mb-3">
      <CardBody className="py-2">
        <Row className="">
          <Col>
            <UniversalSearchableDropdown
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
        </Row>
      </CardBody>
    </Card>
  )
}

export default AssetReturnrequestFilters
