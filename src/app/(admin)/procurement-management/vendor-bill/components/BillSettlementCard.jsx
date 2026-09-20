'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Alert, Badge, Card, CardBody, CardHeader, Form, Table } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import { fmt } from '../utils/helper'
import { vendorBillApi } from '../utils/vendorBillApi'

const KIND = {
  BILL: { label: 'Bill', bg: 'dark' },
  PAYMENT: { label: 'Payment', bg: 'success' },
  ADJUSTMENT: { label: 'Advance adjusted', bg: 'info' },
  DEBIT_NOTE: { label: 'Debit note', bg: 'secondary' },
  REVERSAL: { label: 'Reversed', bg: 'danger' },
}

const docLink = (e) => {
  if (e.kind === 'PAYMENT' || (e.kind === 'REVERSAL' && e.description?.startsWith('Payment'))) {
    return `/accounting/payment-management/${e.document_id}`
  }
  if (e.kind === 'ADJUSTMENT' || (e.kind === 'REVERSAL' && e.description?.startsWith('Adjustment'))) {
    return `/procurement-management/vendor-adjustment/${e.document_id}`
  }
  return null
}

/**
 * The bill's settlement story — every payment, advance adjustment and debit note in date order
 * with the running balance (the handwritten column on the paper R/A bill), what is still pending,
 * and the payment-hold switch that keeps a disputed bill out of oldest-first payments.
 */
const BillSettlementCard = ({ bill, canHold, onChanged, showAlert }) => {
  const history = bill.settlement_history || { events: [], pending: [] }
  const [holdReason, setHoldReason] = useState('')
  const [busy, setBusy] = useState(false)
  const isPosted = bill.status === 'POSTED'

  const toggleHold = async (hold) => {
    try {
      setBusy(true)
      await vendorBillApi.bills.paymentHold(bill.id, { hold, reason: holdReason })
      setHoldReason('')
      showAlert?.(hold ? 'Bill put on payment hold.' : 'Payment hold released.', 'success')
      onChanged?.()
    } catch (e) {
      showAlert?.(e.message, 'danger')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card className="mb-3">
      <CardHeader className="py-2 border-bottom d-flex justify-content-between align-items-center">
        <span className="fw-medium">Payments &amp; settlement history</span>
        {bill.payment_hold && <Badge bg="danger">On payment hold</Badge>}
      </CardHeader>
      <CardBody className="p-0">
        {bill.payment_hold && (
          <Alert variant="danger" className="m-3 mb-0 py-2">
            Oldest-first payments skip this bill: {bill.hold_reason || 'no reason given'}
          </Alert>
        )}
        <Table size="sm" className="align-middle mb-0">
          <thead className="bg-light-subtle small">
            <tr><th>Date</th><th>What</th><th>Document</th><th>Details</th><th className="text-end">Amount</th><th className="text-end">Balance owed</th></tr>
          </thead>
          <tbody>
            {history.events.map((e, i) => {
              const link = docLink(e)
              const amount = parseFloat(e.amount) || 0
              return (
                // eslint-disable-next-line react/no-array-index-key
                <tr key={i}>
                  <td className="text-nowrap">{e.date}</td>
                  <td><Badge bg={KIND[e.kind]?.bg || 'light'}>{KIND[e.kind]?.label || e.kind}</Badge></td>
                  <td className="font-monospace small">{link ? <Link href={link}>{e.document}</Link> : e.document}</td>
                  <td className="small text-muted">{e.description}</td>
                  <td className={`text-end font-monospace ${amount < 0 ? 'text-success' : ''}`}>
                    {amount < 0 ? `− ${fmt(-amount)}` : fmt(amount)}
                  </td>
                  <td className="text-end font-monospace fw-semibold">{fmt(e.balance)}</td>
                </tr>
              )
            })}
          </tbody>
        </Table>
        {history.pending.length > 0 && (
          <div className="p-3 border-top small">
            <div className="fw-semibold mb-1">Awaiting posting (holds part of this bill)</div>
            {history.pending.map((p) => (
              <div key={`${p.kind}-${p.document}`}>
                <Badge bg="warning" text="dark" className="me-2">{p.status}</Badge>
                {p.kind === 'PAYMENT' ? 'Payment' : 'Adjustment'} {p.document} — {fmt(p.amount)}
              </div>
            ))}
          </div>
        )}
        {isPosted && canHold && (
          <div className="p-3 border-top d-flex gap-2 align-items-center flex-wrap">
            {bill.payment_hold ? (
              <AppButton size="sm" variant="soft-success" icon="solar:play-circle-broken" disabled={busy}
                onClick={() => toggleHold(false)}>Release payment hold</AppButton>
            ) : (
              <>
                <Form.Control size="sm" style={{ maxWidth: 360 }} value={holdReason} placeholder="Reason (e.g. short delivery under dispute)"
                  onChange={(e) => setHoldReason(e.target.value)} />
                <AppButton size="sm" variant="soft-danger" icon="solar:pause-circle-broken" disabled={busy || !holdReason.trim()}
                  onClick={() => toggleHold(true)}>Put on payment hold</AppButton>
              </>
            )}
          </div>
        )}
      </CardBody>
    </Card>
  )
}

export default BillSettlementCard
