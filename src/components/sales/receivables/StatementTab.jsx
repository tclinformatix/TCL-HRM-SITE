'use client'

import { useEffect, useState } from 'react'
import { Alert, Col, Form, Row, Table } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import LoadingComponent from '@/components/ui/LoadingComponent'
import { receivablesApi } from '@/components/sales/salesApi'
import { OPEN_ITEM_KINDS, money, printNode } from '@/components/sales/salesHelpers'
import { showToast } from '@/utils/toast'

/**
 * Statement of account: the customer's receivable and advance ledger lines, one row per voucher,
 * with a running balance and the closing ageing. Print opens it alone in a print window.
 */
const StatementTab = ({ customer, dateFrom, dateTo, onDates }) => {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!customer) return setData(null)
    setLoading(true)
    receivablesApi.statement({ customer, date_from: dateFrom, date_to: dateTo }).then((r) => setData(r?.data || null))
      .catch((err) => { setData(null); showToast(err.message || 'Failed to load the statement', 'danger') })
      .finally(() => setLoading(false))
  }, [customer, dateFrom, dateTo])

  if (!customer) return <Alert variant="info" className="fs-13 mb-0">Choose a customer above, or click one in the ageing.</Alert>

  const aged = data?.ageing
  return (
    <>
      <Row className="g-2 align-items-end mb-3">
        <Col xs={6} md={3}>
          <Form.Label className="fs-12 mb-1">From</Form.Label>
          <Form.Control size="sm" type="date" value={dateFrom} onChange={(e) => onDates({ date_from: e.target.value })} />
        </Col>
        <Col xs={6} md={3}>
          <Form.Label className="fs-12 mb-1">To</Form.Label>
          <Form.Control size="sm" type="date" value={dateTo} onChange={(e) => onDates({ date_to: e.target.value })} />
        </Col>
        <Col className="d-flex justify-content-end">
          <AppButton size="sm" variant="soft-info" icon="solar:printer-broken" disabled={!data}
            onClick={() => printNode('statement-print', `Statement ${data?.customer?.name || ''}`)}>Print</AppButton>
        </Col>
      </Row>
      {loading && !data && <LoadingComponent subName="Receivables" title="Statement" message="Loading..." />}
      {data && (
        <div id="statement-print" className="fs-12">
          <div className="d-flex justify-content-between mb-3">
            <div>
              <div className="fw-bold fs-14">{data.company.name}</div>
              <div className="text-muted">{data.company.address}</div>
            </div>
            <div className="text-end">
              <div className="fw-bold fs-14">Statement of Account</div>
              <div>{data.date_from} to {data.date_to}</div>
            </div>
          </div>
          <div className="mb-3">
            <div className="fw-semibold">{data.customer.name} ({data.customer.code})</div>
            {data.customer.address && <div>{data.customer.address}</div>}
            {data.customer.bin_no && <div>BIN: {data.customer.bin_no}</div>}
          </div>
          <Table bordered size="sm" className="align-middle mb-3">
            <thead className="table-light"><tr><th>Date</th><th>Type</th><th>Voucher</th><th>Reference</th>
              <th className="text-end">Debit</th><th className="text-end">Credit</th><th className="text-end">Balance</th></tr></thead>
            <tbody>
              <tr className="fw-semibold"><td colSpan={6}>Opening balance</td><td className="text-end font-monospace">{money(data.opening)}</td></tr>
              {data.rows.map((r) => (
                <tr key={r.entry_id}>
                  <td className="text-nowrap">{r.date}</td><td>{r.type}</td><td className="font-monospace">{r.voucher_no || '—'}</td>
                  <td>{r.reference}</td>
                  <td className="text-end font-monospace">{Number(r.debit) ? money(r.debit) : ''}</td>
                  <td className="text-end font-monospace">{Number(r.credit) ? money(r.credit) : ''}</td>
                  <td className="text-end font-monospace">{money(r.balance)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="table-light fw-semibold">
              <tr><td colSpan={4}>Closing balance</td><td className="text-end font-monospace">{money(data.debits)}</td>
                <td className="text-end font-monospace">{money(data.credits)}</td><td className="text-end font-monospace">{money(data.closing)}</td></tr>
            </tfoot>
          </Table>
          {aged?.row && (
            <Table bordered size="sm" className="mb-2">
              <thead className="table-light"><tr>{aged.buckets.map((b) => <th key={b.key} className="text-end">{b.label}</th>)}
                <th className="text-end">Total Open</th><th className="text-end">Unapplied Credits</th></tr></thead>
              <tbody><tr>{aged.buckets.map((b) => <td key={b.key} className="text-end font-monospace">{money(aged.row.buckets[b.key])}</td>)}
                <td className="text-end font-monospace fw-semibold">{money(aged.row.total_open)}</td>
                <td className="text-end font-monospace">{money(aged.row.credits)}</td></tr></tbody>
            </Table>
          )}
          {aged?.items?.length > 0 && (
            <Table bordered size="sm" className="mb-0">
              <thead className="table-light"><tr><th>Open Item</th><th>Date</th><th>Due</th><th className="text-end">Days Overdue</th><th className="text-end">Open</th></tr></thead>
              <tbody>{aged.items.map((i) => (
                <tr key={`${i.kind}-${i.id}`}><td className="font-monospace">{i.number} <span className="text-muted fs-11">{OPEN_ITEM_KINDS[i.kind] || i.kind}</span></td>
                  <td>{i.date}</td><td>{i.due_date || '—'}</td><td className="text-end">{i.overdue_days || '—'}</td>
                  <td className="text-end font-monospace">{money(i.open_base)}</td></tr>
              ))}</tbody>
            </Table>
          )}
        </div>
      )}
    </>
  )
}

export default StatementTab
