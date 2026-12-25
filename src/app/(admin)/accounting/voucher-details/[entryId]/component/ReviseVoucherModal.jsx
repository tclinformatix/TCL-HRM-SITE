'use client';

import { useEffect, useMemo, useState } from 'react';
import { Alert, Badge, Col, Form, Row, Table } from 'react-bootstrap';
import {
  AppButton as Button,
  AppModal,
  DocumentTotalsCard,
  IconifyIcon,
  UniversalDatePicker,
  subMoney,
  sumMoney,
} from '@/core';
import { voucherApi } from '../../../voucher-management/utils/voucherApi';
import { useCompanyFormData } from '../../../voucher-management/utils/useCompanyFormData';
import { fmt, reviseVoucherSchema } from '../../../voucher-management/utils/helper';
import { VoucherLineDropdown, SubsidiaryDropdown } from './LineRow';

export { reviseVoucherSchema };

/**
 * The pending signatory corrects a submitted voucher before approving it.
 *
 * Only the changes are sent: the header fields that differ, and the lines that were edited,
 * added or removed. The server re-checks the whole voucher (balanced, period open, COA,
 * sub-ledgers) and, if someone had already approved this round, restarts approval from
 * layer 1 — so the save button waits for a balanced voucher and a reason, and the modal
 * says up front when saving will send it back.
 *
 * Vouchers raised by HRM or inventory keep their amounts (`amounts_locked`): accounts, cost
 * centres and descriptions can be fixed, amounts and the set of lines cannot.
 */
const LINE_FIELDS = ['account', 'cost_center', 'subsidiary_entity', 'description', 'debit', 'credit']
const AMOUNT_FIELDS = ['debit', 'credit', 'subsidiary_entity']

let newKey = 0
const toRow = (line) => ({
  key: line.id,
  id: line.id,
  original: line,
  removed: false,
  account: String(line.account ?? ''),
  cost_center: String(line.cost_center ?? ''),
  subsidiary_entity: String(line.subsidiary_entity ?? ''),
  description: line.description || '',
  debit: String(line.debit ?? '0'),
  credit: String(line.credit ?? '0'),
})
const blankRow = () => ({
  ...Object.fromEntries(LINE_FIELDS.map((field) => [field, ''])),
  key: `new-${++newKey}`,
  id: null,
  original: null,
  removed: false,
  debit: '0',
  credit: '0',
})

const same = (field, a, b) => (['debit', 'credit'].includes(field)
  ? Number(a || 0).toFixed(2) === Number(b || 0).toFixed(2)
  : String(a ?? '') === String(b ?? ''))

const changedFields = (row) => LINE_FIELDS.filter((field) => !same(field, row[field], row.original?.[field]))

