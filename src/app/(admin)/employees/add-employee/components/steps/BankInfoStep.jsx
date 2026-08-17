'use client';

import React from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import { Controller } from 'react-hook-form';
import TextFormInput from '@/components/form/TextFormInput';
import TextAreaFormInput from '@/components/form/TextAreaFormInput';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const BankInfoStep = ({
  control,
  uiPermissions = {}
}) => {
  return (
    <Row className="g-3">
      {/* Section Header */}
      <Col lg={12} className="mb-2">
        <div className="d-flex align-items-center gap-2 mb-1">
          <span className="rounded-pill" style={{ width: '4px', height: '14px', backgroundColor: '#9333ea' }}></span>
          <h6 className="m-0 fs-12 fw-bold text-uppercase tracking-wider text-muted" style={{ letterSpacing: '0.04em' }}>Bank Account Details (Optional)</h6>
        </div>
        <hr className="my-1 text-muted" style={{ opacity: 0.15 }} />
      </Col>

      {/* Styled Guidelines Banner */}
      <Col lg={12}>
        <div 
          className="d-flex align-items-center gap-3 p-3 mb-2 rounded-3 border" 
          style={{ 
            backgroundColor: 'rgba(147, 51, 234, 0.01)', 
            borderColor: 'rgba(147, 51, 234, 0.08)' 
          }}
        >
          <div 
            className="d-flex align-items-center justify-content-center rounded-circle flex-shrink-0" 
            style={{ 
              width: '32px', 
              height: '32px', 
              backgroundColor: 'rgba(147, 51, 234, 0.06)', 
              color: '#9333ea' 
            }}
          >
            <IconifyIcon icon="solar:card-broken" className="fs-16" />
          </div>
          <div>
            <p className="mb-0 text-muted fs-11" style={{ opacity: 0.85 }}>Bank information is optional. You can skip this section and complete it later for payroll processing configuration.</p>
          </div>
        </div>
      </Col>

      <Col lg={6}>
        <div className="mb-2">
          <TextFormInput
            control={control}
            name="bank_name"
            placeholder="Enter Bank Name"
            label="Bank Name"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-2">
          <TextFormInput
            control={control}
            name="branch_name"
            placeholder="Enter Branch Name"
            label="Branch Name"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={12}>
        <div className="mb-2">
          <TextAreaFormInput
            control={control}
            name="bank_address"
            label="Bank Address"
            rows={2}
            placeholder="Enter bank address"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-2">
          <TextFormInput
            control={control}
            name="account_number"
            placeholder="Enter Account Number"
            label="Account Number"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-2">
          <label htmlFor="account_type" className="form-label fw-semibold text-dark fs-13">Account Type</label>
          <Controller
            name="account_type"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={['Savings', 'Salary', 'Current', 'Joint', 'Business', 'Corporate', 'NRI', 'Student', 'Zero Balance', 'Fixed Deposit', 'Recurring Deposit'].map(v => ({ value: v, label: v }))}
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
      <Col lg={12}>
        <div className="mb-2">
          <TextFormInput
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
    </Row>
  );
};

export default BankInfoStep;
