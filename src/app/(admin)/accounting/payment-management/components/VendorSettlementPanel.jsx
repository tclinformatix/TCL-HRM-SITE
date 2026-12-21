'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Alert, Badge, ButtonGroup, Col, Form, Row, Spinner, ToggleButton } from 'react-bootstrap';
import { AppButton, IconifyIcon, UniversalSearchableDropdown } from '@/core';
import BillWaterfall, { WaterfallLegend } from './BillWaterfall';
import { paymentApi } from '../utils/paymentApi';
import { fmt } from '../utils/helper';

const num = (v) => parseFloat(v) || 0

export const SETTLEMENT_MODES = [
  { value: 'FIFO', label: 'Pay bills — oldest first', icon: 'solar:sort-by-time-broken' },
  { value: 'MANUAL', label: 'Pick bills', icon: 'solar:checklist-minimalistic-broken' },
  { value: 'ADVANCE', label: 'Advance (before billing)', icon: 'solar:hand-money-broken' },
]

const PositionStat = ({ label, value, tone, hint }) => (
  <div className="px-3 py-2 border rounded bg-body" title={hint}>
    <div className="small text-muted text-nowrap">{label}</div>
    <div className={`fw-semibold ${tone ? `text-${tone}` : ''}`}>{fmt(value)}</div>
  </div>
)

/** Where the supplier stands before any money moves. */
export const VendorPositionStrip = ({ position, loading }) => {
  if (loading) return <div className="py-2"><Spinner size="sm" animation="border" /> <span className="small text-muted">Loading vendor position…</span></div>
  if (!position) return null
  return (
    <div className="d-flex flex-wrap gap-2">
      <PositionStat label="Billed" value={position.billed} hint={`${position.bills} posted bill(s)`} />
      <PositionStat label="Paid" value={position.paid} tone="success" />
      <PositionStat label="Adjusted from advances" value={position.adjusted} tone="info" />
      <PositionStat label="Open bills" value={position.open} tone="danger"
        hint={position.oldest_open_bill_date ? `Oldest open bill: ${position.oldest_open_bill_date}` : undefined} />
      {num(position.reserved) > 0 && <PositionStat label="In other payments" value={position.reserved} tone="warning" />}
      {num(position.on_hold) > 0 && <PositionStat label="On hold" value={position.on_hold} tone="secondary" />}
      <PositionStat label="Advances & credits" value={num(position.advances_open) + num(position.ap_credits_open)} tone="primary" />
      <PositionStat label="Net payable" value={position.net_payable}
        hint="Open bills less the advances and credits the supplier holds" />
      {num(position.received_not_billed) > 0 && (
        <PositionStat label="Received, not billed" value={position.received_not_billed} tone="secondary"
          hint="Goods received that the supplier has not billed yet (GR-IR)" />
      )}
    </div>
  )
}

/**
 * Vendor-payment half of the payment form. Owns the settlement mode and produces, through
 * ``onChange``, exactly what the payment API needs:
 *   { amount, allocations:[{vendor_bill, allocated_amount}], advance_amount, advance_purchase_order,
 *     advance_project, advance_over_cap_reason, allocation_strategy, allocation_criteria, billsWithAit }
 *
 * FIFO: type a lump sum; the backend's AllocationPlanner pours it into the oldest bills and this
 * re-plans (debounced) as the amount, scope, skips or pinned amounts change. A leftover must be
 * made an advance or dropped — a vendor payment is never left partly unaccounted for.
 */
