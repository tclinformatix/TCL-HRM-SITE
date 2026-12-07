'use client';

import { Col, Form } from 'react-bootstrap';
import { IconifyIcon } from '@/core';

/** Extracts a string scalar from either a synthetic `{ target: { value } }` event or raw value. */
export const readDropdownVal = (e) => {
  if (e && typeof e === 'object' && 'target' in e) {
    return e.target?.value == null ? '' : String(e.target.value);
  }
  return e == null ? '' : String(e);
};

export const Field = ({ label, required, md = 4, hint, error, children }) => (
  <Col md={md}>
    <Form.Label className="fs-12 fw-semibold mb-1">
      {label}
      {required && <span className="text-danger"> *</span>}
    </Form.Label>
    {children}
    {error && <div className="text-danger fs-11 mt-1">{error}</div>}
    {!error && hint && <div className="text-muted fs-11 mt-1">{hint}</div>}
  </Col>
);

export const Section = ({ title, icon }) => (
  <Col xs={12} className="mt-3 first:mt-0">
    <div className="d-flex align-items-center gap-2 border-bottom pb-1 mb-1 text-primary fw-semibold fs-13">
      {icon && <IconifyIcon icon={icon} />}
      <span>{title}</span>
    </div>
  </Col>
);
