import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import { Card, CardBody, Col, Row } from 'react-bootstrap'

function AssetReturnrequestFilters({ companyOptions, company = '', onCompanyChange, disabled }) {
  return (
    <Card className="mb-3">
      <CardBody className="py-2">
        <Row className="">
          <Col>
            <UniversalSearchableDropdown
              label={'company'}
              options={companyOptions}
              value={company}
              required
              onChange={(e) => onCompanyChange(e.target.value)}
              placeholder="Select Company..."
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
