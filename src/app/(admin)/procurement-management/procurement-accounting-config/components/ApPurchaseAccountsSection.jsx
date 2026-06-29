import React from 'react'
import { Col, Form } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'

const ApPurchaseAccountsSection = ({
  isEditing,
  formData,
  config,
  accountOptions,
  onFormChange,
}) => {
  return (
    <>
      <Col md={12}>
        <div className="d-flex align-items-center gap-2 border-bottom pb-2 mb-3">
          <IconifyIcon icon="solar:bill-list-broken" className="text-primary fs-20" />
          <h6 className="text-primary mb-0 fw-bold">AP & Purchase Accounts</h6>
        </div>
      </Col>

      <Col md={6}>
        <Form.Group>
          <Form.Label className="text-muted fs-12 mb-1">
            Default AP Account <span className="text-danger">*</span>
          </Form.Label>
          {isEditing ? (
            <UniversalSearchableDropdown
              options={accountOptions}
              value={formData.default_ap_account}
              onChange={(e) => onFormChange('default_ap_account', e.target.value)}
              placeholder="Select AP Account"
              showIcon={false}
              required
            />
          ) : (
            <div className="fw-semibold text-dark fs-13 py-1">
              {config?.default_ap_account_code ? `${config.default_ap_account_code} - ${config.default_ap_account_name}` : '—'}
            </div>
          )}
        </Form.Group>
      </Col>

      <Col md={6}>
        <Form.Group>
          <Form.Label className="text-muted fs-12 mb-1">
            Purchase Returns Account <span className="text-danger">*</span>
          </Form.Label>
          {isEditing ? (
            <UniversalSearchableDropdown
              options={accountOptions}
              value={formData.purchase_returns_account}
              onChange={(e) => onFormChange('purchase_returns_account', e.target.value)}
              placeholder="Select Purchase Returns Account"
              showIcon={false}
              required
            />
          ) : (
            <div className="fw-semibold text-dark fs-13 py-1">
              {config?.purchase_returns_account_code ? `${config.purchase_returns_account_code} - ${config.purchase_returns_account_name}` : '—'}
            </div>
          )}
        </Form.Group>
      </Col>

      <Col md={6}>
        <Form.Group>
          <Form.Label className="text-muted fs-12 mb-1">
            Rejected Goods Loss Account <span className="text-danger">*</span>
          </Form.Label>
          {isEditing ? (
            <UniversalSearchableDropdown
              options={accountOptions}
              value={formData.rejected_goods_loss_account}
              onChange={(e) => onFormChange('rejected_goods_loss_account', e.target.value)}
              placeholder="Select Rejected Goods Loss Account"
              showIcon={false}
              required
            />
          ) : (
            <div className="fw-semibold text-dark fs-13 py-1">
              {config?.rejected_goods_loss_account_code ? `${config.rejected_goods_loss_account_code} - ${config.rejected_goods_loss_account_name}` : '—'}
            </div>
          )}
        </Form.Group>
      </Col>

      <Col md={6}>
        <Form.Group>
          <Form.Label className="text-muted fs-12 mb-1">
            GRNI AP Account <span className="text-danger">*</span>
          </Form.Label>
          {isEditing ? (
            <UniversalSearchableDropdown
              options={accountOptions}
              value={formData.grni_ap_account}
              onChange={(e) => onFormChange('grni_ap_account', e.target.value)}
              placeholder="Select GRNI AP Account"
              showIcon={false}
              required
            />
          ) : (
            <div className="fw-semibold text-dark fs-13 py-1">
              {config?.grni_ap_account_code ? `${config.grni_ap_account_code} - ${config.grni_ap_account_name}` : '—'}
            </div>
          )}
        </Form.Group>
      </Col>

      <Col md={6}>
        <Form.Group>
          <Form.Label className="text-muted fs-12 mb-1">
            Purchase Price Variance Account <span className="text-danger">*</span>
          </Form.Label>
          {isEditing ? (
            <UniversalSearchableDropdown
              options={accountOptions}
              value={formData.purchase_price_variance_account}
              onChange={(e) => onFormChange('purchase_price_variance_account', e.target.value)}
              placeholder="Select Purchase Price Variance Account"
              showIcon={false}
              required
            />
          ) : (
            <div className="fw-semibold text-dark fs-13 py-1">
              {config?.purchase_price_variance_account_code ? `${config.purchase_price_variance_account_code} - ${config.purchase_price_variance_account_name}` : '—'}
            </div>
          )}
        </Form.Group>
      </Col>

      <Col md={6}>
        <Form.Group>
          <Form.Label className="text-muted fs-12 mb-1">
            Landed Cost Clearing Account <span className="text-danger">*</span>
          </Form.Label>
          {isEditing ? (
            <UniversalSearchableDropdown
              options={accountOptions}
              value={formData.landed_cost_clearing_account}
              onChange={(e) => onFormChange('landed_cost_clearing_account', e.target.value)}
              placeholder="Select Landed Cost Clearing Account"
              showIcon={false}
              required
            />
          ) : (
            <div className="fw-semibold text-dark fs-13 py-1">
              {config?.landed_cost_clearing_account_code ? `${config.landed_cost_clearing_account_code} - ${config.landed_cost_clearing_account_name}` : '—'}
            </div>
          )}
        </Form.Group>
      </Col>
    </>
  )
}

export default ApPurchaseAccountsSection
