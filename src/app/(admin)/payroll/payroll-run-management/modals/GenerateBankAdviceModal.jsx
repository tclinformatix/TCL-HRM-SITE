'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Alert, Badge, Col, Form, Row, Spinner } from 'react-bootstrap'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import bankAdviceApi from '@/utils/bankAdviceApi'
import { bankAdvicePaymentSources } from '@/utils/paymentSourceApi'
import {
 UniversalSearchableDropdown, IconifyIcon, formatCurrency, showToast,
  AppModal,
  UniversalDatePicker,
} from '@/core'

/**
 * Raise a salary advice for part of a payroll run.
 *
 * **The modal fetches its own candidates.** It asks
 * `bank-advice/eligible-employees/`, which is answered from the same payroll records
 * `generate` reads — so what is offered here and what ends up on the letter cannot
 * drift apart. It used to be handed the run's employee roster, which carried neither
 * an amount nor a paid flag, and the filter looking for both quietly emptied the list:
 * every advice screen showed "0 employees selected" with nothing to tick.
 *
 * **Selection is per employee, grouped by location.** Locations are how a bank wants
 * these broken up — one letter per site — but the authoritative selection is the set of
 * employee codes, because a location filter resolves salary-location-first on the server
 * and can therefore cover somebody this list never showed.
 *
 * **The bank block is derived, then editable.** Picking the ERP account fills in the
 * bank, branch, city and the account to debit. `bank_short` is deliberately left alone:
 * it feeds the reference-number pattern, and taking it from ERP would silently change
 * the shape of reference numbers the bank has been filing for years.
 */

/** Flags that describe somebody the generator refuses — mirrors the server's list. */
const HARD_FLAGS = ['ALREADY_PAID', 'ZERO_NET', 'NO_ACCOUNT']

