'use client';

import React from 'react';
import { Row, Col, Form, Spinner } from 'react-bootstrap';
import { Controller } from 'react-hook-form';
import {
  RHFTextarea,
  RHFTextInput,
  UniversalSearchableDropdown,
  guideAnchor,
  useDropdownSource,
} from '@/core';
import { employeeDetailAPI } from '@/app/(admin)/employees/[employeeId]/utils/employeeDetailApi';
import SupportingDocumentField from '../SupportingDocumentField';

const BankInfoStep = ({
  control,
  isActive = false,
  uiPermissions = {},
  document = null,
  onDocumentChange,
}) => {
  const {
    options: accountTypeOptions = [],
    isLoading: dropdownLoading,
  } = useDropdownSource('account_type_choice', {
    utilsApi: employeeDetailAPI.getBankInfoUtils,
    isStatic: true,
    responseKey: 'account_type_choice',
  });

  if (isActive && dropdownLoading && accountTypeOptions.length === 0) {
    return (
      <div className="d-flex flex-column align-items-center justify-content-center py-5">
        <Spinner animation="border" variant="primary" className="mb-2" />
        <span className="text-muted fs-13">Loading options...</span>
      </div>
    );
  }

  return (
    <Row className="g-3">
      {/* Section Header */}
      <Col lg={12} className="mb-2">
        <div className="d-flex align-items-center gap-2 mb-1">
          <span className="rounded-pill" style={{ width: '4px', height: '14px', backgroundColor: 'var(--bs-primary, #604ae3)' }}></span>
          <h6 className="m-0 fs-12 fw-bold text-uppercase tracking-wider text-muted" style={{ letterSpacing: '0.04em' }}>Bank Account Details (Optional)</h6>
        </div>
        <hr className="my-1 text-muted" style={{ opacity: 0.15 }} />
      </Col>


      <Col lg={6} {...guideAnchor('add-employee.field.bank_name')}>
        <div className="mb-2">
          <RHFTextInput
            control={control}
            name="bank_name"
            placeholder="Enter Bank Name"
            label="Bank Name"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6} {...guideAnchor('add-employee.field.branch_name')}>
        <div className="mb-2">
          <RHFTextInput
            control={control}
            name="branch_name"
            placeholder="Enter Branch Name"
            label="Branch Name"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={12} {...guideAnchor('add-employee.field.bank_address')}>
        <div className="mb-2">
          <RHFTextarea
            control={control}
            name="bank_address"
            label="Bank Address"
            rows={2}
            placeholder="Enter bank address"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6} {...guideAnchor('add-employee.field.account_number')}>
        <div className="mb-2">
          <RHFTextInput
            control={control}
            name="account_number"
            placeholder="Enter Account Number"
            label="Account Number"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6} {...guideAnchor('add-employee.field.account_type')}>
        <div className="mb-2">
          <label htmlFor="account_type" className="form-label fw-semibold text-body fs-13">Account Type</label>
          <Controller
            name="account_type"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={accountTypeOptions}
                valueKey="value"
                labelKey="label"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                placeholder="Select Account Type"
                name="account_type"
                disabled={uiPermissions.isReadOnly}
                isClearable={false}
              />
            )}
          />
        </div>
      </Col>
      <Col lg={12} {...guideAnchor('add-employee.field.account_holder_name')}>
        <div className="mb-2">
          <RHFTextInput
            control={control}
            name="account_holder_name"
            placeholder="Enter Account Holder Name"
            label="Account Holder Name"
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted fs-11 mt-1 d-block">
            Leave blank to auto-fill with employee name
          </Form.Text>
        </div>
      </Col>
      <Col lg={12} {...guideAnchor('add-employee.field.bank_document')}>
        <SupportingDocumentField
          id="bank_document"
          label="Bank Document (Optional)"
          hint="For example a cheque leaf or bank statement."
          file={document}
          onChange={onDocumentChange}
          disabled={uiPermissions.isReadOnly}
        />
      </Col>
    </Row>
  );
};

export default BankInfoStep;
