'use client'

/**
 * Shop bills on an employee-paid purchase.
 *
 * The buyer comes back from the market with a handful of challans and cash
 * memos, one per shop. Each becomes a card here, and every item row on the
 * purchase points at the card it was bought under. A shop that is not in the
 * vendor list is added inline, from the name alone — a purchase form is no
 * place to be asked for a bank routing number.
 */

import { useMemo, useState } from 'react'
import { Card, Col, Form, Row } from 'react-bootstrap'

import Button from '@/components/ui/AppButton'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatAmount } from '@/utils/numberFormatter'
import { showToast } from '@/utils/toast'

import { purchaseOrderApi } from '../utils/purchaseOrderApi'

let refCounter = 0
export const newShopBill = () => ({
  ref: `shop-${++refCounter}`,
  supplier_id: '',
  supplier_name: '',
  challan_no: '',
  invoice_no: '',
  challan_date: '',
})

/** The label a shop bill is known by everywhere else in the form. */
export const shopBillLabel = (bill) => {
  if (!bill) return ''
  const document = (bill.challan_no || '').trim() || (bill.invoice_no || '').trim()
  const shop = bill.supplier_name || 'Shop not chosen'
  return document ? `${shop} — ${document}` : shop
}

/**
 * What is wrong with these shop bills, as a list of sentences.
 * Empty means the set is ready to submit.
 */
export const validateShopBills = (bills) => {
  const problems = []
  const seen = new Map()
  bills.forEach((bill, index) => {
    const position = index + 1
    if (!bill.supplier_id) {
      problems.push(`Shop bill ${position}: choose the shop it came from.`)
    }
    const document = (bill.challan_no || '').trim() || (bill.invoice_no || '').trim()
    if (!document) {
      problems.push(`Shop bill ${position}: enter its challan or invoice number.`)
    }
    if (bill.supplier_id && document) {
      const key = `${bill.supplier_id}::${document.toLowerCase()}`
      if (seen.has(key)) {
        problems.push(
          `Shop bill ${position}: ${shopBillLabel(bill)} is already shop bill ${seen.get(key)}.`,
        )
      } else {
        seen.set(key, position)
      }
    }
  })
  return problems
}

/** The `shop_bills` array the create/update endpoint expects. */
export const shopBillsPayload = (bills) =>
  bills.map((bill) => ({
    ref: bill.ref,
    supplier_id: bill.supplier_id,
    challan_no: (bill.challan_no || '').trim() || null,
    invoice_no: (bill.invoice_no || '').trim() || null,
    challan_date: bill.challan_date || null,
  }))

