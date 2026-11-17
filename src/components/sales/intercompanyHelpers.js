/**
 * Inter-company helpers shared by the relation pages and the "other side" field on sales and
 * purchase documents. The backend `intercompany` summary is `{kind, id, number, status,
 * link_status?, message?, seller, buyer}`; `kind` is the document on the other side.
 */

export const RELATION_FIELDS = [
  'company', 'buyer_company', 'seller_customer', 'due_from_account', 'ic_revenue_account', 'price_list',
  'buyer_vendor', 'due_to_account', 'receiving_warehouse', 'buyer_agent',
]

export const EMPTY_RELATION = Object.fromEntries([...RELATION_FIELDS.map((f) => [f, '']), ['notes', ''], ['is_active', true]])

const OTHER_SIDE = {
  purchase_order: { label: 'Buyer Purchase Order', path: (id) => `/procurement-management/purchase-order/${id}` },
  sales_order: { label: 'Inter-company Sales Order', path: (id) => `/sales-management/sales-orders/${id}` },
  grn: { label: 'Buyer Goods Receipt', path: (id) => `/inventory-management/manage-meterials-received/${id}` },
  vendor_bill: { label: 'Buyer Vendor Bill', path: (id) => `/procurement-management/vendor-bill/${id}` },
  debit_note: { label: 'Buyer Debit Note', path: (id) => `/inventory-management/debit-note/${id}` },
  sales_return: { label: 'Seller Sales Return', path: (id) => `/sales-management/sales-returns/${id}` },
  credit_note: { label: 'Seller Credit Note', path: (id) => `/sales-management/credit-notes/${id}` },
}

/** Other-side kinds that live in the selling company. */
const SELLER_KINDS = ['sales_order', 'sales_return', 'credit_note']

/** {label, href, number, company} for the other-side document, or null when there is none. */
export const otherSide = (summary) => {
  if (!summary?.kind) return null
  const side = OTHER_SIDE[summary.kind]
  if (!side) return null
  const company = SELLER_KINDS.includes(summary.kind) ? summary.seller : summary.buyer
  return {
    label: side.label,
    href: summary.id ? side.path(summary.id) : null,
    number: summary.number || (summary.link_status === 'AWAITING_GRN' ? 'Waiting for the buyer receipt' : '—'),
    company,
  }
}

/** The relation form → API payload: blanks become null, ids stay strings. */
export const relationPayload = (form) => {
  const payload = { notes: form.notes || '', is_active: form.is_active !== false }
  RELATION_FIELDS.forEach((f) => { payload[f] = form[f] ? String(form[f]) : null })
  return payload
}

/** A detail record → form state (ids as strings, nulls as ''). */
export const relationForm = (record) => {
  if (!record) return { ...EMPTY_RELATION }
  const form = { ...EMPTY_RELATION, notes: record.notes || '', is_active: record.is_active !== false }
  RELATION_FIELDS.forEach((f) => { form[f] = record[f] != null ? String(record[f]) : '' })
  return form
}

/** Which required fields are still empty (labels, in form order). */
export const missingRelationFields = (form) => [
  ['company', 'Selling company'], ['buyer_company', 'Buying company'], ['seller_customer', 'Seller customer'],
  ['due_from_account', 'Due-from account'], ['buyer_vendor', 'Buyer vendor'], ['due_to_account', 'Due-to account'],
  ['receiving_warehouse', 'Receiving warehouse'], ['buyer_agent', 'Buyer document owner'],
].filter(([f]) => !form[f]).map(([, label]) => label)

/**
 * One row per seller document in the flow, for the relation's Documents tab:
 * order → PO, each delivery → GRN, each invoice → bill, and each buyer debit note → the seller's
 * return / credit note (the seller document is the credit note once there is one).
 */
export const flowRows = (orderLinks = []) => orderLinks.flatMap((link) => [
  {
    key: `o-${link.id}`,
step: 'Order',
seller_no: link.order_no,
seller_status: link.order_status,
    seller_href: `/sales-management/sales-orders/${link.sales_order}`,
    buyer_no: link.po_no,
buyer_status: link.po_status,
    buyer_href: `/procurement-management/purchase-order/${link.purchase_order}`,
status: 'MIRRORED',
message: '',
  },
  ...(link.deliveries || []).map((d) => ({
    key: `d-${d.id}`,
step: 'Delivery',
seller_no: d.delivery_no,
seller_status: d.delivery_status,
    seller_href: `/sales-management/deliveries/${d.delivery}`,
    buyer_no: d.grn_no,
buyer_status: d.grn_status,
    buyer_href: d.grn ? `/inventory-management/manage-meterials-received/${d.grn}` : null,
    status: d.status,
message: d.message,
  })),
  ...(link.invoices || []).map((i) => ({
    key: `i-${i.id}`,
step: 'Invoice',
seller_no: i.invoice_no,
seller_status: i.invoice_status,
    seller_href: `/sales-management/sales-invoices/${i.invoice}`,
    buyer_no: i.bill_no || '—',
buyer_status: i.bill_status,
    buyer_href: i.vendor_bill ? `/procurement-management/vendor-bill/${i.vendor_bill}` : null,
    status: i.status,
message: i.message,
  })),
  ...(link.returns || []).map((r) => {
    const note = Boolean(r.credit_note)
    const sellerId = note ? r.credit_note : r.sales_return
    return {
      key: `r-${r.id}`,
      step: r.reason_type === 'PRICE_ADJUSTMENT' ? 'Price claim' : 'Return',
      seller_no: (note ? r.note_no : r.return_no) || '—',
      seller_status: note ? r.note_status : r.return_status,
      seller_href: sellerId ? (note ? `/sales-management/credit-notes/${sellerId}` : `/sales-management/sales-returns/${sellerId}`) : null,
      buyer_no: r.debit_note_no,
      buyer_status: r.debit_note_status,
      buyer_href: `/inventory-management/debit-note/${r.debit_note}`,
      status: r.status,
      message: r.message,
    }
  }),
])