const VendorSettlementPanel = ({ companyId, supplier, excludePayment, onOpenManualPicker, manualAllocations = [], onChange }) => {
  const [mode, setMode] = useState('FIFO')

  // FIFO inputs
  const [lumpSum, setLumpSum] = useState('')
  const [projects, setProjects] = useState([])
  const [skipBills, setSkipBills] = useState([])
  const [pinned, setPinned] = useState({})
  const [plan, setPlan] = useState(null)
  const [planning, setPlanning] = useState(false)
  const [planError, setPlanError] = useState('')
  const [leftoverChoice, setLeftoverChoice] = useState('') // '' | 'ADVANCE'

  // Advance inputs (ADVANCE mode, or a FIFO leftover turned into an advance)
  const [advanceAmount, setAdvanceAmount] = useState('')
  const [advancePo, setAdvancePo] = useState(null) // { id, headroom, po_no, label }
  const [advanceProject, setAdvanceProject] = useState('')
  const [overCapReason, setOverCapReason] = useState('')

  const supplierId = supplier?.id

  const { data: position = null, isLoading: positionLoading } = useQuery({
    queryKey: ['payment-vendor-position', companyId, supplierId],
    queryFn: () =>
      paymentApi.settlement.vendorPosition({ company: companyId, supplier: supplierId }).catch(() => null),
    enabled: Boolean(companyId && supplierId),
  })

  // Reset when the supplier changes.
  useEffect(() => {
    setPlan(null); setLumpSum(''); setSkipBills([]); setPinned({}); setLeftoverChoice('')
    setAdvanceAmount(''); setAdvancePo(null); setAdvanceProject(''); setOverCapReason(''); setPlanError('')
  }, [companyId, supplierId])

  // Re-plan (debounced) whenever a FIFO input changes.
  const planSeq = useRef(0)
  useEffect(() => {
    if (mode !== 'FIFO' || !companyId || !supplierId) return undefined
    const seq = ++planSeq.current
    const timer = setTimeout(() => {
      setPlanning(true); setPlanError('')
      paymentApi.settlement.preview({
        company: companyId,
        supplier: supplierId,
        amount: lumpSum || '0',
        projects,
        skipBills,
        pinned,
        excludePayment,
      })
        .then((res) => { if (seq === planSeq.current) setPlan(res) })
        .catch((e) => { if (seq === planSeq.current) setPlanError(e.message || 'Could not plan the allocation') })
        .finally(() => { if (seq === planSeq.current) setPlanning(false) })
    }, 350)
    return () => clearTimeout(timer)
  }, [mode, companyId, supplierId, lumpSum, projects, skipBills, pinned, excludePayment])

  const leftover = num(plan?.leftover)
  useEffect(() => { if (leftover <= 0) setLeftoverChoice('') }, [leftover])

  // What the parent form submits.
  const result = useMemo(() => {
    const advanceFields = {
      advance_purchase_order: advancePo?.id || null,
      advance_project: advanceProject || null,
      advance_over_cap_reason: overCapReason || '',
    }
    if (mode === 'ADVANCE') {
      return {
        amount: num(advanceAmount),
        allocations: [],
        advance_amount: num(advanceAmount),
        allocation_strategy: 'MANUAL',
        allocation_criteria: null,
        ...advanceFields,
        billsWithAit: []
      }
    }
    if (mode === 'MANUAL') {
      const total = manualAllocations.reduce((s, a) => s + num(a.allocated_amount), 0)
      return {
        amount: total,
        allocations: manualAllocations.map(({ vendor_bill, allocated_amount }) => ({ vendor_bill, allocated_amount })),
        advance_amount: 0,
        allocation_strategy: 'MANUAL',
        allocation_criteria: null,
        advance_purchase_order: null,
        advance_project: null,
        advance_over_cap_reason: '',
        billsWithAit: manualAllocations.filter((a) => num(a.ait_withheld_on_bill) > 0).map((a) => a.bill_no)
      }
    }
    const allocations = (plan?.allocations || []).map(({ vendor_bill, allocated_amount }) => ({ vendor_bill, allocated_amount }))
    const allocated = num(plan?.allocated)
    const advance = leftoverChoice === 'ADVANCE' ? leftover : 0
    const withAit = new Set((plan?.bills || []).filter((b) => num(b.ait_withheld_on_bill) > 0).map((b) => b.vendor_bill))
    return {
      amount: allocated + advance,
      allocations,
      advance_amount: advance,
      allocation_strategy: 'FIFO',
      allocation_criteria: { lump_sum: lumpSum, projects, skipped: skipBills, pinned },
      ...(advance > 0 ? advanceFields : { advance_purchase_order: null, advance_project: null, advance_over_cap_reason: '' }),
      billsWithAit: (plan?.allocations || []).filter((a) => withAit.has(a.vendor_bill)).map((a) => a.bill_no),
    }
  }, [mode, advanceAmount, advancePo, advanceProject, overCapReason, manualAllocations, plan, leftoverChoice, leftover, lumpSum, projects, skipBills, pinned])

  useEffect(() => { onChange?.(result, { mode, leftover, leftoverChoice }) }, [result]) // eslint-disable-line react-hooks/exhaustive-deps

  const fetchProjects = useCallback((search, page = 1) => paymentApi.lookups.projects(companyId, search, page), [companyId])
  const fetchPos = useCallback((search, page = 1) => paymentApi.lookups.purchaseOrders(companyId, supplierId, search, excludePayment, page),
    [companyId, supplierId, excludePayment])

  const advanceValue = mode === 'ADVANCE' ? num(advanceAmount) : (leftoverChoice === 'ADVANCE' ? leftover : 0)
  const overCap = advancePo && advanceValue > num(advancePo.headroom)

  const toggleSkip = (id) => setSkipBills((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  const pin = (id, value) => setPinned((prev) => {
    const next = { ...prev }
    if (value == null || value === '') delete next[id]
    else next[id] = value
    return next
  })

  const advanceFields = (
    <Row className="g-3">
      <Col md={6}>
        <UniversalSearchableDropdown
          label="Against PO (optional)" name="advance_purchase_order"
          value={advancePo?.id || ''} valueKey="id" labelKey="label"
          fetchOptions={fetchPos}
          onChange={(e, opt) => setAdvancePo(e.target.value ? { id: e.target.value, ...(opt?.raw || opt || {}) } : null)}
          disabled={!supplierId} placeholder="Any bill of this supplier" showIcon={false}
          emptyPlaceholder="No live POs with this supplier"
        />
        {advancePo && (
          <Form.Text className="text-muted">
            Not yet billed or advanced on this PO: <strong>{fmt(advancePo.headroom)}</strong>
            {num(advancePo.advance_recovery_percent) > 0 && <> · recovers {advancePo.advance_recovery_percent}% of each bill</>}
          </Form.Text>
        )}
      </Col>
      <Col md={6}>
        <UniversalSearchableDropdown
          label="For project (optional)" name="advance_project"
          value={advanceProject} valueKey="id" labelKey="label"
          fetchOptions={fetchProjects}
          onChange={(e) => setAdvanceProject(e.target.value)}
          disabled={!companyId} placeholder="Any project" showIcon={false}
        />
      </Col>
      {overCap && (
        <Col xs={12}>
          <Alert variant="warning" className="mb-2 py-2">
            <IconifyIcon icon="solar:danger-triangle-broken" className="me-1" />
            This advance ({fmt(advanceValue)}) is more than the PO&apos;s value not yet billed or advanced
            ({fmt(advancePo.headroom)}). Approvers will see your reason.
          </Alert>
          <Form.Label>Reason for going over <span className="text-danger">*</span></Form.Label>
          <Form.Control as="textarea" rows={2} value={overCapReason} onChange={(e) => setOverCapReason(e.target.value)}
            placeholder="e.g. Mobilization advance agreed in the contract" />
        </Col>
      )}
    </Row>
  )

  if (!supplierId) {
    return <div className="text-muted small">Select a supplier to see what they are owed.</div>
  }

  return (
    <div className="d-flex flex-column gap-3">
      <VendorPositionStrip position={position} loading={positionLoading} />

      <ButtonGroup className="flex-wrap">
        {SETTLEMENT_MODES.map((m) => (
          <ToggleButton key={m.value} id={`settle-${m.value}`} type="radio" variant="outline-primary"
            name="settlement-mode" value={m.value} checked={mode === m.value}
            onChange={(e) => setMode(e.currentTarget.value)}>
            <IconifyIcon icon={m.icon} className="me-1" />{m.label}
          </ToggleButton>
        ))}
      </ButtonGroup>

      {mode === 'FIFO' && (
        <>
          <Row className="g-3 align-items-end">
            <Col md={4}>
              <Form.Label>Amount to pay <span className="text-danger">*</span></Form.Label>
              <Form.Control type="number" step="0.001" min="0" value={lumpSum} autoFocus
                onChange={(e) => setLumpSum(e.target.value)} placeholder="e.g. 3000000" />
            </Col>
            <Col md={5}>
              <UniversalSearchableDropdown
                label="Only these projects (optional)" name="projects" isMulti
                value={projects} valueKey="id" labelKey="label" fetchOptions={fetchProjects}
                onChange={(e) => setProjects(e.target.value || [])}
                placeholder="All projects" showIcon={false}
              />
            </Col>
            <Col md={3} className="text-md-end">
              <AppButton variant="soft-secondary" type="button" size="sm" icon="solar:wallet-money-broken"
                disabled={!position || num(position.open) <= 0}
                onClick={() => setLumpSum(String(Math.max(0, num(position?.open) - num(position?.reserved) - num(position?.on_hold))))}>
                Pay everything open
              </AppButton>
            </Col>
          </Row>

          <div className="border rounded p-2">
            <div className="d-flex justify-content-between align-items-center mb-2 flex-wrap gap-2">
              <div className="small fw-semibold">
                Bills, oldest first {planning && <Spinner size="sm" animation="border" className="ms-2" />}
              </div>
              <WaterfallLegend />
            </div>
            {planError && <Alert variant="danger" className="py-2">{planError}</Alert>}
            <BillWaterfall rows={plan?.bills || []} skipped={plan?.skipped || []} excluded={skipBills}
              pinned={pinned} onToggleExclude={toggleSkip} onPin={pin} />
          </div>

          {plan && num(lumpSum) > 0 && (
            <div className="d-flex flex-wrap gap-3 align-items-center small">
              <span>Allocated to bills: <strong>{fmt(plan.allocated)}</strong> across {plan.allocations.length} bill(s)</span>
              {leftover > 0 && <Badge bg="warning" text="dark">Leftover {fmt(leftover)}</Badge>}
            </div>
          )}

          {leftover > 0 && (
            <Alert variant="warning" className="mb-0">
              <div className="mb-2">
                <strong>{fmt(leftover)}</strong> is more than these bills can take. A vendor payment must be
                fully accounted for — choose what happens to it:
              </div>
              <div className="d-flex flex-wrap gap-2">
                <AppButton size="sm" type="button" variant={leftoverChoice === 'ADVANCE' ? 'primary' : 'soft-primary'}
                  icon="solar:hand-money-broken" onClick={() => setLeftoverChoice('ADVANCE')}>
                  Pay it as an advance
                </AppButton>
                <AppButton size="sm" type="button" variant="soft-secondary" icon="solar:minus-circle-broken"
                  onClick={() => { setLeftoverChoice(''); setLumpSum(String(num(plan.allocated))) }}>
                  Reduce the amount to {fmt(plan.allocated)}
                </AppButton>
              </div>
              {leftoverChoice === 'ADVANCE' && <div className="mt-3">{advanceFields}</div>}
            </Alert>
          )}
        </>
      )}

      {mode === 'MANUAL' && (
        <div className="border rounded p-3 bg-light-subtle d-flex justify-content-between align-items-center">
          <div>
            <div className="small text-muted">Vendor bills to pay</div>
            {manualAllocations.length ? (
              <div className="fw-semibold"><Badge bg="info">{manualAllocations.length} bill(s)</Badge> · {fmt(result.amount)}</div>
            ) : <div className="text-muted">No bills selected yet</div>}
          </div>
          <AppButton variant="soft-primary" type="button" icon="solar:bill-list-broken" onClick={onOpenManualPicker}>
            {manualAllocations.length ? 'Edit selection' : 'Select bills'}
          </AppButton>
        </div>
      )}

      {mode === 'ADVANCE' && (
        <div className="border rounded p-3 bg-light-subtle">
          <div className="small text-muted mb-2">
            <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
            Paid before the supplier bills. It debits <em>Advance to Suppliers</em> and is adjusted against
            their bills later through a Vendor Adjustment (maker-checker).
          </div>
          <Row className="g-3 mb-3">
            <Col md={4}>
              <Form.Label>Advance amount <span className="text-danger">*</span></Form.Label>
              <Form.Control type="number" step="0.001" min="0" value={advanceAmount}
                onChange={(e) => setAdvanceAmount(e.target.value)} placeholder="0.000" />
            </Col>
          </Row>
          {advanceFields}
        </div>
      )}
    </div>
  )
}

export default VendorSettlementPanel