const ReviseVoucherModal = ({ show, onHide, entry, compId, onRevised, showAlert }) => {
  const locked = Boolean(entry?.amounts_locked)
  const [header, setHeader] = useState({ date: '', reference: '', narration: '' })
  const [rows, setRows] = useState([])
  const [reason, setReason] = useState('')
  const [saving, setSaving] = useState(false)
  const { periods, load: loadCompanyData } = useCompanyFormData(showAlert)

  useEffect(() => {
    if (!show || !entry) return
    setHeader({ date: entry.date || '', reference: entry.reference || '', narration: entry.narration || '' })
    setRows((entry.lines || []).map(toRow))
    setReason('')
    loadCompanyData(entry.company)
  }, [show, entry, loadCompanyData])

  const setRow = (key, patch) => setRows((prev) => prev.map((row) => (row.key === key ? { ...row, ...patch } : row)))
  const removeRow = (row) => (row.id
    ? setRow(row.key, { removed: !row.removed })
    : setRows((prev) => prev.filter((r) => r.key !== row.key)))

  // The period follows the date, as it does when a draft is edited.
  const period = useMemo(() => {
    if (!header.date || !periods.length) return null
    const day = new Date(header.date)
    return periods.find((p) => day >= new Date(p.start_date) && day <= new Date(p.end_date)) || null
  }, [header.date, periods])

  const live = rows.filter((row) => !row.removed)
  const totals = {
    debit: sumMoney(live, 2, (row) => row.debit || 0),
    credit: sumMoney(live, 2, (row) => row.credit || 0),
  }
  const difference = subMoney(totals.debit, totals.credit, 2)
  const balanced = Math.abs(difference) < 0.005 && totals.debit > 0

  const payload = useMemo(() => {
    const headerChanges = {}
    ;['date', 'reference', 'narration'].forEach((field) => {
      if ((header[field] || '') !== (entry?.[field] || '')) headerChanges[field] = header[field]
    })
    if (headerChanges.date && period && String(period.id) !== String(entry?.period)) headerChanges.period_id = period.id
    const lines = []
    rows.forEach((row) => {
      if (row.removed) { lines.push({ id: row.id, delete: true }); return }
      const fields = row.id ? changedFields(row) : LINE_FIELDS
      if (!fields.length) return
      const line = row.id ? { id: row.id } : {}
      fields.forEach((field) => {
        if (locked && AMOUNT_FIELDS.includes(field)) return
        const key = ['account', 'cost_center', 'subsidiary_entity'].includes(field) ? `${field}_id` : field
        line[key] = row[field] || (['debit', 'credit'].includes(field) ? '0' : field === 'description' ? '' : null)
      })
      if (Object.keys(line).length > (row.id ? 1 : 0)) lines.push(line)
    })
    return { header: headerChanges, lines }
  }, [header, rows, entry, period, locked])

  const dirty = Object.keys(payload.header).length > 0 || payload.lines.length > 0
  const incomplete = live.some((row) => !row.account || !row.cost_center
    || ((parseFloat(row.debit) || 0) > 0) === ((parseFloat(row.credit) || 0) > 0))
  const blocker = !dirty ? 'Change something to revise.'
    : incomplete ? 'Every line needs an account, a cost centre, and either a debit or a credit.'
      : !balanced ? 'Debits and credits must balance.'
        : !reason.trim() ? 'Say why you are revising it.' : null

  const handleSubmit = async (event) => {
    event?.preventDefault?.()
    if (blocker) return
    setSaving(true)
    try {
      const result = await voucherApi.revise(entry.id, { ...payload, reason: reason.trim() })
      showAlert(result?.message || 'Voucher revised.', result?.chain_restarted ? 'warning' : 'success')
      onRevised?.()
      onHide()
    } catch (err) {
      showAlert(err.message || 'Could not revise the voucher.', 'danger')
    } finally {
      setSaving(false)
    }
  }

  const company = compId || entry?.company

  return (
    <AppModal
      show={show}
      onHide={onHide}
      size="xl"
      title={`Revise ${entry?.doc_no || 'Voucher'}`}
      onSubmit={handleSubmit}
      submitLabel={saving ? 'Saving…' : 'Save Revision'}
      submitIcon="solar:pen-new-square-broken"
      submitting={saving}
      submitDisabled={saving || Boolean(blocker)}
      extraFooterContent={blocker && <span className="text-muted fs-12 me-auto">{blocker}</span>}
    >
      {entry?.revision_restarts_chain ? (
        <Alert variant="warning" className="fs-13 py-2 d-flex gap-2 align-items-start">
          <IconifyIcon icon="solar:restart-broken" className="fs-18 flex-shrink-0 mt-1" />
          <span>
            Earlier signatories have already approved this voucher. Saving a revision
            <strong> restarts approval from layer 1</strong>, so everyone approves what they now sign.
          </span>
        </Alert>
      ) : (
        <Alert variant="info" className="fs-13 py-2 d-flex gap-2 align-items-start">
          <IconifyIcon icon="solar:info-circle-broken" className="fs-18 flex-shrink-0 mt-1" />
          <span>Nobody has approved it yet, so the approval chain carries on from you after the revision.</span>
        </Alert>
      )}
      {locked && (
        <Alert variant="secondary" className="fs-13 py-2 d-flex gap-2 align-items-start">
          <IconifyIcon icon="solar:lock-keyhole-minimalistic-broken" className="fs-18 flex-shrink-0 mt-1" />
          <span>
            The amounts of this voucher come from the {entry?.system_source || 'system'} that raised it and
            cannot change here. Accounts, cost centres and descriptions can be corrected.
          </span>
        </Alert>
      )}

      <Row className="g-3 mb-3">
        <Col md={3}>
          <Form.Label className="fs-13">Voucher Date</Form.Label>
          <UniversalDatePicker type="date" name="date" value={header.date}
            onChange={(e) => setHeader((h) => ({ ...h, date: e.target.value }))} disabled={saving} />
          {header.date !== entry?.date && period && (
            <Form.Text muted>Period: {period.name}</Form.Text>
          )}
        </Col>
        <Col md={3}>
          <Form.Label className="fs-13">Reference</Form.Label>
          <Form.Control size="sm" value={header.reference} disabled={saving}
            onChange={(e) => setHeader((h) => ({ ...h, reference: e.target.value }))} />
        </Col>
        <Col md={6}>
          <Form.Label className="fs-13">Narration</Form.Label>
          <Form.Control size="sm" value={header.narration} disabled={saving}
            onChange={(e) => setHeader((h) => ({ ...h, narration: e.target.value }))} />
        </Col>
      </Row>

      <div className="table-responsive border rounded">
        <Table size="sm" className="mb-0 align-middle fs-13">
          <thead className="table-light">
            <tr>
              <th style={{ width: 36 }}>#</th>
              <th style={{ minWidth: 200 }}>Account</th>
              <th style={{ minWidth: 170 }}>Cost Center</th>
              <th style={{ minWidth: 170 }}>Subsidiary / Party</th>
              <th style={{ minWidth: 160 }}>Description</th>
              <th className="text-end" style={{ width: 120 }}>Debit</th>
              <th className="text-end" style={{ width: 120 }}>Credit</th>
              {!locked && <th style={{ width: 44 }} />}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => {
              const edited = row.id && !row.removed && changedFields(row).length > 0
              const tone = row.removed ? 'table-danger' : !row.id ? 'table-success' : edited ? 'table-warning' : ''
              return (
                <tr key={row.key} className={tone} style={row.removed ? { textDecoration: 'line-through', opacity: 0.6 } : undefined}>
                  <td className="text-muted">{index + 1}</td>
                  {row.removed ? (
                    <td colSpan={4}>
                      {row.original?.account_name} · {row.original?.cost_center_name || '—'}
                      {row.original?.description ? ` · ${row.original.description}` : ''}
                    </td>
                  ) : (
                    <>
                      <td>
                        <VoucherLineDropdown compId={company} coaEntityId={entry?.coa_entity_id ?? null} type="account"
                          value={row.account} name={`rv-account-${row.key}`} placeholder="-- Account" required
                          initialLabel={row.original?.account_name || ''}
                          onChange={(e) => setRow(row.key, { account: e.target.value || '' })} />
                      </td>
                      <td>
                        <VoucherLineDropdown compId={company} coaEntityId={entry?.coa_entity_id ?? null} type="cost_center"
                          value={row.cost_center} name={`rv-cc-${row.key}`} placeholder="-- Cost Center" required
                          initialLabel={row.original?.cost_center_name || ''}
                          onChange={(e) => setRow(row.key, { cost_center: e.target.value || '' })} />
                      </td>
                      <td>
                        {locked ? (
                          <span className="text-muted">{row.original?.subsidiary_name || '—'}</span>
                        ) : (
                          <SubsidiaryDropdown compId={company} value={row.subsidiary_entity}
                            initialLabel={row.original?.subsidiary_name || ''}
                            onChange={(e) => setRow(row.key, { subsidiary_entity: e.target.value || '' })} />
                        )}
                      </td>
                      <td>
                        <Form.Control size="sm" value={row.description} placeholder="Description"
                          onChange={(e) => setRow(row.key, { description: e.target.value })} />
                      </td>
                    </>
                  )}
                  {['debit', 'credit'].map((field) => (
                    <td key={field} className="text-end">
                      {locked || row.removed ? (
                        <span className={`font-monospace ${field === 'debit' ? 'text-success' : 'text-danger'}`}>{fmt(row[field])}</span>
                      ) : (
                        <Form.Control size="sm" type="number" min="0" step="0.01" className="text-end"
                          value={row[field]} onWheel={(e) => e.currentTarget.blur()}
                          onChange={(e) => setRow(row.key, { [field]: e.target.value })} />
                      )}
                    </td>
                  ))}
                  {!locked && (
                    <td className="text-center">
                      <Button size="sm" variant={row.removed ? 'soft-secondary' : 'soft-danger'} className="px-2"
                        icon={row.removed ? 'solar:undo-left-round-broken' : 'solar:trash-bin-minimalistic-broken'}
                        title={row.removed ? 'Keep this line' : 'Remove this line'}
                        onClick={() => removeRow(row)} />
                    </td>
                  )}
                </tr>
              )
            })}
          </tbody>
          <tfoot className="table-light">
            <tr>
              <td colSpan={5}>
                <div className="d-flex align-items-center gap-2 flex-wrap">
                  {!locked && (
                    <Button size="sm" variant="soft-success" icon="material-symbols:add-2"
                      onClick={() => setRows((prev) => [...prev, blankRow()])}>
                      Add Line
                    </Button>
                  )}
                  <Badge bg={balanced ? 'success-subtle' : 'danger-subtle'} text={balanced ? 'success' : 'danger'} className="ms-auto">
                    <IconifyIcon icon={balanced ? 'solar:check-circle-broken' : 'solar:danger-triangle-broken'} className="me-1" />
                    {balanced ? 'Balanced' : `Out by ${fmt(Math.abs(difference))}`}
                  </Badge>
                </div>
              </td>
              <td className="text-end fw-bold text-success font-monospace">{fmt(totals.debit)}</td>
              <td className="text-end fw-bold text-danger font-monospace">{fmt(totals.credit)}</td>
              {!locked && <td />}
            </tr>
          </tfoot>
        </Table>
      </div>

      <div className="mt-2">
        <DocumentTotalsCard
          mode="journal"
          compact
          totals={{ debit: totals.debit, credit: totals.credit }}
        />
      </div>

      <Form.Group className="mt-3">
        <Form.Label className="fs-13">Reason <span className="text-danger">*</span></Form.Label>
        <Form.Control as="textarea" rows={2} value={reason} disabled={saving}
          placeholder="What was wrong, and what did you correct?"
          onChange={(e) => setReason(e.target.value)} />
        <Form.Text muted>Kept in the voucher&apos;s approval history and audit trail.</Form.Text>
      </Form.Group>
    </AppModal>
  )
}

export default ReviseVoucherModal
