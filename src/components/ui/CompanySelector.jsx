import React from 'react'
import { Card, CardBody, Row, Col } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'

/**
 * CompanySelector is a non-sticky global component designed to take minimal vertical space
 * for changing company. It is non-clearable by default to enforce a selected company context.
 */
const CompanySelector = ({
  options = [],
  value = '',
  onChange,
  disabled = false,
  required = false,
  label = 'Company',
  placeholder = 'Select Company',
  className = 'mb-3',
  isClearable = false,
  ...rest
}) => {
  return (
    <Card className={`${className} border`}>
      <CardBody className="py-2">
        <Row className="g-2 align-items-center">
          <Col xs={12} sm={6} md={4} lg={3}>
            <UniversalSearchableDropdown
              options={options}
              value={value}
              onChange={onChange}
              placeholder={placeholder}
              label={label}
              showIcon={false}
              required={required}
              disabled={disabled}
              isClearable={isClearable}
              compact
              {...rest}
            />
          </Col>
        </Row>
      </CardBody>
    </Card>
  )
}

export default CompanySelector
