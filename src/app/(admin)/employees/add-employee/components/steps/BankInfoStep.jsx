'use client';

import React from 'react';
import { Row, Col, Alert, Form } from 'react-bootstrap';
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
    <Row>
      <Col lg={12}>
        <div className="mb-3">
          <Alert variant="info">
            <IconifyIcon icon="solar:card-broken" className="me-2" />
            <strong>Bank information is completely optional.</strong> You can skip this section and complete it later if needed.
          </Alert>
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="bank_name"
            placeholder="Bank Name"
            label="Bank Name"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="branch_name"
            placeholder="Branch Name"
            label="Branch Name"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={12}>
        <div className="mb-3">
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
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="account_number"
            placeholder="Account Number"
            label="Account Number"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <label htmlFor="account_type" className="form-label">Account Type</label>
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
              />
            )}
          />
        </div>
      </Col>
      <Col lg={12}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="account_holder_name"
            placeholder="Account Holder Name"
            label="Account Holder Name"
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted">
            Leave blank to auto-fill with employee name
          </Form.Text>
        </div>
      </Col>
    </Row>
  );
};

export default BankInfoStep;
