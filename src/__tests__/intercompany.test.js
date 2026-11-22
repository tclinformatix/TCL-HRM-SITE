import { describe, expect, it } from 'vitest'
import {
  EMPTY_RELATION, flowRows, missingRelationFields, otherSide, relationForm, relationPayload,
} from '@/components/sales/intercompanyHelpers'
import { MENU_ITEMS } from '@/assets/data/menu-items'

const LINK = {
  id: 'L1',
sales_order: 'SO1',
order_no: 'SEL-SO-1',
order_status: 'APPROVED',
purchase_order: 'PO1',
  po_no: 'BUY-PO-1',
po_status: 'APPROVED',
  deliveries: [{
 id: 'D1',
delivery: 'DL1',
delivery_no: 'SEL-DN-1',
delivery_status: 'DISPATCHED',
grn: null,
    grn_no: 'BUY-GRN-1',
grn_status: null,
status: 'CANCELLED',
message: 'Seller delivery reversed' 
}],
  invoices: [{
 id: 'I1',
invoice: 'IN1',
invoice_no: 'SEL-INV-1',
invoice_status: 'POSTED',
vendor_bill: null,
    bill_no: '',
bill_status: null,
status: 'AWAITING_GRN',
message: '' 
}],
}

describe('inter-company helpers', () => {
  it('points each summary at the other side', () => {
    expect(otherSide(null)).toBeNull()
    expect(otherSide({ kind: 'unknown' })).toBeNull()
    expect(otherSide({ kind: 'purchase_order', id: 'P', number: 'BUY-PO-1', seller: 'S', buyer: 'B' }))
      .toEqual({ label: 'Buyer Purchase Order', href: '/procurement-management/purchase-order/P', number: 'BUY-PO-1', company: 'B' })
    expect(otherSide({ kind: 'sales_order', id: 'O', number: 'SEL-SO-1', seller: 'S', buyer: 'B' }).company).toBe('S')
    const waiting = otherSide({ kind: 'vendor_bill', id: null, number: '', link_status: 'AWAITING_GRN', buyer: 'B' })
    expect(waiting.href).toBeNull()
    expect(waiting.number).toBe('Waiting for the buyer receipt')
    expect(otherSide({ kind: 'grn', id: 'G', number: 'BUY-GRN-1' }).href).toBe('/inventory-management/manage-meterials-received/G')
  })

  it('round-trips the relation form and lists what is missing', () => {
    expect(relationForm(null)).toEqual(EMPTY_RELATION)
    const form = relationForm({
 company: 1,
buyer_company: 2,
seller_customer: 'c',
due_from_account: 'a',
ic_revenue_account: null,
      buyer_vendor: 'v',
due_to_account: 't',
receiving_warehouse: 9,
buyer_agent: 'E1',
notes: null,
is_active: false 
})
    expect(form.company).toBe('1')
    expect(form.ic_revenue_account).toBe('')
    expect(form.is_active).toBe(false)
    expect(missingRelationFields(form)).toEqual([])
    const payload = relationPayload(form)
    expect(payload.ic_revenue_account).toBeNull()
    expect(payload.receiving_warehouse).toBe('9')
    expect(payload.notes).toBe('')
    expect(missingRelationFields(EMPTY_RELATION)).toContain('Due-to account')
    expect(missingRelationFields(EMPTY_RELATION)).toHaveLength(8)
  })

  it('flattens order links into seller → buyer rows', () => {
    const rows = flowRows([LINK])
    expect(rows.map((r) => r.step)).toEqual(['Order', 'Delivery', 'Invoice'])
    expect(rows[0].buyer_href).toBe('/procurement-management/purchase-order/PO1')
    expect(rows[1].buyer_href).toBeNull()
    expect(rows[1].status).toBe('CANCELLED')
    expect(rows[2].buyer_no).toBe('—')
    expect(rows[2].seller_href).toBe('/sales-management/sales-invoices/IN1')
    expect(flowRows()).toEqual([])
  })

  it('adds the return leg: buyer debit note → seller return, then its credit note', () => {
    const returns = [
      {
 id: 'R1',
reason_type: 'RETURN',
debit_note: 'DN1',
debit_note_no: 'BUY-DN-1',
debit_note_status: 'POSTED',
        sales_return: 'SR1',
return_no: 'SEL-SR-1',
return_status: 'DRAFT',
credit_note: null,
note_no: '',
        status: 'MIRRORED',
message: '' 
},
      {
 id: 'R2',
reason_type: 'RETURN',
debit_note: 'DN2',
debit_note_no: 'BUY-DN-2',
debit_note_status: 'POSTED',
        sales_return: 'SR2',
return_no: 'SEL-SR-2',
return_status: 'RECEIVED',
credit_note: 'CN2',
note_no: 'SEL-CN-2',
        note_status: 'POSTED',
status: 'CREDITED',
message: '' 
},
      {
 id: 'R3',
reason_type: 'PRICE_ADJUSTMENT',
debit_note: 'DN3',
debit_note_no: 'BUY-DN-3',
debit_note_status: 'POSTED',
        sales_return: null,
return_no: '',
credit_note: null,
note_no: '',
status: 'EXCEPTION',
message: 'Not mirrored' 
},
    ]
    const rows = flowRows([{ ...LINK, returns }]).filter((r) => r.key.startsWith('r-'))
    expect(rows.map((r) => r.step)).toEqual(['Return', 'Return', 'Price claim'])
    expect(rows[0].seller_href).toBe('/sales-management/sales-returns/SR1')
    expect(rows[0].buyer_href).toBe('/inventory-management/debit-note/DN1')
    expect([rows[1].seller_no, rows[1].seller_status]).toEqual(['SEL-CN-2', 'POSTED'])
    expect(rows[1].seller_href).toBe('/sales-management/credit-notes/CN2')
    expect([rows[2].seller_no, rows[2].seller_href, rows[2].status]).toEqual(['—', null, 'EXCEPTION'])
  })

  it('names the company that holds each return-leg document', () => {
    const base = { seller: 'S', buyer: 'B', id: 'X', number: 'N' }
    expect(otherSide({ ...base, kind: 'debit_note' })).toMatchObject({ company: 'B', href: '/inventory-management/debit-note/X' })
    expect(otherSide({ ...base, kind: 'sales_return' })).toMatchObject({ company: 'S', label: 'Seller Sales Return' })
    expect(otherSide({ ...base, kind: 'credit_note' }).href).toBe('/sales-management/credit-notes/X')
  })

  it('has a sales menu entry keyed intercompany', () => {
    const sales = MENU_ITEMS.find((m) => m.key === 'sales-management')
    expect(sales.children.find((c) => c.key === 'intercompany').url).toBe('/sales-management/intercompany')
  })
})
