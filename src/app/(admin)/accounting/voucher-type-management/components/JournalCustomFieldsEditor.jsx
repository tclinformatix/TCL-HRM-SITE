'use client';

import React from 'react';
import { Controller, useFieldArray, useWatch } from 'react-hook-form';
import { Alert, Col, Form, Row } from 'react-bootstrap';
import { AppButton, IconifyIcon, UniversalSearchableDropdown } from '@/core';

const FIELD_TYPES = [
  { value: 'string', label: 'Text' },
  { value: 'int', label: 'Whole Number' },
  { value: 'float', label: 'Decimal' },
];

/**
 * RHF-bound custom required fields editor rendered inside CrudFormModal via `afterFields`.
 */
export default function JournalCustomFieldsEditor({ form }) {
  const {
    control,
    formState: { errors },
  } = form;

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'custom_fields',
  });

  const watchedCustomFields = useWatch({ control, name: 'custom_fields' }) || [];

  return (
    <div className="mt-4 pt-3 border-top">
      <div className="d-flex justify-content-between align-items-center mb-2">
        <div>
          <h6 className="mb-0 fw-semibold">Custom Required Fields</h6>
          <small className="text-muted">
            Optional metadata keys enforced when vouchers of this type are posted.
          </small>
        </div>
        <AppButton
          type="button"
          variant="outline-primary"
          size="sm"
          icon="solar:add-circle-broken"
          onClick={() => append({ name: '', type: 'string', value: '' })}
        >
          Add Field
        </AppButton>
      </div>

      {errors.custom_fields?.message && (
        <Alert variant="danger" className="py-2 fs-12 mb-2">
          {errors.custom_fields.message}
        </Alert>
      )}

      {fields.length === 0 ? (
        <p className="text-muted fs-12 mb-0">No custom required fields configured.</p>
      ) : (
        <div className="d-flex flex-column gap-2">
          {fields.map((row, index) => {
            const currentType = watchedCustomFields[index]?.type || row.type || 'string';
            return (
              <Row key={row.id} className="g-2 align-items-end">
                <Col md={4}>
                  <Form.Group>
                    <Form.Label className="fs-12 mb-1">Field Name</Form.Label>
                    <Controller
                      control={control}
                      name={`custom_fields.${index}.name`}
                      render={({ field }) => (
                        <Form.Control
                          size="sm"
                          placeholder="e.g. reference_no"
                          value={field.value ?? ''}
                          onChange={field.onChange}
                        />
                      )}
                    />
                  </Form.Group>
                </Col>
                <Col md={3}>
                  <Controller
                    control={control}
                    name={`custom_fields.${index}.type`}
                    render={({ field }) => (
                      <UniversalSearchableDropdown
                        label="Value Type"
                        options={FIELD_TYPES}
                        value={field.value || 'string'}
                        showIcon={false}
                        isClearable={false}
                        onChange={(e) => {
                          const nextVal = e && e.target ? e.target.value : e;
                          field.onChange(nextVal || 'string');
                        }}
                      />
                    )}
                  />
                </Col>
                <Col md={4}>
                  <Form.Group>
                    <Form.Label className="fs-12 mb-1">Default Value</Form.Label>
                    <Controller
                      control={control}
                      name={`custom_fields.${index}.value`}
                      render={({ field }) => (
                        <Form.Control
                          size="sm"
                          type={currentType === 'string' ? 'text' : 'number'}
                          step={currentType === 'float' ? 'any' : undefined}
                          placeholder={
                            currentType === 'int'
                              ? 'e.g. 100'
                              : currentType === 'float'
                              ? 'e.g. 10.5'
                              : 'e.g. Value'
                          }
                          value={field.value ?? ''}
                          onChange={field.onChange}
                        />
                      )}
                    />
                  </Form.Group>
                </Col>
                <Col md={1} className="d-flex justify-content-end">
                  <AppButton
                    type="button"
                    variant="outline-danger"
                    size="sm"
                    onClick={() => remove(index)}
                    title="Remove field"
                  >
                    <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
                  </AppButton>
                </Col>
              </Row>
            );
          })}
        </div>
      )}
    </div>
  );
}
