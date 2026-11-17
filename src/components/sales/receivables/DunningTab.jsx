'use client'

import { useCallback, useEffect, useState } from 'react'
import { Alert, Col, Form, Row, Table } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import AppModal from '@/components/ui/AppModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import LoadingComponent from '@/components/ui/LoadingComponent'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { Field } from '@/components/sales/SalesDocumentModal'
import { receivablesApi } from '@/components/sales/salesApi'
import { DUNNING_LEVELS, OPEN_ITEM_KINDS, isoToday, labelOf, money, printNode } from '@/components/sales/salesHelpers'
import { showToast } from '@/utils/toast'

const OPENINGS = {
  1: 'Our records show that the following amounts are past their due date. If you have already paid, please accept our thanks and ignore this letter; otherwise we would be grateful for your payment at your earliest convenience.',
  2: 'Despite our earlier reminder, the following amounts remain unpaid past their due date. Please arrange payment within seven days, or contact us if there is a query on any item.',
  3: 'This is our final notice. The following amounts remain unpaid despite earlier reminders. Unless payment is received within seven days, we will place your account on hold and may take further steps to recover the debt.',
}

/** The printable reminder letter, rebuilt from the items logged with it. */
export const LetterModal = ({ logId, onHide }) => {
  const [letter, setLetter] = useState(null)
  useEffect(() => {
    if (!logId) return setLetter(null)
    receivablesApi.letter(logId).then((r) => setLetter(r?.data || null)).catch((err) => showToast(err.message, 'danger'))
  }, [logId])

  return (
    <AppModal show={Boolean(logId)} onHide={onHide} title="Payment Reminder" size="lg" submitLabel="Print" loading={!letter}
      onSubmit={() => printNode('dunning-letter', `Reminder ${letter?.customer?.name || ''}`)}>
      {letter && (
        <div id="dunning-letter" className="fs-13">
          <div className="fw-bold fs-15">{letter.company.name}</div>
          <div className="text-muted mb-4">{letter.company.address}</div>
          <div className="mb-3">{letter.reminder_date}</div>
          <div className="mb-3">
            <div className="fw-semibold">{letter.customer.name}</div>
            {letter.customer.address && <div>{letter.customer.address}</div>}
          </div>
          <div className="fw-semibold mb-2">{letter.level_display}: overdue account</div>
          <p>Dear Sir / Madam,</p>
          <p>{OPENINGS[letter.level]}</p>
          <Table bordered size="sm" className="mb-3">
            <thead className="table-light"><tr><th>Document</th><th>Date</th><th>Due</th><th className="text-end">Days Overdue</th><th className="text-end">Amount Due</th></tr></thead>
            <tbody>{letter.items.map((i) => (
              <tr key={`${i.kind}-${i.id}`}><td>{i.number} <span className="text-muted fs-11">{OPEN_ITEM_KINDS[i.kind] || i.kind}</span></td>
                <td>{i.date}</td><td>{i.due_date || '—'}</td><td className="text-end">{i.overdue_days}</td>
                <td className="text-end font-monospace">{money(i.open_base)}</td></tr>
            ))}</tbody>
            <tfoot><tr className="fw-semibold"><td colSpan={4}>Total overdue</td><td className="text-end font-monospace">{money(letter.overdue_amount)}</td></tr></tfoot>
          </Table>
          {letter.note && <p>{letter.note}</p>}
          <p className="mb-5">Yours faithfully,</p>
          <div>{letter.created_by || ''}</div>
          <div>for {letter.company.name}</div>
        </div>
      )}
    </AppModal>
  )
}

const LogModal = ({ row, onHide, onLogged }) => {
  const [form, setForm] = useState({ level: '1', reminder_date: isoToday(), note: '' })
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (row) setForm({ level: String(row.suggested_level), reminder_date: isoToday(), note: '' })
  }, [row])

  const submit = async () => {
    setBusy(true)
    try {
      const res = await receivablesApi.logReminder({ customer: row.customer_id, ...form, level: Number(form.level) })
      showToast(res?.message || 'Reminder logged', 'success')
      onLogged(res?.data)
    } catch (err) {
      showToast(err.message || 'Could not log the reminder', 'danger')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AppModal show={Boolean(row)} onHide={onHide} title={`Send Reminder — ${row?.customer_name || ''}`} onSubmit={submit}
      submitLabel="Log & Open Letter" submitting={busy}>
      <Alert variant="light" className="fs-12 py-2">
        {money(row?.overdue)} overdue, oldest {row?.oldest_overdue_days} days. The letter lists the overdue items as they stand on the reminder date.
      </Alert>
      <Row className="g-2">
        <Field label="Level" required>
          <UniversalSearchableDropdown showIcon={false} value={form.level} options={DUNNING_LEVELS} onChange={(e) => setForm((f) => ({ ...f, level: e.target.value }))} />
        </Field>
        <Field label="Reminder Date" required>
          <Form.Control size="sm" type="date" value={form.reminder_date} onChange={(e) => setForm((f) => ({ ...f, reminder_date: e.target.value }))} />
        </Field>
        <Col xs={12}>
          <Form.Label className="fs-12 mb-1">Note on the letter</Form.Label>
          <Form.Control as="textarea" rows={2} size="sm" value={form.note} onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))} />
        </Col>
      </Row>
    </AppModal>
  )
}

