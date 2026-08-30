'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Form, Row, Table } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatCurrency } from '@/utils/numberFormatter'
import { showToast } from '@/utils/toast'
import bankAdviceApi from '@/utils/bankAdviceApi'
import { payrollPaymentSources } from '@/utils/paymentSourceApi'

/**
 * Raise a salary advice for part of a payroll run.
 *
 * The selection is by **location**, because that is how a bank wants these
 * broken up — one letter per site, posted separately — and because the backend
 * refuses a request that names neither locations nor employees rather than
 * quietly covering the whole run.
 *
 * The bank block is typed rather than derived from the ERP bank account on
 * purpose. What goes on the letter is how the *branch* is addressed, which is
 * not what an ERP account record holds; picking an account fills in what it can
 * and leaves the rest to the person who has the mandate in front of them.
 */
const GenerateBankAdviceModal = ({
  show,
  onHide,
  payrollRun,           // { id, company, run_name, pay_period_name }
  employees = [],       // [{ employee_id, location_id, location_name, net_salary }]
  onGenerated,
}) => {
  const companyId = payrollRun?.company

  const [form, setForm] = useState({
    bank_name: '',
    bank_short: '',
    branch_name: '',
    branch_city: '',
    recipient_designation: 'The Manager',
    company_account_no: '',
    erp_bank_account_id: '',
    signatory_name: '',
    signatory_designation: 'Managing Director',
    purpose: 'Salary',
    advice_date: '',
    reference_no: '',
    notes: '',
    template_id: '',
  })
  const [selectedLocations, setSelectedLocations] = useState([])
  const [templates, setTemplates] = useState([])
  const [submitting, setSubmitting] = useState(false)

  const set = useCallback((patch) => setForm((current) => ({ ...current, ...patch })), [])

  // ── which locations this run touches, and what each is worth ──────────────
  const locations = useMemo(() => {
    const buckets = new Map()
    Object.values(employees || {}).forEach((employee) => {
      // Someone already paid is not on a letter asking the bank to pay them.
      if (employee.is_paid) return
      const amount = parseFloat(employee.net_salary || 0)
      if (!(amount > 0)) return
      const key = employee.location_id ?? 'unassigned'
      const bucket = buckets.get(key) || {
        id: employee.location_id,
        name: employee.location_name || 'Unassigned',
        count: 0,
        total: 0,
      }
      bucket.count += 1
      bucket.total += amount
      buckets.set(key, bucket)
    })
    return [...buckets.values()].sort((a, b) => a.name.localeCompare(b.name))
  }, [employees])

  useEffect(() => {
    if (!show) return
    // Preselect everything: a company that pays one site per letter unticks the
    // rest, which is a smaller job than ticking them all.
    setSelectedLocations(locations.filter((entry) => entry.id).map((entry) => entry.id))
  }, [show, locations])

  useEffect(() => {
    if (!show || !companyId) return
    ;(async () => {
      try {
        const data = await bankAdviceApi.templateOptions(companyId)
        setTemplates(data?.templates || [])
        if (data?.selected_id) set({ template_id: String(data.selected_id) })
      } catch (err) {
        // A missing layout is not a reason to block the letter — the backend
        // falls back to the built-in one.
        showToast(err.message || 'Could not load the advice layouts.', 'warning')
      }
    })()
  }, [show, companyId, set])

  const selected = useMemo(
    () => locations.filter((entry) => selectedLocations.includes(entry.id)),
    [locations, selectedLocations])

  const totals = useMemo(() => selected.reduce(
    (accumulator, entry) => ({
      count: accumulator.count + entry.count,
      total: accumulator.total + entry.total,
    }), { count: 0, total: 0 }), [selected])

  const fetchBankAccounts = useCallback(
    (search) => payrollPaymentSources.bankAccounts(companyId, search), [companyId])

  const toggleLocation = (id) => setSelectedLocations((current) =>
    current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id])

  const unassigned = locations.find((entry) => !entry.id)

  const submit = async () => {
    if (!form.bank_name.trim()) {
      showToast('Name the bank this letter is addressed to.', 'warning')
      return
    }
    if (selectedLocations.length === 0) {
      showToast('Choose at least one location.', 'warning')
      return
    }
    setSubmitting(true)
    try {
      const advice = await bankAdviceApi.generate({
        payroll_run_id: payrollRun.id,
        location_ids: selectedLocations,
        ...form,
        template_id: form.template_id || undefined,
      })
      showToast(`Advice ${advice.reference_no} raised.`, 'success')
      ;(advice.warnings || []).forEach((warning) => showToast(warning, 'warning'))
      onGenerated?.(advice)
      onHide?.()
    } catch (err) {
      showToast(err.message || 'Could not raise the advice.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Generate Bank Advice"
      size="lg"
      submitLabel="Generate Advice"
      submitIcon="solar:letter-broken"
      submitting={submitting}
      submitDisabled={selectedLocations.length === 0 || !form.bank_name.trim()}
      onSubmit={submit}>
      <Row className="g-3">
        <Col xs={12}>
          <div className="border rounded p-2 bg-light-subtle">
            <div className="fw-semibold fs-13 mb-2">
              <IconifyIcon icon="solar:map-point-broken" className="me-1" />
              Locations this advice covers
            </div>
            <Table size="sm" borderless className="fs-13 mb-0">
              <tbody>
                {locations.filter((entry) => entry.id).map((entry) => (
                  <tr key={entry.id}>
                    <td style={{ width: 32 }}>
                      <Form.Check
                        type="checkbox"
                        id={`advice-location-${entry.id}`}
                        checked={selectedLocations.includes(entry.id)}
                        onChange={() => toggleLocation(entry.id)}
                      />
                    </td>
                    <td>{entry.name}</td>
                    <td className="text-muted">{entry.count} employees</td>
                    <td className="text-end font-monospace">{formatCurrency(entry.total)}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
            {locations.filter((entry) => entry.id).length === 0 && (
              <div className="text-muted fs-12">
                Nobody in this run is still awaiting payment.
              </div>
            )}
            {unassigned && (
              <div className="text-warning fs-12 mt-2">
                <IconifyIcon icon="solar:danger-triangle-broken" className="me-1" />
                {unassigned.count} employee(s) have no location on record and cannot be put
                on a location-based advice. Assign them a salary location first.
              </div>
            )}
            <div className="d-flex justify-content-between border-top pt-2 mt-2 fw-semibold fs-13">
              <span>{totals.count} employees selected</span>
              <span className="font-monospace">{formatCurrency(totals.total)}</span>
            </div>
          </div>
        </Col>

        <Col md={6}>
          <Form.Label className="fs-13 fw-semibold">Bank Name <span className="text-danger">*</span></Form.Label>
          <Form.Control
            style={{ height: 42 }}
            value={form.bank_name}
            placeholder="e.g. Trust Bank Ltd"
            onChange={(event) => set({ bank_name: event.target.value })}
          />
        </Col>
        <Col md={6}>
          <Form.Label className="fs-13 fw-semibold">Bank Short Code</Form.Label>
          <Form.Control
            style={{ height: 42 }}
            value={form.bank_short}
            placeholder="Derived from the name if blank — e.g. TBL"
            onChange={(event) => set({ bank_short: event.target.value })}
          />
          <Form.Text muted>Used by the reference number pattern.</Form.Text>
        </Col>

        <Col md={6}>
          <Form.Label className="fs-13 fw-semibold">Branch</Form.Label>
          <Form.Control
            style={{ height: 42 }}
            value={form.branch_name}
            placeholder="e.g. Gulshan Corporate Branch"
            onChange={(event) => set({ branch_name: event.target.value })}
          />
        </Col>
        <Col md={6}>
          <Form.Label className="fs-13 fw-semibold">City</Form.Label>
          <Form.Control
            style={{ height: 42 }}
            value={form.branch_city}
            onChange={(event) => set({ branch_city: event.target.value })}
          />
        </Col>

        <Col md={6}>
          <Form.Label className="fs-13 fw-semibold">Addressed To</Form.Label>
          <Form.Control
            style={{ height: 42 }}
            value={form.recipient_designation}
            onChange={(event) => set({ recipient_designation: event.target.value })}
          />
        </Col>
        <Col md={6}>
          <Form.Label className="fs-13 fw-semibold">Account to Debit</Form.Label>
          <Form.Control
            style={{ height: 42 }}
            className="font-monospace"
            value={form.company_account_no}
            placeholder="The company account the salary leaves"
            onChange={(event) => set({ company_account_no: event.target.value })}
          />
        </Col>

        <Col md={6}>
          <UniversalSearchableDropdown
            label="ERP Bank Account" name="erp_bank_account_id"
            value={form.erp_bank_account_id}
            valueKey="id" labelKey="label"
            fetchOptions={fetchBankAccounts}
            onChange={(event) => set({ erp_bank_account_id: event.target.value })}
            disabled={!companyId}
            placeholder="Optional — links the letter to the ledger account"
            emptyPlaceholder="No bank account is tagged to a ledger account"
            showIcon={false}
          />
        </Col>
        <Col md={6}>
          <UniversalSearchableDropdown
            label="Layout" name="template_id"
            value={form.template_id}
            options={templates.map((entry) => ({
              value: String(entry.id),
              label: entry.is_default ? `${entry.name} (default)` : entry.name,
            }))}
            onChange={(event) => set({ template_id: event.target.value })}
            isClearable={false} showIcon={false}
            placeholder="Company default"
          />
        </Col>

        <Col md={6}>
          <Form.Label className="fs-13 fw-semibold">Signed By</Form.Label>
          <Form.Control
            style={{ height: 42 }}
            value={form.signatory_name}
            placeholder="The authorised signatory on the mandate"
            onChange={(event) => set({ signatory_name: event.target.value })}
          />
        </Col>
        <Col md={6}>
          <Form.Label className="fs-13 fw-semibold">Signatory Designation</Form.Label>
          <Form.Control
            style={{ height: 42 }}
            value={form.signatory_designation}
            onChange={(event) => set({ signatory_designation: event.target.value })}
          />
        </Col>

        <Col md={4}>
          <Form.Label className="fs-13 fw-semibold">Advice Date</Form.Label>
          <UniversalDatePicker
            type="date" style={{ height: 42 }}
            value={form.advice_date}
            onChange={(event) => set({ advice_date: event.target.value })}
          />
          <Form.Text muted>Blank uses the pay period&apos;s last date.</Form.Text>
        </Col>
        <Col md={4}>
          <Form.Label className="fs-13 fw-semibold">Purpose</Form.Label>
          <Form.Control
            style={{ height: 42 }}
            value={form.purpose}
            onChange={(event) => set({ purpose: event.target.value })}
          />
        </Col>
        <Col md={4}>
          <Form.Label className="fs-13 fw-semibold">Reference No</Form.Label>
          <Form.Control
            style={{ height: 42 }}
            className="font-monospace"
            value={form.reference_no}
            placeholder="Auto from your pattern"
            onChange={(event) => set({ reference_no: event.target.value })}
          />
        </Col>

        <Col xs={12}>
          <Form.Label className="fs-13 fw-semibold">Internal Notes</Form.Label>
          <Form.Control
            as="textarea" rows={2}
            value={form.notes}
            placeholder="Not printed on the letter."
            onChange={(event) => set({ notes: event.target.value })}
          />
        </Col>
      </Row>
    </AppModal>
  )
}

export default GenerateBankAdviceModal
