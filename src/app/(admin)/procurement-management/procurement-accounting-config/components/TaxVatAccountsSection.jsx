import React from 'react'
import { Col, Form } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { savedLabel } from '../utils/savedLabel'

const TaxVatAccountsSection = ({
  isEditing,
  formData,
  config,
  accountOptions,
  accountDropdown = {},
  onFormChange,
}) => {
  return (
    <>
      <Col md={12} className="mt-4">
        <div className="d-flex align-items-center gap-2 border-bottom pb-2 mb-3">
          <IconifyIcon icon="solar:percent-broken" className="text-primary fs-20" />
          <h6 className="text-primary mb-0 fw-bold">Tax & VAT Accounts</h6>
        </div>
      </Col>

      <Col md={6}>
        <Form.Group>
          <Form.Label className="text-muted fs-12 mb-1">
            Input VAT Account <span className="text-danger">*</span>
          </Form.Label>
          {isEditing ? (
            <UniversalSearchableDropdown
              {...accountDropdown}
              options={accountOptions}
              value={formData.input_vat_account}
              initialLabel={savedLabel(config, formData, 'input_vat_account')}
              onChange={(e) => onFormChange('input_vat_account', e.target.value)}
              placeholder="Select Input VAT Account"
              showIcon={false}
              required
            />
          ) : (
            <div className="fw-semibold text-dark fs-13 py-1">
              {config?.input_vat_account_code ? `${config.input_vat_account_code} - ${config.input_vat_account_name}` : '—'}
            </div>
          )}
        </Form.Group>
      </Col>

      <Col md={6}>
        <Form.Group>
          <Form.Label className="text-muted fs-12 mb-1">
            AIT Payable Account <span className="text-danger">*</span>
          </Form.Label>
          {isEditing ? (
            <UniversalSearchableDropdown
              {...accountDropdown}
              options={accountOptions}
              value={formData.ait_payable_account}
              initialLabel={savedLabel(config, formData, 'ait_payable_account')}
              onChange={(e) => onFormChange('ait_payable_account', e.target.value)}
              placeholder="Select AIT Payable Account"
              showIcon={false}
              required
            />
          ) : (
            <div className="fw-semibold text-dark fs-13 py-1">
              {config?.ait_payable_account_code ? `${config.ait_payable_account_code} - ${config.ait_payable_account_name}` : '—'}
            </div>
          )}
        </Form.Group>
      </Col>
    </>
  )
}

export default TaxVatAccountsSection