/** Customers with overdue items, the reminder last sent and the level the next one should be. */
const DunningTab = ({ company, asOf, canLog, canHistory, canModelHistory }) => {
  const [data, setData] = useState(null)
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(false)
  const [logFor, setLogFor] = useState(null)
  const [letterId, setLetterId] = useState(null)
  const [historyRow, setHistoryRow] = useState(null)
  const [showAll, setShowAll] = useState(false)
  const fetchHistory = useCallback(() => receivablesApi.history(historyRow?.id), [historyRow])

  const load = useCallback(async () => {
    if (!company) return
    setLoading(true)
    try {
      const [list, logs] = await Promise.all([receivablesApi.dunning({ company, as_of: asOf || undefined }),
        receivablesApi.dunningHistory({ company, page_size: 20 })])
      setData(list?.data || null)
      setHistory(logs?.results || [])
    } catch (err) {
      showToast(err.message || 'Failed to load dunning', 'danger')
    } finally {
      setLoading(false)
    }
  }, [company, asOf])
  useEffect(() => { load() }, [load])

  if (loading && !data) return <LoadingComponent subName="Receivables" title="Dunning" message="Loading..." />
  if (!data) return null
  return (
    <>
      {data.customers.length === 0 ? <Alert variant="success" className="fs-13">Nothing is overdue on {data.as_of}.</Alert> : (
        <Table bordered hover size="sm" className="fs-13 align-middle mb-4">
          <thead className="table-light"><tr><th>Customer</th><th className="text-end">Overdue</th><th className="text-end">Oldest (days)</th>
            <th>Last Reminder</th><th>Next Level</th><th /></tr></thead>
          <tbody>{data.customers.map((row) => (
            <tr key={row.customer_id}>
              <td>{row.customer_name}</td>
              <td className="text-end font-monospace text-danger fw-semibold">{money(row.overdue)}</td>
              <td className="text-end">{row.oldest_overdue_days}</td>
              <td>{row.last_reminder ? (
                <a href="#" onClick={(e) => { e.preventDefault(); setLetterId(row.last_reminder.id) }}>
                  {row.last_reminder.level_display} · {row.last_reminder.reminder_date}</a>) : '—'}</td>
              <td>{labelOf(DUNNING_LEVELS, String(row.suggested_level))}</td>
              <td className="text-end">{canLog && <AppButton size="sm" variant="soft-warning" icon="solar:letter-broken" onClick={() => setLogFor(row)}>Remind</AppButton>}</td>
            </tr>
          ))}</tbody>
        </Table>
      )}
      <div className="d-flex align-items-center mb-2">
        <div className="fw-semibold fs-13">Reminders sent</div>
        {canModelHistory && (
          <AppButton size="sm" variant="soft-secondary" icon="solar:history-broken" className="ms-auto" onClick={() => setShowAll(true)}>
            All Reminders History</AppButton>)}
      </div>
      {history.length === 0 ? <div className="text-muted fs-13">None yet.</div> : (
        <Table bordered size="sm" className="fs-13 mb-0">
          <thead className="table-light"><tr><th>Date</th><th>Customer</th><th>Level</th><th className="text-end">Overdue Then</th><th>Sent By</th><th /></tr></thead>
          <tbody>{history.map((h) => (
            <tr key={h.id}><td>{h.reminder_date}</td><td>{h.customer_name}</td><td>{h.level_display}</td>
              <td className="text-end font-monospace">{money(h.overdue_amount)}</td><td>{h.created_by || '—'}</td>
              <td className="text-end text-nowrap">
                {canHistory && <AppButton size="sm" variant="link" className="text-secondary p-0 me-2" onClick={() => setHistoryRow(h)}>History</AppButton>}
                <AppButton size="sm" variant="link" className="p-0" onClick={() => setLetterId(h.id)}>Letter</AppButton>
              </td></tr>
          ))}</tbody>
        </Table>
      )}
      <LogModal row={logFor} onHide={() => setLogFor(null)} onLogged={(log) => { setLogFor(null); setLetterId(log?.id); load() }} />
      <LetterModal logId={letterId} onHide={() => setLetterId(null)} />
      <RecordHistoryModal show={Boolean(historyRow)} onHide={() => setHistoryRow(null)} fetchData={fetchHistory}
        modelName={`Reminder: ${historyRow?.customer_name || ''} ${historyRow?.reminder_date || ''}`} />
      <HistoryViewModal show={showAll} onHide={() => setShowAll(false)} fetchData={receivablesApi.modelHistory} />
    </>
  )
}

export default DunningTab
