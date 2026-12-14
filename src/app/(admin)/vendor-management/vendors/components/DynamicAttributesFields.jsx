'use client';

import React from 'react';
import { Col, Form } from 'react-bootstrap';
import { UniversalSearchableDropdown } from '@/core';

/**
 * Validates required values across one or more dynamic vendor-type attribute lists.
 * Returns the first human-readable error message, or null when valid.
 */
export function validateDynamicAttributes(typeEntries = []) {
  for (const { typeName, attributes = [], values = {} } of typeEntries) {
    for (const attr of attributes) {
      const val = values?.[attr.key];
      const isEmpty =
        val === undefined ||
        val === '' ||
        val === null ||
        (Array.isArray(val) && val.length === 0);
      if (attr.is_required && isEmpty) {
        return typeName
          ? `"${attr.label}" is required for ${typeName}`
          : `"${attr.label}" is required`;
      }
    }
  }
  return null;
}

/**
 * Renders dynamic schema-driven inputs (BOOLEAN, SELECT, MULTISELECT, NUMBER, DATE, TEXT)
 * shared between `VendorModal` and `TypeAssignModal`.
 */
export default function DynamicAttributesFields({
  attributes = [],
  values = {},
  onChange,
  colMd = 4,
}) {
  if (!Array.isArray(attributes) || attributes.length === 0) return null;

  const renderInput = (attr) => {
    const value = values?.[attr.key] ?? '';
    if (attr.data_type === 'BOOLEAN') {
      return (
        <Form.Check
          checked={Boolean(value)}
          onChange={(e) => onChange?.(attr.key, e.target.checked)}
        />
      );
    }
    if (attr.data_type === 'SELECT' || attr.data_type === 'MULTISELECT') {
      const opts = (attr.options || []).map((o) => ({ value: o, label: String(o) }));
      return (
        <UniversalSearchableDropdown
          options={opts}
          value={value}
          isMulti={attr.data_type === 'MULTISELECT'}
          onChange={(e) => onChange?.(attr.key, e.target ? e.target.value : e)}
          placeholder="Select an option..."
          showIcon={false}
        />
      );
    }
    const type =
      attr.data_type === 'NUMBER' ? 'number' : attr.data_type === 'DATE' ? 'date' : 'text';
    return (
      <Form.Control
        type={type}
        value={value}
        onChange={(e) => onChange?.(attr.key, e.target.value)}
        placeholder={type === 'date' ? undefined : 'e.g. Sample value'}
      />
    );
  };

  return (
    <>
      {attributes.map((attr) => (
        <Col md={colMd} key={attr.id || attr.key}>
          <Form.Label className="fs-12">
            {attr.label}
            {attr.is_required && <span className="text-danger"> *</span>}
          </Form.Label>
          {renderInput(attr)}
        </Col>
      ))}
    </>
  );
}
