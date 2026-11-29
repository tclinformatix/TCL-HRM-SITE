import React from 'react'
import { Col, Form } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { savedLabel } from '../utils/savedLabel'

const ApPurchaseAccountsSection = ({
  isEditing,
  formData,
  config,
  accountOptions,
  accountDropdown = {},
  onFormChange,
}) => {
  return (
    <>
      <Col md={12}>
        <div className="d-flex align-items-center gap-2 border-bottom pb-2 mb-3">
          <IconifyIcon icon="solar:bill-list-broken" className="text-primary fs-20" />
          <h6 className="text-primary mb-0 fw-bold">AP & Purchase Accounts</h6>
        </div>
        <div className="alert alert-info py-2 px-3 fs-12 mb-3" role="note">
          <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
          Two-account GR/IR flow: <strong>GRN</strong> credits the <strong>GR-IR Clearing</strong> →
          <strong> Vendor Bill</strong> moves it from clearing to <strong>Accounts Payable</strong> →
          <strong> Payment</strong> debits <strong>Accounts Payable</strong>. Pick the two accounts below
          by their <em>role</em>, not just their name.
        </div>
      </Col>

      <Col md={6}>
        <Form.Group>
          <Form.Label className="text-muted fs-12 mb-1">
            GR-IR Clearing (Goods Received, Not Invoiced) <span className="text-danger">*</span>
          </Form.Label>
          {isEditing ? (
            <UniversalSearchableDropdown
              {...accountDropdown}
              options={accountOptions}
              value={formData.default_ap_account}
              initialLabel={savedLabel(config, formData, 'default_ap_account')}
              onChange={(e) => onFormChange('default_ap_account', e.target.value)}
              placeholder="Select GR-IR Clearing Account"
              showIcon={false}
              required
            />
          ) : (
            <div className="fw-semibold text-dark fs-13 py-1">
              {config?.default_ap_account_code ? `${config.default_ap_account_code} - ${config.default_ap_account_name}` : '—'}
            </div>
          )}
          <Form.Text className="text-muted fs-11">
            Credited when a GRN is approved and cleared when the Vendor Bill is posted — NOT your real Accounts Payable.
          </Form.Text>
        </Form.Group>
      </Col>

      <Col md={6}>
        <Form.Group>
          <Form.Label className="text-muted fs-12 mb-1">
            Purchase Returns Account <span className="text-muted fw-normal">(not used)</span>
          </Form.Label>
          {isEditing ? (
            <UniversalSearchableDropdown
              {...accountDropdown}
              options={accountOptions}
              value={formData.purchase_returns_account}
              initialLabel={savedLabel(config, formData, 'purchase_returns_account')}
              onChange={(e) => onFormChange('purchase_returns_account', e.target.value)}
              placeholder="Not needed"
              showIcon={false}
            />
          ) : (
            <div className="fw-semibold text-dark fs-13 py-1">
              {config?.purchase_returns_account_code ? `${config.purchase_returns_account_code} - ${config.purchase_returns_account_name}` : '—'}
            </div>
          )}
          <Form.Text className="text-muted fs-11">
            Supplier returns credit each item category&apos;s inventory account, so the ledger always matches the
            stock that left. This account is ignored and can be cleared.
          </Form.Text>
        </Form.Group>
      </Col>

      <Col md={6}>
        <Form.Group>
          <Form.Label className="text-muted fs-12 mb-1">
            Rejected Goods Loss Account <span className="text-danger">*</span>
          </Form.Label>
          {isEditing ? (
            <UniversalSearchableDropdown
              {...accountDropdown}
              options={accountOptions}
              value={formData.rejected_goods_loss_account}
              initialLabel={savedLabel(config, formData, 'rejected_goods_loss_account')}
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
            Accounts Payable (real AP) <span className="text-danger">*</span>
          </Form.Label>
          {isEditing ? (
            <UniversalSearchableDropdown
              {...accountDropdown}
              options={accountOptions}
              value={formData.grni_ap_account}
              initialLabel={savedLabel(config, formData, 'grni_ap_account')}
              onChange={(e) => onFormChange('grni_ap_account', e.target.value)}
              placeholder="Select Accounts Payable Account"
              showIcon={false}
              required
            />
          ) : (
            <div className="fw-semibold text-dark fs-13 py-1">
              {config?.grni_ap_account_code ? `${config.grni_ap_account_code} - ${config.grni_ap_account_name}` : '—'}
            </div>
          )}
          <Form.Text className="text-muted fs-11">
            Credited when a Vendor Bill is posted and debited when you pay the supplier — the true supplier payable.
          </Form.Text>
        </Form.Group>
      </Col>

      <Col md={6}>
        <Form.Group>
          <Form.Label className="text-muted fs-12 mb-1">
            Purchase Price Variance Account <span className="text-danger">*</span>
          </Form.Label>
          {isEditing ? (
            <UniversalSearchableDropdown
              {...accountDropdown}
              options={accountOptions}
              value={formData.purchase_price_variance_account}
              initialLabel={savedLabel(config, formData, 'purchase_price_variance_account')}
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
            Employee Purchase Account
          </Form.Label>
          {isEditing ? (
            <UniversalSearchableDropdown
              {...accountDropdown}
              options={accountOptions}
              value={formData.employee_purchase_account}
              initialLabel={savedLabel(config, formData, 'employee_purchase_account')}
              onChange={(e) => onFormChange('employee_purchase_account', e.target.value)}
              placeholder="Select an asset account (optional)"
              showIcon={false}
            />
          ) : (
            <div className="fw-semibold text-dark fs-13 py-1">
              {config?.employee_purchase_account_code ? `${config.employee_purchase_account_code} - ${config.employee_purchase_account_name}` : '—'}
            </div>
          )}
          {config?.employee_purchase_account_subledger_ready === true && (
            <div className="text-success fs-11 mt-1">
              <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
              EMPLOYEE sub-ledger policy active
              {config.employee_purchase_account_subledger_strictness
                ? ` (${config.employee_purchase_account_subledger_strictness.toLowerCase()})`
                : ''}{' '}
              — employee-settled purchases can post.
            </div>
          )}
          {config?.employee_purchase_account_subledger_ready === false && (
            <div className="text-danger fs-11 mt-1">
              <IconifyIcon icon="solar:danger-triangle-broken" className="me-1" />
              This account has no active EMPLOYEE sub-ledger policy, so employee-settled receipts
              cannot be approved. Add one under Accounting Configuration &rsaquo; Sub-ledger
              Policies (allow Employee, strictness Required).
            </div>
          )}
          <Form.Text className="text-muted fs-11">
            The running balance the company settles with an employee who buys for cash at local
            shops: an advance debits it, the receipt credits it, a reimbursement debits it again.
            It <b>must carry an EMPLOYEE sub-ledger policy</b> — create that first, under
            Accounting Configuration &rsaquo; Sub-ledger Policies, or this account is refused.
            Required only once a Direct Purchase is settled with an employee.
          </Form.Text>
        </Form.Group>
      </Col>

      <Col md={6}>
        <Form.Group>
          <Form.Label className="text-muted fs-12 mb-1">
            PO Charges Not in Item Cost Account
          </Form.Label>
          {isEditing ? (
            <UniversalSearchableDropdown
              {...accountDropdown}
              options={accountOptions}
              value={formData.other_po_charges_account}
              initialLabel={savedLabel(config, formData, 'other_po_charges_account')}
              onChange={(e) => onFormChange('other_po_charges_account', e.target.value)}
              placeholder="Select an expense account (optional)"
              showIcon={false}
            />
          ) : (
            <div className="fw-semibold text-dark fs-13 py-1">
              {config?.other_po_charges_account_code ? `${config.other_po_charges_account_code} - ${config.other_po_charges_account_name}` : '—'}
            </div>
          )}
          <Form.Text className="text-muted fs-11">
            PO adjustments marked &quot;not in item cost&quot; (installation, an admin fee) are debited here — or credited,
            for a deduction — when the supplier&apos;s bill posts. Required only once such an adjustment is billed.
          </Form.Text>
        </Form.Group>
      </Col>

      <Col md={6}>
        <Form.Group>
          <Form.Label className="text-muted fs-12 mb-1">
            Landed Cost Clearing Account <span className="text-danger">*</span>
          </Form.Label>
          {isEditing ? (
            <UniversalSearchableDropdown
              {...accountDropdown}
              options={accountOptions}
              value={formData.landed_cost_clearing_account}
              initialLabel={savedLabel(config, formData, 'landed_cost_clearing_account')}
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
