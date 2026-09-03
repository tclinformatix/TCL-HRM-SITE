import React from 'react'
import { Card, CardBody, CardHeader, Col, Row, Form } from 'react-bootstrap'

/**
 * DetailsField Component
 * Standardizes a single metadata field (label/value) inside a details page.
 */
export const DetailsField = ({
  label,
  value,
  xl = 3,
  lg = 4,
  md,
  sm = 6,
  xs,
  fontMonospace = false,
  fwSemibold = true,
  className = '',
  children,
}) => {
  const valueClass = [
    'text-body-emphasis',
    'fs-13',
    fwSemibold ? 'fw-semibold' : '',
    fontMonospace ? 'font-monospace' : '',
  ].filter(Boolean).join(' ')

  return (
    <Col xl={xl} lg={lg} md={md} sm={sm} xs={xs} className={className}>
      <span className="text-dark fs-12 mb-1 d-block select-none fw-semibold">{label}</span>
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
 * DetailsFormField Component
 * Standardizes form inputs (labels, layout, required indicators) in edit details mode.
 */
export const DetailsFormField = ({
  label,
  required = false,
  xl = 3,
  lg = 4,
  md,
  sm = 6,
  xs,
  className = '',
  children,
  ...props
}) => {
  return (
    <Col xl={xl} lg={lg} md={md} sm={sm} xs={xs} className={className}>
      <Form.Group>
        {label && (
          <Form.Label className="text-dark fs-12 mb-1 select-none fw-semibold">
            {label} {required && <span className="text-danger">*</span>}
          </Form.Label>
        )}
        {children ? (
          children
        ) : (
          <Form.Control required={required} {...props} />
        )}
      </Form.Group>
    </Col>
  )
}

/**
 * DetailsCard Component
 * Wraps details page spec sections to provide consistent styling and automatic grid/form switching.
 */
const DetailsCard = ({
  title,
  titleTrailing,
  isEditing,
  children,
  editContent,
  className = '',
  animationDelay,
  style,
}) => {
  const hasHeightClass = className.split(' ').some(c => c.startsWith('h-'));
  const cardClass = [
    hasHeightClass ? '' : 'h-auto',
    'details-card-animated',
    className
  ].filter(Boolean).join(' ');

  const cardStyle = {
    ...(animationDelay != null ? { animationDelay: typeof animationDelay === 'number' ? `${animationDelay}ms` : animationDelay } : {}),
    ...style,
  };

  return (
    <Card className={cardClass} style={Object.keys(cardStyle).length > 0 ? cardStyle : undefined}>
      <CardHeader className="py-2 border-bottom d-flex align-items-center justify-content-between gap-2">
        <h6 className="mb-0 fw-bold text-dark">{title}</h6>
        {titleTrailing && <div>{titleTrailing}</div>}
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