const GenerateBankAdviceModal = ({
  show,
  onHide,
  payrollRun,           // { id, company }
  onGenerated,
  /** Employee codes to open ticked — the disburse window's batch. Default: the server's pick. */
  initialSelection = null,
  /**
   * `{ [employeeCode]: '12500.00' }` — part-payments to advise instead of the whole
   * outstanding balance. Sent as `amounts`; anyone not named is advised in full.
   */
  amounts = null,
  /** Offer "Issue now", so the letter can be paid against straight away. */
  offerIssue = false,
}) => {
  const queryClient = useQueryClient()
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
  const [selectedCodes, setSelectedCodes] = useState(() => new Set())
  const [expanded, setExpanded] = useState(() => new Set())
  const [search, setSearch] = useState('')
  // On by default: flagged people (e.g. already on another advice) are visible with their
  // reasons before anything is raised, instead of surfacing as warnings afterwards.
  const [showFlagged, setShowFlagged] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [issueNow, setIssueNow] = useState(true)
  const lastErrAtRef = useRef({ elig: 0, tpl: 0 })

  useEffect(() => {
    if (!show) return
    setIssueNow(true)
    setShowFlagged(true)
  }, [show])

  /** What this letter tells the bank to pay someone: the part asked for, else the salary. */
  const amountFor = useCallback((row) => {
    const part = amounts?.[String(row.employee_id)]
    if (part !== undefined && part !== null && part !== '') return parseFloat(part) || 0
    return parseFloat(row.net_salary || 0)
  }, [amounts])
  const isPart = (row) => {
    const part = amounts?.[String(row.employee_id)]
    return part !== undefined && part !== null && part !== ''
  }

  const set = useCallback((patch) => setForm((current) => ({ ...current, ...patch })), [])

  // ── who this run can be advised for ───────────────────────────────────────
  const {
    data: eligibility = null,
    isFetching: loading,
    error: eligError,
    errorUpdatedAt: eligErrorAt,
  } = useQuery({
    queryKey: ['bank-advice-eligible', payrollRun?.id],
    queryFn: () => bankAdviceApi.eligibleEmployees(payrollRun.id),
    enabled: Boolean(show && payrollRun?.id),
    staleTime: 15 * 1000,
    refetchOnWindowFocus: false,
  })

  useEffect(() => {
    if (!show || !eligibility) return
    // Every project/location group opens expanded, so who is (and is not) on the
    // letter — and why — is visible without clicking into each one.
    setExpanded(new Set(
      (eligibility.employees || []).map((row) => row.location_id ?? 'unassigned')))
    // Seed from the server's own verdict rather than re-deriving it: an
    // employee with no account number, paid by cash, or already on another
    // letter is shown but not ticked for you.
    // Handed a batch, tick exactly that batch — minus anyone the generator refuses
    // outright, who would only make the whole request fail.
    const wanted = initialSelection ? new Set(initialSelection.map(String)) : null
    setSelectedCodes(new Set(
      (eligibility.employees || [])
        .filter((row) => (wanted
          ? wanted.has(String(row.employee_id))
            && !row.flags?.some((flag) => HARD_FLAGS.includes(flag))
          : row.selectable))
        .map((row) => row.employee_id)))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, eligibility])

  useEffect(() => {
    if (!eligError || !eligErrorAt || lastErrAtRef.current.elig === eligErrorAt) return
    lastErrAtRef.current.elig = eligErrorAt
    showToast(eligError.message || 'Could not load this run’s employees.', 'danger')
  }, [eligError, eligErrorAt])

  const employees = eligibility?.employees || []
  const locations = eligibility?.locations || []
  const runInfo = eligibility?.payroll_run
  const canGenerate = runInfo ? runInfo.can_generate !== false : true

  // ── the layouts the letter may be rendered from ───────────────────────────
  const {
    data: templatesData,
    error: templatesError,
    errorUpdatedAt: templatesErrorAt,
  } = useQuery({
    queryKey: ['bank-advice-template-options', companyId],
    queryFn: () => bankAdviceApi.templateOptions(companyId),
    enabled: Boolean(show && companyId),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  })

  const templates = useMemo(() => templatesData?.templates || [], [templatesData])

  useEffect(() => {
    if (show && templatesData?.selected_id) {
      set({ template_id: String(templatesData.selected_id) })
    }
  }, [show, templatesData?.selected_id, set])

  useEffect(() => {
    if (!templatesError || !templatesErrorAt || lastErrAtRef.current.tpl === templatesErrorAt) return
    lastErrAtRef.current.tpl = templatesErrorAt
    // A missing layout is not a reason to block the letter — the backend
    // falls back to the built-in one.
    showToast(templatesError.message || 'Could not load the advice layouts.', 'warning')
  }, [templatesError, templatesErrorAt])

  // ── the account the salary is drawn on, preselected to the configured one ──
  const { data: bankAccountsData } = useQuery({
    queryKey: ['bank-advice-bank-accounts', companyId],
    queryFn: () => bankAdvicePaymentSources.bankAccounts(companyId),
    enabled: Boolean(show && companyId),
    staleTime: 5 * 60 * 1000,
  })
  const bankAccountOptions = useMemo(() => bankAccountsData?.results || [], [bankAccountsData])

  const fetchBankAccounts = useCallback(
    (searchText) => bankAdvicePaymentSources.bankAccounts(companyId, searchText),
    [companyId])

  const applyAccount = useCallback((row, { overwrite }) => {
    if (!row) return
    setForm((current) => {
      const next = { ...current, erp_bank_account_id: String(row.id ?? '') }
      const fill = (field, value) => {
        if (!value) return
        // On an explicit pick the user has just expressed intent, so their choice
        // wins over what is already typed. On the initial preselect it must not —
        // silently rewriting a field somebody typed is how a letter goes out
        // addressed to the wrong branch.
        if (overwrite || !current[field]) next[field] = String(value)
      }
      fill('bank_name', row.bank_name)
      fill('branch_name', row.branch_name)
      fill('branch_city', row.branch_city)
      fill('company_account_no', row.account_number)
      return next
    })
  }, [])

  const { data: preferredAccount = null } = useQuery({
    queryKey: ['bank-advice-default-account', companyId],
    queryFn: async () => {
      const { results } = await bankAdvicePaymentSources.bankAccounts(companyId)
      return (results || []).find((row) => row.is_default) || null
    },
    enabled: Boolean(show && companyId),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  })

  const defaultAccount = preferredAccount

  useEffect(() => {
    if (!show || !preferredAccount) return
    applyAccount(preferredAccount, { overwrite: false })
  }, [show, preferredAccount, applyAccount])

  // ── selection ─────────────────────────────────────────────────────────────
  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return employees.filter((row) => {
      // `selectable` already means "eligible and carrying no flag", so this is the
      // whole rule: the clean rows always, everybody else behind the toggle.
      if (!row.selectable && !showFlagged) return false
      if (!needle) return true
      return `${row.name} ${row.employee_id}`.toLowerCase().includes(needle)
    })
  }, [employees, search, showFlagged])

  const byLocation = useMemo(() => {
    const buckets = new Map()
    visible.forEach((row) => {
      const key = row.location_id ?? 'unassigned'
      if (!buckets.has(key)) buckets.set(key, [])
      buckets.get(key).push(row)
    })
    return buckets
  }, [visible])

  const isHard = (row) => row.flags?.some((flag) => HARD_FLAGS.includes(flag))

  const toggleEmployee = (code) => setSelectedCodes((current) => {
    const next = new Set(current)
    if (next.has(code)) next.delete(code)
    else next.add(code)
    return next
  })

  const toggleLocation = (rows) => setSelectedCodes((current) => {
    const tickable = rows.filter((row) => !isHard(row))
    const allOn = tickable.every((row) => current.has(row.employee_id))
    const next = new Set(current)
    tickable.forEach((row) => {
      if (allOn) next.delete(row.employee_id)
      else next.add(row.employee_id)
    })
    return next
  })

  // Both act on what is on screen — the search and the flagged toggle narrow them — and
  // never tick a row the generator would drop anyway.
  const selectAllVisible = () => setSelectedCodes((current) => {
    const next = new Set(current)
    visible.filter((row) => !isHard(row)).forEach((row) => next.add(row.employee_id))
    return next
  })

  const deselectAllVisible = () => setSelectedCodes((current) => {
    const next = new Set(current)
    visible.forEach((row) => next.delete(row.employee_id))
    return next
  })

  const toggleExpanded = (key) => setExpanded((current) => {
    const next = new Set(current)
    if (next.has(key)) next.delete(key)
    else next.add(key)
    return next
  })

  const totals = useMemo(() => employees.reduce((accumulator, row) => {
    if (!selectedCodes.has(row.employee_id)) return accumulator
    return {
      count: accumulator.count + 1,
      total: accumulator.total + amountFor(row),
    }
  }, { count: 0, total: 0 }), [employees, selectedCodes, amountFor])

  const flaggedCount = useMemo(
    () => employees.filter((row) => !row.selectable).length, [employees])

  const submit = async () => {
    if (!form.bank_name.trim()) {
      showToast('Choose the ERP bank account, or name the bank this letter is addressed to.', 'warning')
      return
    }
    if (selectedCodes.size === 0) {
      showToast('Choose at least one employee.', 'warning')
      return
    }
    setSubmitting(true)
    try {
      const partAmounts = Object.fromEntries(Object.entries(amounts || {})
        .filter(([code, value]) => selectedCodes.has(code) && value !== '' && value != null))
      let advice = await bankAdviceApi.generate({
        payroll_run_id: payrollRun.id,
        // Codes, never location ids: a location filter resolves
        // salary-location-first on the server and can cover somebody this list
        // never showed. The advice records its own locations from the schedule.
        employee_ids: [...selectedCodes],
        ...form,
        template_id: form.template_id || undefined,
        ...(Object.keys(partAmounts).length ? { amounts: partAmounts } : {}),
      })
      if (offerIssue && issueNow) {
        try {
          const issued = await bankAdviceApi.issue(advice.id)
          advice = { ...advice, ...issued, warnings: advice.warnings }
        } catch (err) {
          // Raised but not issued: still usable — a draft is issued when it is paid.
          showToast(err.message || 'The advice was raised but could not be issued.', 'warning')
        }
      }
      queryClient.invalidateQueries({ queryKey: ['bank-advice-eligible', payrollRun.id] })
      showToast(`Advice ${advice.reference_no} raised${advice.status === 'ISSUED' ? ' and issued' : ''}.`, 'success')
      ;(advice.warnings || []).forEach((warning) => showToast(warning, 'warning'))
      onGenerated?.(advice)
      onHide?.()
    } catch (err) {
      showToast(err.message || 'Could not raise the advice.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const locationMeta = (key) =>
    locations.find((entry) => (entry.id ?? 'unassigned') === key) || {}

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Generate Bank Advice"
      size="lg"
      submitLabel="Generate Advice"
      submitIcon="solar:letter-broken"
      submitting={submitting}
      submitDisabled={selectedCodes.size === 0 || !form.bank_name.trim() || !canGenerate}
      onSubmit={submit}>
      <Row className="g-3">
        {runInfo && !canGenerate && (
          <Col xs={12}>
            <Alert variant="warning" className="fs-13 mb-0 py-2">
              <IconifyIcon icon="solar:danger-triangle-broken" className="me-1" />
              {runInfo.reason}
            </Alert>
          </Col>
        )}

        {/* ── the account the salary is drawn on ───────────────────────────── */}
        <Col md={6}>
          <UniversalSearchableDropdown
            label="ERP Bank Account" name="erp_bank_account_id"
            value={form.erp_bank_account_id}
            valueKey="id" labelKey="label"
            options={bankAccountOptions}
            fetchOptions={fetchBankAccounts}
            initialOption={defaultAccount}
            onChange={(event, row) => {
              if (row) applyAccount(row, { overwrite: true })
              else set({ erp_bank_account_id: event.target.value })
            }}
            disabled={!companyId}
            placeholder="The account this salary is paid from"
            emptyPlaceholder="No bank account is tagged to a ledger account"
            showIcon={false}
          />
          <Form.Text muted>Fills in the bank block below. Every field stays editable.</Form.Text>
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

        {/* ── who the letter covers ────────────────────────────────────────── */}
        <Col xs={12}>
          <div className="border rounded p-2 bg-light-subtle">
            <div className="d-flex align-items-center justify-content-between mb-2">
              <div className="fw-semibold fs-13">
                <IconifyIcon icon="solar:users-group-rounded-broken" className="me-1" />
                Employees this advice covers
              </div>
              {flaggedCount > 0 && (
                <Form.Check
                  type="switch"
                  id="advice-show-flagged"
                  className="fs-12"
                  label={`Show flagged (${flaggedCount})`}
                  checked={showFlagged}
                  onChange={() => setShowFlagged((current) => !current)}
                />
              )}
            </div>

            <Form.Control
              size="sm"
              className="mb-2 fs-13"
              value={search}
              placeholder="Search by name or employee code"
              onChange={(event) => setSearch(event.target.value)}
            />

            <div className="d-flex align-items-center gap-3 mb-1 fs-12">
              <button
                type="button"
                className="btn btn-link btn-sm p-0 text-decoration-none fs-12"
                disabled={loading || visible.length === 0}
                onClick={deselectAllVisible}>
                <IconifyIcon icon="solar:close-square-broken" className="me-1" />
                Deselect all
              </button>
              <button
                type="button"
                className="btn btn-link btn-sm p-0 text-decoration-none fs-12"
                disabled={loading || visible.length === 0}
                onClick={selectAllVisible}>
                <IconifyIcon icon="solar:check-square-broken" className="me-1" />
                {search.trim() ? 'Select all matching' : 'Select all'}
              </button>
            </div>

            {loading && (
              <div className="text-muted fs-12 py-2">
                <Spinner size="sm" animation="border" className="me-2" />
                Loading this run’s employees…
              </div>
            )}

            {!loading && visible.length === 0 && (
              <div className="text-muted fs-12 py-2">
                {employees.length === 0
                  ? 'This run has no calculated payroll records to advise.'
                  : 'Nobody matches that search.'}
              </div>
            )}

            {!loading && [...byLocation.entries()].map(([key, rows]) => {
              const meta = locationMeta(key)
              const tickable = rows.filter((row) => !isHard(row))
              const ticked = tickable.filter((row) => selectedCodes.has(row.employee_id))
              const isOpen = expanded.has(key)
              return (
                <div key={key} className="border-top pt-2 mt-2">
                  <div className="d-flex align-items-center gap-2 fs-13">
                    <Form.Check
                      type="checkbox"
                      id={`advice-location-${key}`}
                      checked={tickable.length > 0 && ticked.length === tickable.length}
                      ref={(node) => {
                        if (node) node.indeterminate =
                          ticked.length > 0 && ticked.length < tickable.length
                      }}
                      disabled={tickable.length === 0}
                      onChange={() => toggleLocation(rows)}
                    />
                    <button
                      type="button"
                      className="btn btn-link btn-sm p-0 text-decoration-none fw-semibold"
                      onClick={() => toggleExpanded(key)}>
                      <IconifyIcon
                        icon={isOpen ? 'solar:alt-arrow-down-broken' : 'solar:alt-arrow-right-broken'}
                        className="me-1"
                      />
                      {rows[0]?.location_name || 'Unassigned'}
                    </button>
                    <span className="text-muted">
                      {ticked.length} of {tickable.length} selected
                    </span>
                    <span className="ms-auto font-monospace">
                      {formatCurrency(meta.selectable_total || 0)}
                    </span>
                  </div>

                  {isOpen && (
                    <div className="ps-4 pt-1">
                      {rows.map((row) => {
                        const hard = isHard(row)
                        const part = isPart(row) && selectedCodes.has(row.employee_id)
                        return (
                          <div key={row.employee_id}
                               className="d-flex align-items-start gap-2 fs-12 py-1">
                            <Form.Check
                              type="checkbox"
                              className="flex-shrink-0"
                              id={`advice-employee-${row.employee_id}`}
                              checked={selectedCodes.has(row.employee_id)}
                              disabled={hard}
                              onChange={() => toggleEmployee(row.employee_id)}
                            />
                            {/* Name on one line, reasons wrapping underneath it: a row can
                                carry three or four flags, and on one line they push the
                                amount out of the modal. */}
                            <div className="flex-grow-1" style={{ minWidth: 0 }}>
                              <div className={`text-break ${hard ? 'text-muted' : ''}`}>
                                {row.name} <span className="text-muted">({row.employee_id})</span>
                              </div>
                              {((row.flag_labels || []).length > 0 || part) && (
                                <div className="d-flex flex-wrap gap-1 mt-1">
                                  {(row.flag_labels || []).map((label) => (
                                    <Badge key={label} bg={hard ? 'secondary' : 'warning'}
                                           className="fw-normal fs-11 text-wrap text-start">
                                      {label}
                                    </Badge>
                                  ))}
                                  {part && (
                                    <Badge bg="info" className="fw-normal fs-11">
                                      Part-payment
                                    </Badge>
                                  )}
                                </div>
                              )}
                            </div>
                            <span className="font-monospace text-nowrap text-end flex-shrink-0">
                              {part ? (
                                <>
                                  {formatCurrency(amountFor(row))}
                                  <div className="text-muted fs-11">
                                    of {formatCurrency(row.net_salary)}
                                  </div>
                                </>
                              ) : formatCurrency(row.net_salary)}
                            </span>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })}

            <div className="d-flex justify-content-between border-top pt-2 mt-2 fw-semibold fs-13">
              <span>
                {totals.count} of {eligibility?.totals?.selectable_count ?? 0} employees selected
              </span>
              <span className="font-monospace">{formatCurrency(totals.total)}</span>
            </div>
          </div>
        </Col>

        {/* ── the bank block, filled in from the account above ─────────────── */}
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
            placeholder={defaultAccount?.bank_short
              ? `Derived from the name if blank — ERP has ${defaultAccount.bank_short}`
              : 'Derived from the name if blank — e.g. TBL'}
            onChange={(event) => set({ bank_short: event.target.value })}
          />
          <Form.Text muted>
            Used by the reference number pattern, so it is never overwritten by the
            account picker.
          </Form.Text>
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

        {offerIssue && (
          <Col xs={12}>
            <Form.Check
              type="switch"
              id="advice-issue-now"
              className="fs-13"
              label="Issue now"
              checked={issueNow}
              onChange={() => setIssueNow((current) => !current)}
            />
            <Form.Text muted>
              {issueNow
                ? 'Marks the letter as handed to the bank and freezes its figures.'
                : 'Saved as a draft. It is issued automatically when you disburse against it.'}
            </Form.Text>
          </Col>
        )}
      </Row>
    </AppModal>
  )
}

export default GenerateBankAdviceModal