const QuickAddShop = ({ disabled, onAdded, onCancel }) => {
  const [name, setName] = useState('')
  const [contactNo, setContactNo] = useState('')
  const [address, setAddress] = useState('')
  const [saving, setSaving] = useState(false)

  const save = async () => {
    const trimmed = name.trim()
    if (!trimmed) {
      showToast('Enter the shop name.', 'danger')
      return
    }
    setSaving(true)
    try {
      const shop = await purchaseOrderApi.quickCreateLocalShop({
        vendor_name: trimmed,
        contact_no: contactNo.trim() || null,
        address: address.trim() || null,
      })
      // The backend reuses a shop of the same name rather than creating a
      // near-duplicate, and says so — worth telling the user.
      showToast(
        shop?.reused
          ? `${shop.vendor_name || trimmed} is already on the list — using it.`
          : `${shop?.vendor_name || trimmed} added as a local shop.`,
        'success',
      )
      onAdded({
        value: String(shop.id),
        label: shop.vendor_name || shop.supplier_name || trimmed,
      })
      setName('')
      setContactNo('')
      setAddress('')
    } catch (error) {
      showToast(error.message || 'Could not add the shop.', 'danger')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="border rounded p-2 bg-white mt-2">
      <div className="fs-12 fw-semibold text-dark mb-2">Add a local shop</div>
      <Row className="g-2">
        <Col md={5}>
          <Form.Control
            size="sm"
            placeholder="Shop name *"
            value={name}
            onChange={(event) => setName(event.target.value)}
            disabled={disabled || saving}
          />
        </Col>
        <Col md={3}>
          <Form.Control
            size="sm"
            placeholder="Phone"
            value={contactNo}
            onChange={(event) => setContactNo(event.target.value)}
            disabled={disabled || saving}
          />
        </Col>
        <Col md={4}>
          <Form.Control
            size="sm"
            placeholder="Address"
            value={address}
            onChange={(event) => setAddress(event.target.value)}
            disabled={disabled || saving}
          />
        </Col>
      </Row>
      <div className="d-flex justify-content-end gap-2 mt-2">
        <Button variant="outline-secondary" size="sm" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
        <Button variant="primary" size="sm" onClick={save} disabled={disabled || saving}>
          {saving ? 'Adding…' : 'Add shop'}
        </Button>
      </div>
    </div>
  )
}

const ShopBillCard = ({
  bill,
  position,
  shopOptions,
  shopDropdown,
  itemCount,
  subtotal,
  currencySymbol,
  disabled,
  canRemove,
  onChange,
  onRemove,
  onShopCreated,
}) => {
  const [addingShop, setAddingShop] = useState(false)

  return (
    <Card className="mb-2 border">
      <Card.Header className="bg-light-subtle py-2">
        <div className="d-flex justify-content-between align-items-center mb-2">
          <span className="fs-13 fw-semibold text-dark d-flex align-items-center gap-1">
            <IconifyIcon icon="solar:shop-2-broken" className="text-primary" />
            Shop bill {position}
          </span>
          {canRemove && (
            <Button
              variant="soft-danger"
              size="sm"
              onClick={onRemove}
              disabled={disabled}
              title={
                itemCount > 0
                  ? 'Move its items to another shop bill first'
                  : 'Remove this shop bill'
              }
            >
              <IconifyIcon icon="solar:trash-bin-trash-broken" />
            </Button>
          )}
        </div>
        <Row className="g-2">
          <Col lg={4}>
            <UniversalSearchableDropdown
              {...shopDropdown}
              options={shopOptions}
              value={bill.supplier_id}
              initialLabel={bill.supplier_name || null}
              label="Shop"
              onChange={(event, selectedOption) => {
                const value = event.target.value
                const matched = selectedOption || shopOptions.find((option) => option.value === String(value))
                onChange({ supplier_id: value, supplier_name: matched?.label || '' })
              }}
              placeholder="Select or add a shop..."
              showIcon={false}
              required
              disabled={disabled}
              truncateLength={24}
            />
            {!addingShop ? (
              <button
                type="button"
                className="btn btn-link p-0 text-primary fs-11"
                onClick={() => setAddingShop(true)}
                disabled={disabled}
              >
                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                Shop not listed? Add it
              </button>
            ) : (
              <QuickAddShop
                disabled={disabled}
                onCancel={() => setAddingShop(false)}
                onAdded={(option) => {
                  onShopCreated(option)
                  onChange({ supplier_id: option.value, supplier_name: option.label })
                  setAddingShop(false)
                }}
              />
            )}
          </Col>
          <Col lg={3}>
            <Form.Group>
              <Form.Label className="fw-semibold">Challan No</Form.Label>
              <Form.Control
                type="text"
                placeholder="e.g. 114"
                value={bill.challan_no}
                onChange={(event) => onChange({ challan_no: event.target.value })}
                disabled={disabled}
              />
            </Form.Group>
          </Col>
          <Col lg={3}>
            <Form.Group>
              <Form.Label className="fw-semibold">Invoice / Memo No</Form.Label>
              <Form.Control
                type="text"
                placeholder="If there is no challan"
                value={bill.invoice_no}
                onChange={(event) => onChange({ invoice_no: event.target.value })}
                disabled={disabled}
              />
            </Form.Group>
          </Col>
          <Col lg={2}>
            <Form.Group>
              <Form.Label className="fw-semibold">Date</Form.Label>
              <UniversalDatePicker
                type="date"
                value={bill.challan_date}
                onChange={(event) => onChange({ challan_date: event.target.value })}
                disabled={disabled}
              />
            </Form.Group>
          </Col>
        </Row>
        <div className="d-flex justify-content-between align-items-center mt-2 fs-12">
          <span className="text-muted">
            {itemCount === 0
              ? 'No items on this bill yet — pick it in the Shop bill column below.'
              : `${itemCount} item${itemCount === 1 ? '' : 's'}`}
          </span>
          <span className="fw-semibold text-dark">
            {currencySymbol} {formatAmount(subtotal)}
          </span>
        </div>
      </Card.Header>
    </Card>
  )
}

const ShopBillsEditor = ({
  bills = [],
  onChange = () => {},
  shopOptions = [],
  shopDropdown = {},
  onShopCreated = () => {},
  lineItems = [],
  currencySymbol = '',
  lineSubtotal = () => 0,
  disabled = false,
}) => {
  const counts = useMemo(() => {
    const out = {}
    lineItems.forEach((line) => {
      if (!line?.shop_bill_ref) return
      out[line.shop_bill_ref] = (out[line.shop_bill_ref] || 0) + 1
    })
    return out
  }, [lineItems])

  const subtotals = useMemo(() => {
    const out = {}
    lineItems.forEach((line) => {
      if (!line?.shop_bill_ref) return
      out[line.shop_bill_ref] = (out[line.shop_bill_ref] || 0) + Number(lineSubtotal(line) || 0)
    })
    return out
  }, [lineItems, lineSubtotal])

  const update = (ref, patch) => {
    onChange(bills.map((bill) => (bill.ref === ref ? { ...bill, ...patch } : bill)))
  }

  const remove = (ref) => {
    if (counts[ref]) {
      showToast(
        'This shop bill still has items on it. Move them to another bill first.',
        'danger',
      )
      return
    }
    onChange(bills.filter((bill) => bill.ref !== ref))
  }

  return (
    <div>
      {bills.map((bill, index) => (
        <ShopBillCard
          key={bill.ref}
          bill={bill}
          position={index + 1}
          shopOptions={shopOptions}
          shopDropdown={shopDropdown}
          itemCount={counts[bill.ref] || 0}
          subtotal={subtotals[bill.ref] || 0}
          currencySymbol={currencySymbol}
          disabled={disabled}
          canRemove={bills.length > 1}
          onChange={(patch) => update(bill.ref, patch)}
          onRemove={() => remove(bill.ref)}
          onShopCreated={onShopCreated}
        />
      ))}
      <Button
        variant="soft-primary"
        size="sm"
        onClick={() => onChange([...bills, newShopBill()])}
        disabled={disabled}
      >
        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
        Add another shop
      </Button>
    </div>
  )
}

export default ShopBillsEditor
