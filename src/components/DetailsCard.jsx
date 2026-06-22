import React from 'react'
import { Card, CardBody, CardHeader, Col, Row } from 'react-bootstrap'

/**
 * DetailsField Component
 * Standardizes a single metadata field (label/value) inside a details page.
 */
export const DetailsField = ({
  label,
  value,
  xl = 3,
  lg = 4,
  sm = 6,
  fontMonospace = false,
  fwSemibold = true,
  className = '',
  children,
}) => {
  const valueClass = [
    'text-dark',
    'fs-13',
    fwSemibold ? 'fw-semibold' : '',
    fontMonospace ? 'font-monospace' : '',
  ].filter(Boolean).join(' ')

  return (
    <Col xl={xl} lg={lg} sm={sm} className={className}>
      <span className="text-muted fs-12 mb-1 d-block select-none">{label}</span>
      {children ? (
        children
      ) : (
        <span className={valueClass}>
          {value != null && value !== '' ? value : '—'}
        </span>
      )}
    </Col>
  )
}

/**
 * DetailsCard Component
 * Wraps details page spec sections to provide consistent styling and automatic grid/form switching.
 */
const DetailsCard = ({
  title,
  isEditing,
  children,
  editContent,
  className = '',
}) => {
  return (
    <Card className={`h-100 ${className}`}>
      <CardHeader className="py-2 border-bottom">
        <h6 className="mb-0">{title}</h6>
      </CardHeader>
      <CardBody className="p-3">
        {isEditing ? (
          editContent
        ) : (
          <Row className="gy-3 gx-3">
            {children}
          </Row>
        )}
      </CardBody>
    </Card>
  )
}

export default DetailsCard
