'use client';

import React from 'react';
import { guideAnchor } from '@/guidance/anchor';
import { Row, Col, Form, Spinner } from 'react-bootstrap';
import { Controller } from 'react-hook-form';
import TextFormInput from '@/components/form/TextFormInput';
import TextAreaFormInput from '@/components/form/TextAreaFormInput';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import { employeeDetailAPI } from '@/app/(admin)/employees/[employeeId]/utils/employeeDetailApi';

const BankInfoStep = ({
  control,
  errors = {},
  isActive = false,
  uiPermissions = {}
}) => {
  const {
    options: dropdownOptions,
    fetchers: dropdownFetchers,
    hasMoreMap,
    loadingMoreMap,
    handleLoadMore,
    nextUrlMap,
    loading: dropdownLoading,
  } = useDependencyDropdowns(
    employeeDetailAPI.getBankInfoUtils,
    {
      account_type: {
        apiKey: 'static',
        responseKey: 'account_type_choice',
        valueKey: 'id',
        labelKey: 'name',
      }
    },
    { syncUrl: false }
  );

  const accountTypeOptions = dropdownOptions.account_type || [];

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
          <TextFormInput
            control={control}
            name="bank_name"
            placeholder="Enter Bank Name"
            label="Bank Name"
            error={errors.bank_name?.message}
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6} {...guideAnchor('add-employee.field.branch_name')}>
        <div className="mb-2">
          <TextFormInput
            control={control}
            name="branch_name"
            placeholder="Enter Branch Name"
            label="Branch Name"
            error={errors.branch_name?.message}
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={12} {...guideAnchor('add-employee.field.bank_address')}>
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
      <Col lg={6} {...guideAnchor('add-employee.field.account_number')}>
        <div className="mb-2">
          <TextFormInput
            control={control}
            name="account_number"
            placeholder="Enter Account Number"
            label="Account Number"
            error={errors.account_number?.message}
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
                hasMore={hasMoreMap.account_type}
                nextUrl={nextUrlMap?.account_type}
                loadingMore={loadingMoreMap.account_type}
                fetchOptions={dropdownFetchers?.account_type}
                onLoadMore={() => handleLoadMore('account_type')}
              />
            )}
          />
        </div>
      </Col>
      <Col lg={12} {...guideAnchor('add-employee.field.account_holder_name')}>
        <div className="mb-2">
          <TextFormInput
            control={control}
            name="account_holder_name"
            placeholder="Enter Account Holder Name"
            label="Account Holder Name"
            error={errors.account_holder_name?.message}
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
