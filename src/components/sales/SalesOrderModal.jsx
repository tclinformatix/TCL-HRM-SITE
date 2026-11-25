'use client'

import { Form } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import SalesDocumentModal, { Field } from './SalesDocumentModal'
import { salesOrderApi } from './salesApi'
import { ORDER_TYPES, priceKindForOrder } from './salesHelpers'

const FULFILMENTS = [{ value: 'STOCK', label: 'From stock' }, { value: 'MAKE_TO_ORDER', label: 'Make to order' }]

/**
 * Create / edit / amend a sales order. On an open order the server treats a save as an amendment:
 * a lower value applies at once, a higher one goes back to the approvers.
 */
const SalesOrderModal = ({ show, onHide, companyId, orderId, initialType = 'STANDARD', amend = false, onSaved }) => {
  const warehouseOptions = (lookups) => (lookups.warehouses || []).map((w) => ({ value: String(w.id), label: `${w.name} (${w.code})` }))

  return (
    <SalesDocumentModal
      show={show} onHide={onHide} companyId={companyId} api={salesOrderApi} documentId={orderId} onSaved={onSaved}
      kind={(form) => priceKindForOrder(form.order_type)}
      title={amend ? 'Amend Sales Order' : orderId ? 'Edit Sales Order' : 'New Sales Order'}
      submitLabel={amend ? 'Save Amendment' : orderId ? 'Save Changes' : 'Create Sales Order'}
      lockCustomer={amend}
      extraFields={[
        { key: 'order_type', initial: initialType }, { key: 'warehouse' }, { key: 'requested_date' },
        { key: 'valid_until' }, { key: 'advance_percent', initial: '0' },
      ]}
      lineExtras={['warehouse', 'fulfilment']}
      validate={(form) => {
        if (form.order_type === 'INTERNAL_PROJECT' && !form.project) return 'An own-project supply order needs the project.'
        if (form.order_type === 'BLANKET' && !form.valid_until) return 'A blanket order needs the last date for call-offs.'
        return null
      }}
      renderExtra={({ form, set, lookups }) => {
        return (
          <>
            <Field label="Order Type" required>
              <UniversalSearchableDropdown options={ORDER_TYPES} value={form.order_type || 'STANDARD'} showIcon={false} disabled={amend}
                onChange={(e) => set('order_type', e.target.value)} />
            </Field>
            {form.order_type !== 'SERVICE' && (
              <Field label="Ship From Warehouse" hint="Default for the lines; stock is reserved here on approval.">
                <UniversalSearchableDropdown options={warehouseOptions(lookups)} value={form.warehouse ? String(form.warehouse) : ''}
                  onChange={(e) => set('warehouse', e.target.value)} placeholder="Choose warehouse" showIcon={false} />
              </Field>
            )}
            <Field label="Requested Delivery">
              <Form.Control size="sm" type="date" value={form.requested_date || ''} onChange={(e) => set('requested_date', e.target.value)} />
            </Field>
            {form.order_type === 'BLANKET' && (
              <Field label="Call-offs Until" required>
                <Form.Control size="sm" type="date" value={form.valid_until || ''} onChange={(e) => set('valid_until', e.target.value)} />
              </Field>
            )}
            {form.order_type !== 'INTERNAL_PROJECT' && (
              <Field label="Advance %" hint="Asked for on the proforma.">
                <Form.Control size="sm" type="number" min="0" max="100" step="0.01" value={form.advance_percent ?? ''} onChange={(e) => set('advance_percent', e.target.value)} />
              </Field>
            )}
          </>
        )
      }}
      extraColumns={(lookups, form) => (form.order_type === 'SERVICE' ? [] : [
        {
 key: 'warehouse',
header: 'Warehouse',
width: 160,
render: (row, patch) => (
          <UniversalSearchableDropdown options={warehouseOptions(lookups)} value={row.warehouse ? String(row.warehouse) : ''}
            onChange={(e) => patch({ warehouse: e.target.value })} placeholder="Order default" showIcon={false} />
        ) 
},
        {
 key: 'fulfilment',
header: 'Fulfil',
width: 140,
render: (row, patch) => (
          <UniversalSearchableDropdown options={FULFILMENTS} value={row.fulfilment || 'STOCK'} onChange={(e) => patch({ fulfilment: e.target.value })} showIcon={false} isClearable={false} />
        ) 
},
      ])}
    />
  )
}

export default SalesOrderModal
