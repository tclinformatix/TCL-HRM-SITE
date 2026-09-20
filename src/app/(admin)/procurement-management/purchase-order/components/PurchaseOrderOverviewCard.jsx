
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import React from 'react'
import { Card, CardBody, Row, Col, Form } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'

const PurchaseOrderOverviewCard = ({
  record,
  editMode,
  router,
  supplierOptions,
  currencyOptions,
  editSupplierId,
  setEditSupplierId,
  editExpectedDeliveryDate,
  setEditExpectedDeliveryDate,
  editPurchaseCurrencyId,
  setEditPurchaseCurrencyId,
  editExchangeCurrencyId,
  setEditExchangeCurrencyId,
  editExchangeRate,
  setEditExchangeRate,
  editVatPercentage,
  setEditVatPercentage,
  editAitPercentage,
  setEditAitPercentage,
  editDiscountAmount,
  setEditDiscountAmount,
  editOthersParticulars,
  setEditOthersParticulars,
  editOthersAmount,
  setEditOthersAmount,
  editDeliveryAddress,
  setEditDeliveryAddress,
  editRemarks,
  setEditRemarks,
}) => {
  const formatCurrency = (value) => {
    if (!record?.purchase_currency_symbol) return String(Number(value || 0).toFixed(2))
    return `${record.purchase_currency_symbol} ${Number(value || 0).toFixed(2)}`
  }

  return (
    <Card className="border shadow-none h-100">
      <CardBody className="p-4">
        <h5 className="card-title text-dark mb-4 fw-semibold d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:info-circle-broken" className="text-primary fs-20" />
          Overview
        </h5>

        {editMode ? (
          <Row className="gy-3">
            {/* Fixed Metadata */}
            <Col sm={6}>
              <Form.Group>
                <Form.Label className="fw-semibold text-muted small">PO Number</Form.Label>
                <Form.Control
                  type="text"
                  value={record.po_no || ''}
                  disabled
                />
              </Form.Group>
            </Col>

            <Col sm={6}>
              <Form.Group>
                <Form.Label className="fw-semibold text-muted small">Source Requisition</Form.Label>
                <Form.Control
                  type="text"
                  value={record.requisition_no || '—'}
                  disabled
                />
              </Form.Group>
            </Col>

            <Col sm={6}>
              <Form.Group>
                <Form.Label className="fw-semibold text-muted small">Purchaser</Form.Label>
                <Form.Control
                  type="text"
                  value={record.purchaser_name || ''}
                  disabled
                />
              </Form.Group>
            </Col>

            <Col sm={6}>
              <Form.Group>
                <Form.Label className="fw-semibold text-muted small">Created By</Form.Label>
                <Form.Control
                  type="text"
                  value={`${record.created_by_name || ''} (${record.created_by || ''})`}
                  disabled
                />
              </Form.Group>
            </Col>

            <Col sm={6}>
              <Form.Group>
                <Form.Label className="fw-semibold text-muted small">Created At</Form.Label>
                <Form.Control
                  type="text"
                  value={record.created_at ? new Date(record.created_at).toLocaleString('en-GB') : ''}
                  disabled
                />
              </Form.Group>
            </Col>

            <Col sm={6}>
              <Form.Group>
                <Form.Label className="fw-semibold text-muted small">Delivery Contact Person</Form.Label>
                <Form.Control
                  type="text"
                  value={
                    record.delivery_contact_person_name
                      ? `${record.delivery_contact_person_name} (${record.delivery_contact_person_contact_no || ''})`
                      : '—'
                  }
                  disabled
                />
              </Form.Group>
            </Col>

            {/* Separator */}
            <Col xs={12}>
              <hr className="my-2" />
              <h6 className="text-primary fw-semibold mb-0">Updatable Details</h6>
            </Col>

            {/* Updatable Fields */}
            <Col sm={6}>
              <Form.Group>
                <UniversalSearchableDropdown
                  options={supplierOptions}
                  value={editSupplierId}
                  label="Supplier"
                  onChange={(e) => setEditSupplierId(e.target.value)}
                  placeholder="Select Supplier..."
                  showIcon={false}
                />
              </Form.Group>
            </Col>

            <Col sm={6}>
              <Form.Group>
                <Form.Label className="fw-semibold small">Expected Delivery Date <span className="text-danger">*</span></Form.Label>
                <UniversalDatePicker
                  type="date"
                  value={editExpectedDeliveryDate}
                  onChange={(e) => setEditExpectedDeliveryDate(e.target.value)}
                  required
                  min={new Date().toISOString().split('T')[0]}
                />
              </Form.Group>
            </Col>

            <Col sm={6}>
              <Form.Group>
                <UniversalSearchableDropdown
                  options={currencyOptions}
                  value={editPurchaseCurrencyId}
                  label="Purchase Currency"
                  onChange={(e) => setEditPurchaseCurrencyId(e.target.value)}
                  placeholder="Select Currency..."
                  showIcon={false}
                />
              </Form.Group>
            </Col>

            <Col sm={6}>
              <Form.Group>
                <UniversalSearchableDropdown
                  options={currencyOptions}
                  value={editExchangeCurrencyId}
                  label="Exchange Currency"
                  onChange={(e) => setEditExchangeCurrencyId(e.target.value)}
                  placeholder="Select Currency..."
                  showIcon={false}
                />
              </Form.Group>
            </Col>

            <Col sm={6}>
              <Form.Group>
                <Form.Label className="fw-semibold small">Exchange Rate</Form.Label>
                <Form.Control
                  type="number"
                  step="0.000001"
                  value={editExchangeRate}
                  onChange={(e) => setEditExchangeRate(e.target.value)}
                  placeholder="1.000000"
                />
              </Form.Group>
            </Col>

            <Col sm={6}>
              <Form.Group>
                <Form.Label className="fw-semibold small">VAT %</Form.Label>
                <Form.Control
                  type="number"
                  step="0.001"
                  value={editVatPercentage}
                  onChange={(e) => setEditVatPercentage(e.target.value)}
                  placeholder="0.000"
                />
              </Form.Group>
            </Col>

            <Col sm={6}>
              <Form.Group>
                <Form.Label className="fw-semibold small">AIT %</Form.Label>
                <Form.Control
                  type="number"
                  step="0.001"
                  value={editAitPercentage}
                  onChange={(e) => setEditAitPercentage(e.target.value)}
                  placeholder="0.000"
                />
              </Form.Group>
            </Col>

            <Col sm={6}>
              <Form.Group>
                <Form.Label className="fw-semibold small">Discount Amount</Form.Label>
                <Form.Control
                  type="number"
                  step="0.001"
                  value={editDiscountAmount}
                  onChange={(e) => setEditDiscountAmount(e.target.value)}
                  placeholder="0.000"
                />
              </Form.Group>
            </Col>

            <Col sm={6}>
              <Form.Group>
                <Form.Label className="fw-semibold small">Others Description</Form.Label>
                <Form.Control
                  type="text"
                  value={editOthersParticulars}
                  onChange={(e) => setEditOthersParticulars(e.target.value)}
                  placeholder="Additional particulars name..."
                />
              </Form.Group>
            </Col>

            <Col sm={6}>
              <Form.Group>
                <Form.Label className="fw-semibold small">Others Amount</Form.Label>
                <Form.Control
                  type="number"
                  step="0.001"
                  value={editOthersAmount}
                  onChange={(e) => setEditOthersAmount(e.target.value)}
                  placeholder="0.000"
                />
              </Form.Group>
            </Col>

            <Col xs={12}>
              <Form.Group>
                <Form.Label className="fw-semibold small">Delivery Address</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={2}
                  value={editDeliveryAddress}
                  onChange={(e) => setEditDeliveryAddress(e.target.value)}
                  placeholder="Enter delivery address..."
                />
              </Form.Group>
            </Col>

            <Col xs={12}>
              <Form.Group>
                <Form.Label className="fw-semibold small">Remarks</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={3}
                  value={editRemarks}
                  onChange={(e) => setEditRemarks(e.target.value)}
                  placeholder="Enter remarks..."
                />
              </Form.Group>
            </Col>
          </Row>
        ) : (
          <Row className="gy-3">
            <Col sm={6}>
              <span className="text-muted d-block small">PO Number</span>
              <span className="fw-semibold font-monospace">{record.po_no || '—'}</span>
            </Col>

            <Col sm={6}>
              <span className="text-muted d-block small">Supplier</span>
              <span className="text-dark fw-medium">{record.supplier_name || '—'}</span>
            </Col>

            <Col sm={6}>
              <span className="text-muted d-block small">Source Requisition</span>
              {record.requisition_id ? (
                <span
                  className="requisition-no-link text-primary fw-semibold cursor-pointer font-monospace fs-14"
                  onClick={() =>
                    router.push(
                      `/requisition-management/requisition-details/${record.requisition_id}?from=raised`
                    )
                  }
                  title="Click to view Requisition Details"
                >
                  {record.requisition_no || '—'}
                </span>
              ) : (
                <span className="text-dark fw-medium">{record.requisition_no || '—'}</span>
              )}
            </Col>

            <Col sm={6}>
              <span className="text-muted d-block small">Purchaser</span>
              <span className="text-dark fw-medium">{record.purchaser_name || '—'}</span>
            </Col>

            <Col sm={6}>
              <span className="text-muted d-block small">Expected Delivery Date</span>
              <span className="text-dark fw-medium">
                {record.expected_delivery_date
                  ? new Date(record.expected_delivery_date).toLocaleDateString('en-GB')
                  : '—'}
              </span>
            </Col>

            <Col sm={6}>
              <span className="text-muted d-block small">Delivery Contact Person</span>
              <span className="text-dark fw-medium">
                {record.delivery_contact_person_name || '—'}
                {record.delivery_contact_person_contact_no && (
                  <small className="text-muted ms-1">({record.delivery_contact_person_contact_no})</small>
                )}
              </span>
            </Col>

            <Col sm={6}>
              <span className="text-muted d-block small">Created By</span>
              <span className="text-dark fw-medium">
                {record.created_by_name || '—'}
                {record.created_by && <small className="text-muted ms-1">({record.created_by})</small>}
              </span>
            </Col>

            <Col sm={6}>
              <span className="text-muted d-block small">Created At</span>
              <span className="text-dark fw-medium">
                {record.created_at
                  ? new Date(record.created_at).toLocaleString('en-GB')
                  : '—'}
              </span>
            </Col>

            <Col sm={6}>
              <span className="text-muted d-block small">Exchange Rate</span>
              <span className="text-dark fw-medium">{record.exchange_rate || '1.000000'}</span>
            </Col>

            <Col sm={6}>
              <span className="text-muted d-block small">Purchase Currency</span>
              <span className="text-dark fw-medium">{record.purchase_currency_code || '—'}</span>
            </Col>

            <Col sm={6}>
              <span className="text-muted d-block small">Exchange Currency</span>
              <span className="text-dark fw-medium">{record.exchange_currency_code || '—'}</span>
            </Col>

            <Col sm={6}>
              <span className="text-muted d-block small">Default VAT %</span>
              <span className="text-dark fw-medium">
                {record.default_value_added_tax_percentage
                  ? `${Number(record.default_value_added_tax_percentage).toFixed(3)}%`
                  : '0.000%'}
              </span>
            </Col>

            <Col sm={6}>
              <span className="text-muted d-block small">Default AIT %</span>
              <span className="text-dark fw-medium">
                {record.default_advance_income_tax_percentage
                  ? `${Number(record.default_advance_income_tax_percentage).toFixed(3)}%`
                  : '0.000%'}
              </span>
            </Col>

            <Col sm={6}>
              <span className="text-muted d-block small">Line Discounts</span>
              <span className="text-dark fw-medium">
                {record.discount_amount ? formatCurrency(record.discount_amount) : '0.00'}
              </span>
            </Col>

            <Col sm={6}>
              <span className="text-muted d-block small">PO-level Adjustments</span>
              <span className="text-dark fw-medium">
                {(record.adjustments || []).length
                  ? record.adjustments
                    .map((adj) => `${adj.direction === 'DEDUCT' ? '−' : '+'} ${adj.name} ${formatCurrency(adj.amount)}`)
                    .join(', ')
                  : 'None'}
              </span>
            </Col>

            <Col xs={12}>
              <span className="text-muted d-block small mb-1">Delivery Address</span>
              <p className="text-dark fw-medium bg-light p-3 rounded mb-0 mt-1 border text-break">
                {record.delivery_address || <span className="text-muted italic">No delivery address provided.</span>}
              </p>
            </Col>

            <Col xs={12}>
              <span className="text-muted d-block small mb-1">Remarks</span>
              <p className="text-dark fw-medium bg-light p-3 rounded mb-0 mt-1 border text-break">
                {record.remarks || <span className="text-muted italic">No remarks provided.</span>}
              </p>
            </Col>
          </Row>
        )}
      </CardBody>
    </Card>
  )
}

export default PurchaseOrderOverviewCard
