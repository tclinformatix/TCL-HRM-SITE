'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Alert, Badge, Col, Form, Row, Table } from 'react-bootstrap'
import { useQuery } from '@tanstack/react-query'

import PaymentMethodFields from '@/components/accounting/PaymentMethodFields'
import GlobalDropdown from '@/components/form/GlobalDropdown'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import AppButton from '@/components/ui/AppButton'
import AppModal from '@/components/ui/AppModal'
import DisbursementReviewList from '@/components/payroll/DisbursementReviewList'
import ChequeLeafPicker from '@/components/accounting/ChequeLeafPicker'
import { assignLeaves, leafSelectionError } from '@/components/payroll/chequeLeaves'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { bankAdviceApi } from '@/utils/bankAdviceApi'
import { formatCurrency } from '@/utils/numberFormatter'
import { PAYMENT_METHODS, methodLabel, payrollPaymentSources } from '@/utils/paymentSourceApi'
import { fuzzyFilter } from '@/utils/fuzzySearch'
import GenerateBankAdviceModal from '@/app/(admin)/payroll/payroll-run-management/modals/GenerateBankAdviceModal'
import {
  adviceOptionLabel, adviceRowAmount, attachableAdvices, isLineSettled,
  partialAmountsFor, restoreBatch, snapshotBatch, stepIndexOf,
} from '@/components/payroll/disbursementAdvice'

/**
 * Disburse a payroll run, or part of one.
 *
 * Replaces `MarkPaidModal` (a checkbox list) and `DisbursementConfirmModal` (an "are you
 * sure"). Between them they asked one question — *who* — and assumed the rest: an employee
 * with bank details was paid by bank, out of whichever account ERP's payroll config named,
 * and that was the whole of the decision. There was no way to pay a site in cash, no way to
 * write a cheque, and no way to see what the batch added up to before confirming it.
 *
 * Five steps, in the order the decisions actually get made:
 *
 *   1. **Employees** — who is being paid, filtered by location, because that is how a batch
 *      is usually decided ("pay Head Office today, the sites on Thursday"). A salary HR has
 *      put on hold is shown but cannot be ticked.
 *   2. **Amounts** — how much of what each person is owed is paid now. Everyone opens on
 *      their whole outstanding balance; a part-payment pays less, and the rest stays owed
 *      for a later batch. Skipped for a batch paid against a bank advice, which pays
 *      exactly what the letter told the bank.
 *   3. **Payment** — the method and the account behind it, via the same
 *      `PaymentMethodFields` the loan and advance modals use.
 *   4. **Exceptions** — the few people paid differently from the rest. Starts empty: each
 *      exception is added by name and given its own method and account, and cheque
 *      exceptions get a cheque book of their own (one cheque each). A step that listed the
 *      whole batch with a dropdown per row offered no way to say *where* the money came
 *      from, and a cheque exception on a bank batch could never be paid at all.
 *   5. **Review** — totals by method and by location, then a paged list of who is paid
 *      (part-payments and exceptions filterable), then confirm.
 *
 * Shared by the Payroll Disbursement page and the bank advice page, which opens it already
 * pointed at its letter (`initialMode="ADVICE"`, `lockAdvice`).
 *
 * **Why a review step at all.** This posts a voucher and moves real money, and once the
 * records are marked paid the only way back is a full reversal. The totals shown here are
 * computed from the same selection that is submitted, so what is confirmed is what happens.
 */

const STEPS = [
  { key: 'employees', label: 'Employees', icon: 'solar:users-group-rounded-broken' },
  { key: 'amounts', label: 'Amounts', icon: 'solar:wallet-money-broken' },
  { key: 'payment', label: 'Payment', icon: 'solar:card-send-broken' },
  { key: 'exceptions', label: 'Exceptions', icon: 'solar:user-hand-up-broken' },
  { key: 'review', label: 'Review', icon: 'solar:clipboard-check-broken' },
]

const EMPTY_EXCEPTION_CHEQUE = {
  cheque_book_id: '',
  erp_bank_account_id: '',
  cheque_date: '',
  is_post_dated: false,
  cheque_leaf_ids: [],
  cheque_leaf_labels: {},
}

/** What is still owed: the server's `outstanding` where sent, else the whole net salary. */
export const outstandingOf = (row) => {
  const value = row?.outstanding ?? row?.net_salary
  return Math.max(0, parseFloat(value) || 0)
}

/** What the window's searches match a row on. */
export const employeeSearchFields = (row) => ({
  fuzzy: [row.employee_full_name],
  literal: [row.id, row.location_name],
  exact: row.id,
})

/** Can this row be put in a batch at all — not paid in full, and not held. */
const isPayable = (row) => !row.is_paid && !row.on_hold

/** Today as YYYY-MM-DD in local time, not UTC — the latest a batch may be paid on. */
const todayLocal = () => new Date().toLocaleDateString('en-CA')

const round2 = (value) => Math.round((Number(value) || 0) * 100) / 100

/** Why an amount typed for a row cannot be paid, or null. Mirrors the server's checks. */
const amountError = (raw, row) => {
  if (raw === undefined || raw === '') return null
  if (!/^\d+(\.\d{1,2})?$/.test(String(raw).trim())) return 'Enter an amount with up to two decimals'
  const amount = parseFloat(raw)
  if (!(amount > 0)) return 'Must be more than zero'
  if (amount > outstandingOf(row) + 0.001) return `Only ${formatCurrency(outstandingOf(row))} is owed`
  return null
}

const PayrollDisbursementModal = ({
  show,
  onHide,
  onSubmit,
  submitting = false,
  /** `[{ id, employee_full_name, is_paid, net_salary, location_id, location_name }]`. */
  employees = [],
  companyId,
  /** From the company's Payroll Disbursement Settings; shapes what the modal opens on. */
  settings = null,
  /** Advices raised for this run, so a batch can be tied to the letter it was paid against. */
  advices = [],
  /**
   * Everyone on the run, when the caller holds more than it ticked.
   *
   * Advice mode needs it: a letter may name somebody the caller never selected, and the
   * record sheet passes only the ticked rows. Defaults to `employees`, so the run page —
   * which already passes the whole roster — needs no change.
   */
  roster = null,
  /** Employee ids ticked when the modal opens; defaults to everyone payable. */
  initialSelection = null,
  /** `'SELECT'` or `'ADVICE'` — what the batch is built from when the modal opens. */
  initialMode = 'SELECT',
  /** The advice to open on, in advice mode. */
  initialAdviceId = '',
  /** Pin the batch to `initialAdviceId` — the bank advice page's own Disburse button. */
  lockAdvice = false,
  /** Offer the Amounts step. Off pays everyone their whole outstanding balance. */
  allowPartial = true,
  /**
   * The batch is fixed by the caller — an emergency record paying one employee. The
   * Employees step is skipped; Amounts, Payment, Exceptions and Review are as ever.
   */
  lockSelection = false,
  /** `{ [employeeId]: '12500.00' }` to open the Amounts step on, e.g. the record's amount. */
  initialAmounts = null,
  /** The run being paid. Enables "Create bank advice" on the Payment step. */
  runId = null,
  /** Re-read the run's advices — called after one is raised from here. */
  onAdvicesChanged = null,
  title = 'Disburse Payroll',
}) => {
  const [stepIndex, setStepIndex] = useState(0)
  const [selectedIds, setSelectedIds] = useState(() => new Set())
  const [search, setSearch] = useState('')
  const [locationFilter, setLocationFilter] = useState('')
  const [paymentDate, setPaymentDate] = useState(todayLocal)
  const [payment, setPayment] = useState({ method: 'CASH', cheque_mode: 'CONSOLIDATED' })
  // `{ [employeeId]: { method, erp_bank_account_id, erp_cash_account_id, account_label } }`.
  // Keyed by the stringified id so a numeric id from one caller and a string from another
  // name the same person.
  const [overrides, setOverrides] = useState({})
  const [exceptionCheque, setExceptionCheque] = useState(EMPTY_EXCEPTION_CHEQUE)
  const [adviceRef, setAdviceRef] = useState('')
  const [adviceId, setAdviceId] = useState('')
  // 'SELECT' — pick people freely, the batch is whatever was ticked.
  // 'ADVICE'  — the letter *is* the batch: its schedule decides who is paid.
  const [sourceMode, setSourceMode] = useState('SELECT')
  const [adviceLines, setAdviceLines] = useState([])
  const [adviceDetail, setAdviceDetail] = useState(null)
  const [adviceLoading, setAdviceLoading] = useState(false)
  // The batch as it was before a letter was attached, so the × puts it back.
  const [batchSnapshot, setBatchSnapshot] = useState(null)
  // A step to land back on once the step list changes (attaching drops Amounts).
  const [stayOnStep, setStayOnStep] = useState(null)
  const [generateOpen, setGenerateOpen] = useState(false)
  // `{ [employeeId]: '12500.00' }` — only for people paid part of what they are owed.
  // Absent means "their whole outstanding balance", which is also what is sent for them.
  const [amounts, setAmounts] = useState({})
  const [bulkPercent, setBulkPercent] = useState('')
  const [bulkFixed, setBulkFixed] = useState('')
  // Which part of the list is shown: who is in the batch, who could still be added, or
  // everyone. Opens on the batch when the caller arrived with people already ticked.
  const [listView, setListView] = useState('all')

  const rosterRows = roster || employees

  // ISSUED and DRAFT. A draft is issued by the batch that pays it (`issue_bank_advice`),
  // in the same transaction, so a refused batch leaves it a draft. A DISBURSED one has
  // already been settled, and the server refuses it outright rather than overwriting the
  // batch that settled it.
  const payableAdvices = useMemo(() => attachableAdvices(advices), [advices])

  // The list endpoint serialises no lines on purpose — a year of letters would be
  // thousands of rows — so who the bank was told to pay is only on the detail.
  useEffect(() => {
    if (sourceMode !== 'ADVICE' || !adviceId) {
      setAdviceLines([])
      setAdviceDetail(null)
      return
    }
    let cancelled = false
    setAdviceLoading(true)
    bankAdviceApi.get(adviceId)
      .then((data) => {
        if (cancelled) return
        setAdviceLines(data?.lines || [])
        setAdviceDetail(data || null)
      })
      .catch(() => {
        if (cancelled) return
        setAdviceLines([])
        setAdviceDetail(null)
      })
      .finally(() => { if (!cancelled) setAdviceLoading(false) })
    return () => { cancelled = true }
  }, [sourceMode, adviceId])

  // In advice mode the rows *are* the letter's lines, enriched from the roster for the two
  // things a document snapshot cannot know: whether they have since been paid, and what
  // they are owed now. Built from the advice rather than filtered out of `employees`
  // because the record sheet passes only the ticked rows — a list filtered from that prop
  // would silently drop anyone on the letter who was not already selected.
  const adviceRows = useMemo(() => {
    const known = new Map(rosterRows.map((e) => [String(e.id), e]))
    return adviceLines.map((line) => {
      const match = known.get(String(line.employee)) || {}
      // A line already paid under this letter pays nothing more, so it is shown as paid
      // and cannot be ticked — the server refuses it too.
      const settled = isLineSettled(line)
      return {
        id: line.employee,
        employee_full_name: line.employee_name || match.employee_full_name || line.employee,
        is_paid: match.is_paid === true || settled,
        advice_settled: settled,
        on_hold: match.on_hold === true,
        hold_reason: match.hold_reason || '',
        net_salary: match.net_salary ?? line.amount,
        amount_paid: match.amount_paid ?? '0',
        outstanding: match.outstanding ?? match.net_salary ?? line.amount,
        // What is *left* on the line: a letter split across batches pays each line once.
        advice_amount: adviceRowAmount(line),
        advice_line_amount: line.amount,
        // The letter advises less than is owed — a part-payment advice.
        is_part_line: !settled && match.outstanding != null
          && adviceRowAmount(line) < parseFloat(match.outstanding) - 0.001,
        location_name: match.location_name || line.project_code || 'Unassigned',
        payment_method: match.payment_method || '',
      }
    })
  }, [adviceLines, rosterRows])

  const rows = sourceMode === 'ADVICE' ? adviceRows : employees

  const unpaid = useMemo(() => rows.filter(isPayable), [rows])

  const allowOverride = settings?.allow_method_override !== false

  // Only the steps this batch actually has decisions for. Exceptions disappears when the
  // company has turned overrides off — offering a step that cannot do anything is worse
  // than not offering it.
  const steps = useMemo(
    () => STEPS.filter((step) => {
      if (step.key === 'employees') return !lockSelection
      if (step.key === 'exceptions') return allowOverride
      // A payment against an advice pays exactly what the letter says.
      if (step.key === 'amounts') return allowPartial && sourceMode !== 'ADVICE'
      return true
    }),
    [allowOverride, allowPartial, sourceMode, lockSelection],
  )
  const step = steps[stepIndex] || steps[0]

  // Attaching or detaching a letter adds or drops the Amounts step; stay where we were.
  useEffect(() => {
    if (!stayOnStep) return
    setStepIndex(stepIndexOf(steps, stayOnStep))
    setStayOnStep(null)
  }, [steps, stayOnStep])

  useEffect(() => {
    if (!show) return
    setStepIndex(0)
    setSearch('')
    setLocationFilter('')
    setOverrides({})
    setExceptionCheque(EMPTY_EXCEPTION_CHEQUE)
    setAdviceRef('')
    setAmounts(initialAmounts ? { ...initialAmounts } : {})
    setBulkPercent('')
    setBulkFixed('')
    setListView(initialSelection?.length ? 'selected' : 'all')
    const openOnAdvice = initialMode === 'ADVICE' && Boolean(initialAdviceId)
    setAdviceId(openOnAdvice ? String(initialAdviceId) : '')
    setSourceMode(openOnAdvice ? 'ADVICE' : 'SELECT')
    setAdviceLines([])
    setAdviceDetail(null)
    setBatchSnapshot(null)
    setStayOnStep(null)
    setGenerateOpen(false)
    setPaymentDate(todayLocal())
    // Everyone not yet paid, which is the batch nine times in ten.
    // Seeded from the `employees` prop rather than from `unpaid`: `unpaid` now derives
    // from `rows`, which depends on `sourceMode`, so depending on it here fed this reset
    // its own output — switching to advice mode changed `unpaid`, which re-ran this
    // effect, which set `sourceMode` back to SELECT. The radio would not stay switched.
    const preselected = initialSelection ? new Set(initialSelection.map(String)) : null
    setSelectedIds(new Set(employees
      .filter((e) => isPayable(e) && (!preselected || preselected.has(String(e.id))))
      .map((e) => e.id)))
    // PER_EMPLOYEE is a real setting meaning "no batch-wide method — use each employee's
    // own". It is not a method the picker can show, so the modal opens on CASH and says so
    // in the hint; leaving the batch method unset is what actually sends PER_EMPLOYEE.
    const configured = settings?.default_payment_method
    setPayment({
      method: (configured && configured !== 'PER_EMPLOYEE') ? configured : 'CASH',
      erp_bank_account_id: settings?.default_erp_bank_account_id || '',
      erp_cash_account_id: settings?.default_cash_account_id || '',
      cheque_mode: 'CONSOLIDATED',
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, employees, settings])

  // The reference for a letter opened on directly, once the list of advices is known.
  useEffect(() => {
    if (!show || sourceMode !== 'ADVICE' || !adviceId || adviceRef) return
    const chosen = (advices || []).find((advice) => String(advice.id) === String(adviceId))
    if (chosen) setAdviceRef(chosen.reference_no || '')
  }, [show, sourceMode, adviceId, adviceRef, advices])

  // Seeded from the letter the moment its lines arrive. Anyone on it who has already been
  // paid is left unticked rather than dropped, so a batch that finishes a part-paid advice
  // still shows what the letter covers.
  useEffect(() => {
    if (sourceMode !== 'ADVICE') return
    setSelectedIds(new Set(adviceRows.filter(isPayable).map((e) => e.id)))
  }, [sourceMode, adviceRows])

  const locations = useMemo(() => {
    const seen = new Map()
    rows.forEach((e) => {
      if (!seen.has(e.location_name)) seen.set(e.location_name, 0)
      seen.set(e.location_name, seen.get(e.location_name) + 1)
    })
    return Array.from(seen.entries()).sort((a, b) => a[0].localeCompare(b[0]))
  }, [rows])

  // Typo-tolerant, as the employee list searches: "toton" finds Tutan.
  const visible = useMemo(() => fuzzyFilter(
    rows.filter((e) => !locationFilter || e.location_name === locationFilter),
    search,
    employeeSearchFields,
  ), [rows, search, locationFilter])

  const visibleUnpaid = useMemo(() => visible.filter(isPayable), [visible])

  const listCounts = useMemo(() => ({
    selected: visible.filter((e) => selectedIds.has(e.id)).length,
    available: visibleUnpaid.filter((e) => !selectedIds.has(e.id)).length,
    all: visible.length,
  }), [visible, visibleUnpaid, selectedIds])

  const listed = useMemo(() => {
    if (listView === 'selected') return visible.filter((e) => selectedIds.has(e.id))
    if (listView === 'available') return visibleUnpaid.filter((e) => !selectedIds.has(e.id))
    return visible
  }, [listView, visible, visibleUnpaid, selectedIds])

  const selected = useMemo(
    () => unpaid.filter((e) => selectedIds.has(e.id)), [unpaid, selectedIds])

  // What each selected person is paid by *this* batch: the letter's line in advice mode,
  // the typed part-payment where there is one, and otherwise everything still owed.
  const payAmountOf = useCallback((row) => {
    if (sourceMode === 'ADVICE' && row.advice_amount != null) return parseFloat(row.advice_amount) || 0
    const typed = amounts[String(row.id)]
    if (typed !== undefined && typed !== '' && !amountError(typed, row)) return parseFloat(typed)
    return outstandingOf(row)
  }, [sourceMode, amounts])

  const selectedTotal = useMemo(
    () => selected.reduce((total, row) => total + payAmountOf(row), 0),
    [selected, payAmountOf])

  const partialRows = useMemo(
    () => selected.filter((row) => payAmountOf(row) < outstandingOf(row) - 0.001),
    [selected, payAmountOf])

  const amountErrors = useMemo(() => {
    if (sourceMode === 'ADVICE') return {}
    const errors = {}
    selected.forEach((row) => {
      const message = amountError(amounts[String(row.id)], row)
      if (message) errors[String(row.id)] = message
    })
    return errors
  }, [selected, amounts, sourceMode])

  const setAmount = useCallback((id, value) => {
    setAmounts((prev) => ({ ...prev, [String(id)]: value }))
  }, [])

  /** Pay the same share of what each selected person is owed. */
  const applyPercent = useCallback(() => {
    const percent = parseFloat(bulkPercent)
    if (!(percent > 0 && percent <= 100)) return
    setAmounts((prev) => {
      const next = { ...prev }
      selected.forEach((row) => {
        const owed = outstandingOf(row)
        next[String(row.id)] = owed > 0 ? String(round2(owed * percent / 100).toFixed(2)) : ''
      })
      return next
    })
  }, [bulkPercent, selected])

  /** Pay the same sum to each selected person, never more than they are owed. */
  const applyFixed = useCallback(() => {
    const fixed = parseFloat(bulkFixed)
    if (!(fixed > 0)) return
    setAmounts((prev) => {
      const next = { ...prev }
      selected.forEach((row) => {
        const owed = outstandingOf(row)
        next[String(row.id)] = owed > 0 ? String(round2(Math.min(fixed, owed)).toFixed(2)) : ''
      })
      return next
    })
  }, [bulkFixed, selected])

  const toggle = useCallback((id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  const toggleVisible = useCallback((checked) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      visibleUnpaid.forEach((e) => {
        if (checked) next.add(e.id)
        else next.delete(e.id)
      })
      return next
    })
  }, [visibleUnpaid])

  // ── exceptions ────────────────────────────────────────────────────────────

  const setOverride = useCallback((employeeId, patch) => {
    setOverrides((prev) => {
      const key = String(employeeId)
      return { ...prev, [key]: { ...(prev[key] || {}), ...patch } }
    })
  }, [])

  const removeOverride = useCallback((employeeId) => {
    setOverrides((prev) => {
      const next = { ...prev }
      delete next[String(employeeId)]
      return next
    })
  }, [])

  const addException = useCallback((employeeId) => {
    if (!employeeId) return
    // Opens on a method other than the batch's — an exception paid the same way as
    // everyone else is not an exception.
    const method = (PAYMENT_METHODS.find((m) => m.value !== payment.method)
      || PAYMENT_METHODS[0]).value
    setOverride(employeeId, {
      method, erp_bank_account_id: '', erp_cash_account_id: '', account_label: '',
    })
  }, [payment.method, setOverride])

  const overrideOf = useCallback((employee) => overrides[String(employee.id)], [overrides])
  const isException = useCallback((employee) => Boolean(overrideOf(employee)?.method), [overrideOf])

  // Only the exceptions still in the batch. Unticking somebody keeps their exception in
  // state — ticking them again brings it back — but it is never submitted for a person
  // who is not being paid, which the server would refuse.
  const exceptionRows = useMemo(
    () => selected
      .filter((employee) => isException(employee))
      .map((employee) => ({ employee, override: overrideOf(employee) })),
    [selected, isException, overrideOf])

  const exceptionCandidates = useMemo(
    () => selected
      .filter((employee) => !isException(employee))
      .map((employee) => ({
        value: String(employee.id),
        label: `${employee.id} — ${employee.employee_full_name}`,
      })),
    [selected, isException])

  const { data: bankAccountsData, isLoading: bankAccountsLoading } = useQuery({
    queryKey: ['payroll-bank-accounts', companyId],
    queryFn: () => payrollPaymentSources.bankAccounts(companyId),
    enabled: Boolean(show && companyId),
    staleTime: 5 * 60 * 1000,
  })
  const bankAccountOptions = useMemo(() => bankAccountsData?.results || [], [bankAccountsData])

  const { data: cashAccountsData, isLoading: cashAccountsLoading } = useQuery({
    queryKey: ['payroll-cash-accounts', companyId],
    queryFn: () => payrollPaymentSources.cashAccounts(companyId),
    enabled: Boolean(show && companyId),
    staleTime: 5 * 60 * 1000,
  })
  const cashAccountOptions = useMemo(() => cashAccountsData?.results || [], [cashAccountsData])

  const { data: chequeBooksData, isLoading: chequeBooksLoading } = useQuery({
    queryKey: ['payroll-cheque-books', companyId],
    queryFn: () => payrollPaymentSources.chequeBooks(companyId, null),
    enabled: Boolean(show && companyId),
    staleTime: 5 * 60 * 1000,
  })
  const chequeBookOptions = useMemo(() => chequeBooksData?.results || [], [chequeBooksData])

  const fetchBankAccounts = useCallback(
    (searchText) => payrollPaymentSources.bankAccounts(companyId, searchText), [companyId])
  const fetchCashAccounts = useCallback(
    (searchText) => payrollPaymentSources.cashAccounts(companyId, searchText), [companyId])
  const fetchChequeBooks = useCallback(
    (searchText) => payrollPaymentSources.chequeBooks(companyId, null, searchText), [companyId])

  const methodOf = useCallback(
    (employee) => overrideOf(employee)?.method
      || payment.method
      || employee.payment_method
      || 'BANK',
    [overrideOf, payment.method],
  )

  const byMethod = useMemo(() => {
    const groups = new Map()
    selected.forEach((employee) => {
      const key = methodOf(employee)
      const group = groups.get(key) || { count: 0, total: 0 }
      group.count += 1
      group.total += payAmountOf(employee)
      groups.set(key, group)
    })
    return Array.from(groups.entries())
  }, [selected, methodOf, payAmountOf])

  const byLocation = useMemo(() => {
    const groups = new Map()
    selected.forEach((employee) => {
      const key = employee.location_name || 'Unassigned'
      const group = groups.get(key) || { count: 0, total: 0 }
      group.count += 1
      group.total += payAmountOf(employee)
      groups.set(key, group)
    })
    return Array.from(groups.entries()).sort((a, b) => a[0].localeCompare(b[0]))
  }, [selected, payAmountOf])

  // Batch cheques and exception cheques are written from different books, so each has its
  // own requirement — a bank batch with one cheque exception needs the exception book only.
  const batchChequeEmployees = useMemo(
    () => selected.filter((e) => !isException(e) && methodOf(e) === 'CHEQUE'),
    [selected, isException, methodOf])
  const exceptionChequeEmployees = useMemo(
    () => selected.filter((e) => isException(e) && methodOf(e) === 'CHEQUE'),
    [selected, isException, methodOf])
  const batchChequeCount = batchChequeEmployees.length
  const exceptionChequeCount = exceptionChequeEmployees.length

  // ── cheque pages ──────────────────────────────────────────────────────────
  // Which page of the book each cheque is written on, chosen on the Payment and Exceptions
  // steps. Handed out in batch order, lowest page first (labels keep the page order).
  const batchPerEmployee = payment.cheque_mode === 'PER_EMPLOYEE'
  const pageOrder = (labels) => Object.keys(labels || {}).map((id) => ({ id }))

  const batchLeafAssignments = useMemo(() => (batchPerEmployee
    ? assignLeaves(batchChequeEmployees, payment.cheque_leaf_ids,
      pageOrder(payment.cheque_leaf_labels))
    : {}), [batchPerEmployee, batchChequeEmployees, payment.cheque_leaf_ids,
    payment.cheque_leaf_labels])
  const exceptionLeafAssignments = useMemo(
    () => assignLeaves(exceptionChequeEmployees, exceptionCheque.cheque_leaf_ids,
      pageOrder(exceptionCheque.cheque_leaf_labels)),
    [exceptionChequeEmployees, exceptionCheque.cheque_leaf_ids,
      exceptionCheque.cheque_leaf_labels])

  const leafProblem = useMemo(() => {
    if (batchChequeCount > 0 && payment.cheque_book_id) {
      if (batchPerEmployee) {
        const problem = leafSelectionError(payment.cheque_leaf_ids, batchChequeCount)
        if (problem) return `Payment step: ${problem}`
      } else if (!payment.cheque_leaf_id) {
        return 'Payment step: choose the cheque page.'
      }
    }
    if (exceptionChequeCount > 0 && exceptionCheque.cheque_book_id) {
      const problem = leafSelectionError(exceptionCheque.cheque_leaf_ids, exceptionChequeCount)
      if (problem) return `Exceptions step: ${problem}`
    }
    const batchPages = new Set([
      ...(batchPerEmployee ? (payment.cheque_leaf_ids || []) : [payment.cheque_leaf_id]),
    ].filter(Boolean).map(String))
    const clash = (exceptionCheque.cheque_leaf_ids || []).some((id) => batchPages.has(String(id)))
    if (batchChequeCount > 0 && exceptionChequeCount > 0 && clash) {
      return 'A batch cheque and an exception cheque are on the same page. Pick different pages.'
    }
    return null
  }, [batchChequeCount, exceptionChequeCount, batchPerEmployee, payment.cheque_book_id,
    payment.cheque_leaf_id, payment.cheque_leaf_ids, exceptionCheque.cheque_book_id,
    exceptionCheque.cheque_leaf_ids])

  /** Review rows: who is paid on which page. */
  const chequePageRows = useMemo(() => {
    const rowsOut = []
    if (batchChequeCount > 0 && !batchPerEmployee && payment.cheque_leaf_id) {
      rowsOut.push({
        key: 'batch',
        who: `One cheque · ${batchChequeCount} employee(s)`,
        page: payment.cheque_leaf_labels?.[payment.cheque_leaf_id] || '',
      })
    }
    const add = (employees, assignments, labels, tag) => employees.forEach((employee) => {
      const leafId = assignments[String(employee.id)]
      if (!leafId) return
      rowsOut.push({
        key: `${tag}-${employee.id}`,
        who: `${employee.id} — ${employee.employee_full_name}`,
        tag,
        page: labels?.[leafId] || '',
      })
    })
    if (batchPerEmployee) {
      add(batchChequeEmployees, batchLeafAssignments, payment.cheque_leaf_labels, 'Batch')
    }
    add(exceptionChequeEmployees, exceptionLeafAssignments,
      exceptionCheque.cheque_leaf_labels, 'Exception')
    return rowsOut
  }, [batchChequeCount, batchPerEmployee, payment.cheque_leaf_id, payment.cheque_leaf_labels,
    batchChequeEmployees, batchLeafAssignments, exceptionChequeEmployees,
    exceptionLeafAssignments, exceptionCheque.cheque_leaf_labels])

  const needsChequeBook = batchChequeCount > 0 && !payment.cheque_book_id
  const needsExceptionChequeBook = exceptionChequeCount > 0 && !exceptionCheque.cheque_book_id

  // Lines asking for more than is now owed — part of the salary was paid another way since
  // the letter was written. The server refuses the batch, so it is blocked here first.
  const staleLines = useMemo(
    () => selected.filter((e) => e.advice_amount != null
      && Number(e.advice_amount) > outstandingOf(e) + 0.001),
    [selected])

  const blockingReason = useMemo(() => {
    if (sourceMode === 'ADVICE' && !adviceId) return 'Pick the bank advice this batch pays.'
    if (sourceMode === 'ADVICE' && adviceLoading) return 'Loading the advice…'
    if (selected.length === 0) return 'Select at least one employee to disburse.'
    if (Object.keys(amountErrors).length > 0) {
      return `${Object.keys(amountErrors).length} amount(s) cannot be paid — fix them on the `
        + 'Amounts step.'
    }
    if (staleLines.length > 0) {
      return `${staleLines.length} line(s) on this advice ask for more than is still owed. `
        + 'Cancel the advice and raise a new one for what is left.'
    }
    if (!paymentDate) return 'Choose the payment date.'
    if (paymentDate > todayLocal()) return 'The payment date cannot be in the future.'
    if (needsChequeBook) {
      return 'This batch pays someone by cheque, so a cheque book is needed on the Payment '
        + 'step — the cheque number comes off its next free leaf.'
    }
    if (needsExceptionChequeBook) {
      return `${exceptionChequeCount} exception(s) are paid by cheque, so pick the cheque `
        + 'book they are written from on the Exceptions step.'
    }
    if (leafProblem) return leafProblem
    return null
  }, [sourceMode, adviceId, adviceLoading, selected.length, amountErrors, staleLines.length,
    paymentDate, needsChequeBook, needsExceptionChequeBook, exceptionChequeCount, leafProblem])

  const isLastStep = stepIndex === steps.length - 1

  // ── attaching a letter ────────────────────────────────────────────────────
  // Both pickers — the Employees step's and the Payment step's — go through these, so
  // they share one `sourceMode`/`adviceId` and can never disagree.

  /** Tie the batch to a letter. Its schedule becomes the batch. */
  const attachAdvice = useCallback((advice) => {
    if (!advice?.id) return
    if (sourceMode !== 'ADVICE') {
      setBatchSnapshot(snapshotBatch({ selectedIds, amounts, adviceRef }))
    }
    setSourceMode('ADVICE')
    setAdviceId(String(advice.id))
    setAdviceRef(advice.reference_no || '')
    setStayOnStep(step.key)
  }, [sourceMode, selectedIds, amounts, adviceRef, step.key])

  /** Switch to advice mode before a letter is picked (the Employees-step radio). */
  const enterAdviceMode = useCallback(() => {
    if (sourceMode === 'ADVICE') return
    setBatchSnapshot(snapshotBatch({ selectedIds, amounts, adviceRef }))
    setSourceMode('ADVICE')
    setStayOnStep(step.key)
  }, [sourceMode, selectedIds, amounts, adviceRef, step.key])

  /** The ×: put the batch back exactly as it was before the letter was attached. */
  const detachAdvice = useCallback(() => {
    if (lockAdvice) return
    const restored = restoreBatch(batchSnapshot)
    setSourceMode('SELECT')
    setAdviceId('')
    setAdviceLines([])
    setAdviceDetail(null)
    // Opened straight on a letter there is nothing to go back to: everyone payable.
    setSelectedIds(batchSnapshot
      ? restored.selectedIds
      : new Set(employees.filter(isPayable).map((e) => e.id)))
    setAmounts(restored.amounts)
    setAdviceRef(restored.adviceRef)
    setBatchSnapshot(null)
    setStayOnStep(step.key)
  }, [lockAdvice, batchSnapshot, employees, step.key])

  // Part-payments typed on the Amounts step, for a letter raised from this batch.
  const partAmountsForAdvice = useMemo(
    () => (sourceMode === 'ADVICE' ? {} : partialAmountsFor(selected, payAmountOf, outstandingOf)),
    [sourceMode, selected, payAmountOf])

  const handleAdviceGenerated = useCallback(async (advice) => {
    setGenerateOpen(false)
    try { await onAdvicesChanged?.() } catch { /* the list refresh is best-effort */ }
    attachAdvice(advice)
  }, [onAdvicesChanged, attachAdvice])

  const attachedAdvice = useMemo(() => {
    if (sourceMode !== 'ADVICE' || !adviceId) return null
    const listed = (advices || []).find((advice) => String(advice.id) === String(adviceId))
    return { ...(listed || {}), ...(adviceDetail || {}) }
  }, [sourceMode, adviceId, advices, adviceDetail])

  const attachedIsDraft = attachedAdvice?.status === 'DRAFT'
  const partLineCount = useMemo(
    () => (sourceMode === 'ADVICE' ? rows.filter((row) => row.is_part_line).length : 0),
    [sourceMode, rows])
  const canCreateAdvice = Boolean(runId) && !lockAdvice && sourceMode === 'SELECT'

  const handleSubmit = (e) => {
    if (e && e.preventDefault) e.preventDefault()
    if (!isLastStep) {
      setStepIndex((i) => Math.min(i + 1, steps.length - 1))
      return
    }
    if (blockingReason) return

    // Only the part-payments. Everyone else is paid their whole outstanding balance, which
    // is what the server does for anyone not named — so a full batch sends no `amounts`
    // at all and is exactly the request it always was.
    const partialAmounts = sourceMode === 'ADVICE' ? {} : Object.fromEntries(
      partialRows.map((row) => [String(row.id), payAmountOf(row).toFixed(2)]))

    onSubmit({
      employee_ids: selected.map((employee) => employee.id),
      payment_date: paymentDate,
      ...(Object.keys(partialAmounts).length ? { amounts: partialAmounts } : {}),
      disbursement: {
        method: payment.method,
        erp_bank_account_id: payment.erp_bank_account_id || null,
        erp_cash_account_id: payment.erp_cash_account_id || null,
        // The id is only ever sent from advice mode, where the batch *is* the letter's
        // schedule — so this modal cannot produce the mismatch the server refuses. The
        // reference goes on the voucher narration either way, and is the only thing
        // available when the letter was written outside the system.
        bank_advice_id: sourceMode === 'ADVICE' ? (adviceId || null) : null,
        bank_advice_ref: adviceRef || '',
        // A draft attached here is issued by this batch, in the same transaction.
        ...(sourceMode === 'ADVICE' && attachedIsDraft ? { issue_bank_advice: true } : {}),
        ...(batchChequeCount > 0 ? {
          cheque: {
            mode: payment.cheque_mode || 'CONSOLIDATED',
            cheque_book_id: payment.cheque_book_id || null,
            cheque_date: payment.cheque_date || paymentDate,
            payee_name: payment.cheque_mode === 'PER_EMPLOYEE' ? '' : (payment.payee_name || ''),
            is_post_dated: Boolean(payment.is_post_dated),
            // No cost centre: ERP books each employee's own and splits a consolidated
            // cheque over them.
            // The page(s) chosen; absent means the book's next free one.
            ...(!batchPerEmployee && payment.cheque_leaf_id
              ? { cheque_leaf_id: payment.cheque_leaf_id } : {}),
            ...(batchPerEmployee && Object.keys(batchLeafAssignments).length
              ? { leaf_assignments: batchLeafAssignments } : {}),
          },
        } : {}),
        ...(exceptionChequeCount > 0 ? {
          exception_cheque: {
            cheque_book_id: exceptionCheque.cheque_book_id || null,
            erp_bank_account_id: exceptionCheque.erp_bank_account_id || null,
            cheque_date: exceptionCheque.cheque_date || paymentDate,
            is_post_dated: Boolean(exceptionCheque.is_post_dated),
            ...(Object.keys(exceptionLeafAssignments).length
              ? { leaf_assignments: exceptionLeafAssignments } : {}),
          },
        } : {}),
        // Only the account that belongs to the method is sent: a cash exception naming a
        // bank account left over from before its method changed would be refused, or worse,
        // quietly carried onto the payslip.
        overrides: exceptionRows.map(({ employee, override }) => ({
          employee_id: employee.id,
          method: override.method,
          erp_bank_account_id: override.method === 'BANK'
            ? (override.erp_bank_account_id || null) : null,
          erp_cash_account_id: override.method === 'CASH'
            ? (override.erp_cash_account_id || null) : null,
        })),
      },
    })
  }

  const submitLabel = submitting
    ? 'Disbursing…'
    : (isLastStep ? `Disburse ${formatCurrency(selectedTotal)}` : 'Continue')

  return (
    <>
    <AppModal
      // Stepped aside while a bank advice is being raised, then brought back. Hidden
      // here rather than through `show`: the reset effect keys on `show`, so the batch
      // the user built survives the round trip.
      show={show && !generateOpen}
      onHide={onHide}
      title={title}
      size="lg"
      onSubmit={handleSubmit}
      submitLabel={submitLabel}
      submitVariant="success"
      submitting={submitting}
      submitDisabled={submitting || (isLastStep && Boolean(blockingReason))
        || (step.key === 'employees' && selected.length === 0)
        || (step.key === 'amounts' && Object.keys(amountErrors).length > 0)}
    >
      {/* ── Step rail ─────────────────────────────────────────────────────── */}
      <div className="d-flex flex-wrap align-items-center gap-2 mb-3 pb-3 border-bottom">
        {steps.map((s, index) => (
          <button
            key={s.key}
            type="button"
            // Backwards only. Stepping forward past a decision leaves it on a default the
            // user never looked at, which for "which account does this leave from" is not a
            // default anyone should get by accident.
            onClick={() => index < stepIndex && setStepIndex(index)}
            disabled={index > stepIndex}
            className={`btn btn-sm d-flex align-items-center gap-1 ${
              index === stepIndex ? 'btn-primary'
                : index < stepIndex ? 'btn-soft-primary' : 'btn-light text-muted'}`}>
            <IconifyIcon icon={s.icon} />
            <span className="fs-12">{s.label}</span>
          </button>
        ))}
        <span className="ms-auto fs-12 text-muted">
          <strong className="text-body">{selected.length}</strong> selected ·{' '}
          <strong className="text-body font-monospace">{formatCurrency(selectedTotal)}</strong>
        </span>
      </div>

      {/* ── 1. Employees ──────────────────────────────────────────────────── */}
      {step.key === 'employees' && (
        <>
          {/* The batch's source, chosen before anyone is picked.
              The advice picker used to sit on the Payment step, *after* the employees
              were chosen, so the letter and the batch were two independent selections
              that only agreed by luck — and the server had to refuse the ones that did
              not. Choosing the source first makes the mismatch unrepresentable: in
              advice mode the schedule *is* the batch. */}
          <div className="border rounded p-2 mb-3 bg-light">
            <div className="d-flex flex-wrap align-items-center gap-3 mb-2">
              <span className="fs-12 text-uppercase text-muted fw-semibold">Batch source</span>
              <Form.Check
                inline type="radio" id="disburse-src-select" name="disburse-source"
                label="Choose employees"
                disabled={lockAdvice}
                checked={sourceMode === 'SELECT'}
                onChange={detachAdvice}
              />
              {/* Disabled rather than hidden when no letter has been issued: a control
                  that is simply absent teaches nobody why the option is unavailable. */}
              <Form.Check
                inline type="radio" id="disburse-src-advice" name="disburse-source"
                label="From a bank advice"
                disabled={payableAdvices.length === 0}
                checked={sourceMode === 'ADVICE'}
                onChange={enterAdviceMode}
              />
            </div>
            <UniversalSearchableDropdown
              name="bank_advice_id"
              value={adviceId}
              disabled={sourceMode !== 'ADVICE' || lockAdvice}
              options={payableAdvices.map((advice) => ({
                value: String(advice.id),
                label: adviceOptionLabel(advice, formatCurrency),
              }))}
              onChange={(e) => {
                const chosen = payableAdvices.find(
                  (advice) => String(advice.id) === e.target.value)
                if (chosen) attachAdvice(chosen)
                else detachAdvice()
              }}
              showIcon={false}
              placeholder={payableAdvices.length === 0
                ? 'No issued or draft advice for this run'
                : 'Pick the letter this batch pays'}
            />
            <Form.Text muted>
              {sourceMode === 'ADVICE'
                ? 'The letter is the batch: the bank was instructed to pay exactly these '
                  + 'people, and the server refuses a batch naming anybody else.'
                : 'Pays a free selection. To tie a batch to a letter, pick the letter '
                  + 'here first — that way the two can never disagree about who was paid.'}
            </Form.Text>
            {sourceMode === 'ADVICE' && adviceLoading && (
              <div className="text-muted fs-12 mt-1">Loading the advice…</div>
            )}
          </div>

          <Row className="g-2 mb-2">
            <Col md={7}>
              <Form.Control
                size="sm"
                placeholder="Search by name or employee ID…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </Col>
            <Col md={5}>
              <GlobalDropdown
                options={locations.map(([name, count]) => ({ value: name, label: `${name} (${count})` }))}
                value={locationFilter || null}
                onChange={(val) => setLocationFilter(val ?? '')}
                placeholder="All locations"
                showLabel={false}
                isClearable
                searchable={false}
                size="sm"
              />
            </Col>
          </Row>

          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2 px-2 py-2 bg-light rounded fs-12">
            <div className="d-flex align-items-center gap-3">
              <button
                type="button"
                className="btn btn-link btn-sm p-0 text-decoration-none fs-12"
                disabled={visibleUnpaid.length === 0}
                onClick={() => toggleVisible(false)}>
                <IconifyIcon icon="solar:close-square-broken" className="me-1" />
                {locationFilter ? `Deselect all in ${locationFilter}` : 'Deselect all'}
              </button>
              <button
                type="button"
                className="btn btn-link btn-sm p-0 text-decoration-none fs-12"
                disabled={visibleUnpaid.length === 0}
                onClick={() => toggleVisible(true)}>
                <IconifyIcon icon="solar:check-square-broken" className="me-1" />
                {locationFilter ? `Select all unpaid in ${locationFilter}` : 'Select all unpaid'}
              </button>
            </div>
            <span className="text-muted">
              {visible.length} shown · {unpaid.length} payable of {rows.length}
              {rows.some((e) => e.on_hold) && ` · ${rows.filter((e) => e.on_hold).length} on hold`}
            </span>
          </div>

          <div className="d-flex flex-wrap gap-1 mb-2" role="group" aria-label="Which employees to list">
            {[
              ['selected', 'Selected', 'solar:check-circle-broken', 'success'],
              ['available', 'Not selected', 'solar:add-circle-broken', 'primary'],
              ['all', 'Everyone', 'solar:users-group-rounded-broken', 'secondary'],
            ].map(([key, label, icon, tone]) => (
              <button
                key={key}
                type="button"
                aria-pressed={listView === key}
                className={`btn btn-sm rounded-pill d-inline-flex align-items-center gap-1 ${
                  listView === key ? `btn-${tone}` : 'btn-light border'}`}
                onClick={() => setListView(key)}>
                <IconifyIcon icon={icon} />
                {label}
                <span className={`badge rounded-pill ms-1 ${listView === key ? 'bg-white text-dark' : 'bg-secondary-subtle text-muted'}`}>
                  {listCounts[key]}
                </span>
              </button>
            ))}
          </div>

          <div className="border rounded overflow-auto" style={{ maxHeight: 320 }}>
            <Table hover size="sm" className="mb-0 fs-13 align-middle">
              <tbody>
                {listed.length === 0 && (
                  <tr>
                    <td className="text-center text-muted py-4">
                      {listView === 'selected' && 'Nobody is selected yet — pick people from "Not selected".'}
                      {listView === 'available' && 'Everyone who can be paid is already selected.'}
                      {listView === 'all' && 'No employees match this filter.'}
                    </td>
                  </tr>
                )}
                {listed.map((employee) => (
                  <tr key={employee.id}>
                    <td style={{ width: 36 }}>
                      <Form.Check
                        type="checkbox"
                        checked={selectedIds.has(employee.id)}
                        onChange={() => toggle(employee.id)}
                        disabled={!isPayable(employee)}
                      />
                    </td>
                    <td>
                      <span className="font-monospace fw-semibold">{employee.id}</span>
                      <span className="text-muted ms-2">{employee.employee_full_name}</span>
                    </td>
                    <td className="text-muted">{employee.location_name}</td>
                    <td className="text-end font-monospace">
                      {formatCurrency(outstandingOf(employee))}
                      {parseFloat(employee.amount_paid) > 0 && !employee.is_paid && (
                        <div className="text-muted fs-11">
                          of {formatCurrency(employee.net_salary)}
                        </div>
                      )}
                    </td>
                    <td className="text-end" style={{ width: 110 }}>
                      {employee.is_paid && (
                        <Badge bg="success-subtle" className="text-success fs-10">
                          {employee.payment_method
                            ? `Paid · ${methodLabel(employee.payment_method)}`
                            : 'Paid'}
                        </Badge>
                      )}
                      {!employee.is_paid && employee.on_hold && (
                        <Badge bg="danger-subtle" className="text-danger fs-10"
                          title={employee.hold_reason || 'Salary on hold'}>
                          <IconifyIcon icon="solar:hand-stars-broken" className="me-1" />
                          On hold
                        </Badge>
                      )}
                      {!employee.is_paid && !employee.on_hold
                        && parseFloat(employee.amount_paid) > 0 && (
                        <Badge bg="warning-subtle" className="text-warning fs-10">
                          Part paid
                        </Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        </>
      )}

      {/* ── 2. Amounts ────────────────────────────────────────────────────── */}
      {step.key === 'amounts' && (
        <>
          <p className="text-muted fs-13 mb-2">
            Everyone is paid what they are still owed unless you enter less. A part-payment
            posts its own voucher now and leaves the rest owed for a later batch; the salary
            only counts as paid once the last part is.
          </p>

          <div className="d-flex flex-wrap align-items-end gap-2 mb-2 px-2 py-2 bg-light rounded fs-12">
            <div>
              <Form.Label className="fs-11 text-uppercase text-muted fw-semibold mb-1">
                % of what is owed
              </Form.Label>
              <div className="d-flex gap-1">
                <Form.Control
                  size="sm" type="number" min="1" max="100" step="1"
                  style={{ width: 90 }} placeholder="50"
                  value={bulkPercent}
                  onChange={(e) => setBulkPercent(e.target.value)}
                />
                <AppButton size="sm" variant="soft-primary" onClick={applyPercent}
                  disabled={!(parseFloat(bulkPercent) > 0 && parseFloat(bulkPercent) <= 100)}>
                  Apply
                </AppButton>
              </div>
            </div>
            <div>
              <Form.Label className="fs-11 text-uppercase text-muted fw-semibold mb-1">
                Fixed amount each
              </Form.Label>
              <div className="d-flex gap-1">
                <Form.Control
                  size="sm" type="number" min="0.01" step="0.01"
                  style={{ width: 120 }} placeholder="10000"
                  value={bulkFixed}
                  onChange={(e) => setBulkFixed(e.target.value)}
                />
                <AppButton size="sm" variant="soft-primary" onClick={applyFixed}
                  disabled={!(parseFloat(bulkFixed) > 0)}>
                  Apply
                </AppButton>
              </div>
            </div>
            <AppButton size="sm" variant="soft-secondary" className="ms-auto"
              icon="solar:restart-broken" onClick={() => setAmounts({})}
              disabled={Object.keys(amounts).length === 0}>
              Pay everyone in full
            </AppButton>
          </div>

          <div className="border rounded overflow-auto" style={{ maxHeight: 340 }}>
            <Table size="sm" className="mb-0 fs-13 align-middle">
              <thead className="table-light position-sticky top-0">
                <tr>
                  <th>Employee</th>
                  <th className="text-end">Net</th>
                  <th className="text-end">Paid so far</th>
                  <th className="text-end">Owed</th>
                  <th className="text-end" style={{ width: 150 }}>Pay now</th>
                  <th className="text-end">Left after</th>
                </tr>
              </thead>
              <tbody>
                {selected.map((employee) => {
                  const key = String(employee.id)
                  const owed = outstandingOf(employee)
                  const payNow = payAmountOf(employee)
                  const error = amountErrors[key]
                  return (
                    <tr key={employee.id}>
                      <td>
                        <span className="font-monospace fw-semibold">{employee.id}</span>
                        <span className="text-muted ms-2">{employee.employee_full_name}</span>
                      </td>
                      <td className="text-end font-monospace">{formatCurrency(employee.net_salary)}</td>
                      <td className="text-end font-monospace text-muted">
                        {formatCurrency(employee.amount_paid || 0)}
                      </td>
                      <td className="text-end font-monospace">{formatCurrency(owed)}</td>
                      <td className="text-end">
                        <Form.Control
                          size="sm" type="number" min="0.01" step="0.01"
                          className="text-end font-monospace"
                          isInvalid={Boolean(error)}
                          disabled={submitting || owed <= 0}
                          placeholder={owed.toFixed(2)}
                          value={amounts[key] ?? ''}
                          onChange={(e) => setAmount(employee.id, e.target.value)}
                        />
                        {error && <div className="text-danger fs-11 mt-1">{error}</div>}
                      </td>
                      <td className={`text-end font-monospace ${owed - payNow > 0.001 ? 'text-warning' : 'text-muted'}`}>
                        {formatCurrency(Math.max(0, owed - payNow))}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </Table>
          </div>
          <div className="d-flex justify-content-between fs-12 text-muted mt-2">
            <span>
              {partialRows.length > 0
                ? `${partialRows.length} of ${selected.length} paid in part`
                : 'Everyone paid in full'}
            </span>
            <span>
              Paying <strong className="text-body font-monospace">{formatCurrency(selectedTotal)}</strong>
            </span>
          </div>
        </>
      )}

      {/* ── 3. Payment ────────────────────────────────────────────────────── */}
      {step.key === 'payment' && (
        <>
          <Row className="g-3 mb-3">
            <Col md={6}>
              <Form.Label className="fs-13">Payment Date</Form.Label>
              <UniversalDatePicker
                value={paymentDate}
                max={todayLocal()}
                isInvalid={paymentDate > todayLocal()}
                onChange={(e) => setPaymentDate(e.target.value)}
              />
              <Form.Text muted>Becomes the voucher date: the ledger date the disbursement voucher posts on, and the month its voucher number is issued in.</Form.Text>
            </Col>
            {/* The bank advice this batch pays, if any. Pick one, raise one from this
                very batch, or leave it free-text (a letter written outside the system).
                Attaching makes the letter's schedule the batch — the same advice mode
                the Employees step's picker turns on — so the letter and the payment can
                never name two different sets of people. The × puts the batch back. */}
            <Col xs={12}>
              <Form.Label className="fs-13">Bank Advice</Form.Label>
              {attachedAdvice ? (
                <div className="border rounded p-2 d-flex flex-wrap align-items-center gap-2 bg-light">
                  <IconifyIcon icon="solar:letter-broken" className="fs-18 text-primary" />
                  <span className="font-monospace fw-semibold">
                    {attachedAdvice.reference_no || adviceRef || '…'}
                  </span>
                  {attachedAdvice.status && (
                    <Badge bg={attachedIsDraft ? 'secondary' : 'info'} className="fw-normal">
                      {attachedIsDraft ? 'Draft' : (attachedAdvice.status_display || attachedAdvice.status)}
                    </Badge>
                  )}
                  <span className="text-muted fs-12">
                    {adviceLoading
                      ? 'Loading…'
                      : `${(attachedAdvice.lines || adviceLines).length} employee(s) · `
                        + formatCurrency(attachedAdvice.total_amount || 0)}
                  </span>
                  {!lockAdvice && (
                    <button
                      type="button"
                      className="btn btn-sm btn-link text-danger ms-auto p-0"
                      title="Remove the advice — back to the batch you chose"
                      aria-label="Remove bank advice"
                      disabled={submitting}
                      onClick={detachAdvice}>
                      <IconifyIcon icon="solar:close-circle-broken" className="fs-20" />
                    </button>
                  )}
                </div>
              ) : (
                <div className="d-flex flex-wrap gap-2 align-items-start">
                  <div className="flex-grow-1" style={{ minWidth: 240 }}>
                    <UniversalSearchableDropdown
                      name="payment_bank_advice_id"
                      value=""
                      options={payableAdvices.map((advice) => ({
                        value: String(advice.id),
                        label: adviceOptionLabel(advice, formatCurrency),
                      }))}
                      onChange={(e) => {
                        const chosen = payableAdvices.find(
                          (advice) => String(advice.id) === e.target.value)
                        if (chosen) attachAdvice(chosen)
                      }}
                      disabled={submitting || lockAdvice || payableAdvices.length === 0}
                      showIcon={false}
                      placeholder={payableAdvices.length === 0
                        ? 'No issued or draft advice for this run'
                        : 'Pay against a bank advice…'}
                    />
                  </div>
                  {canCreateAdvice && (
                    <AppButton
                      variant="soft-primary"
                      icon="solar:add-circle-broken"
                      disabled={submitting || selected.length === 0}
                      onClick={() => setGenerateOpen(true)}>
                      Create bank advice
                    </AppButton>
                  )}
                </div>
              )}
              <Form.Text muted>
                {attachedAdvice
                  ? (attachedIsDraft
                    ? 'Will be issued when you disburse. The letter is the batch: exactly '
                      + 'the people and amounts it instructs the bank to pay.'
                    : 'The letter is the batch: exactly the people and amounts it instructs '
                      + 'the bank to pay. It is marked disbursed once every line is paid.')
                  : 'Optional. Attach a letter to have it tracked and marked disbursed, or '
                    + 'create one from this batch — part-payments included.'}
              </Form.Text>
              {attachedAdvice && partLineCount > 0 && (
                <Alert variant="info" className="fs-12 mt-2 mb-0 py-2">
                  <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                  {partLineCount} line(s) on this advice pay part of what is owed. The rest
                  stays outstanding for a later batch.
                </Alert>
              )}
              {attachedAdvice && batchSnapshot
                && Object.keys(batchSnapshot.amounts || {}).length > 0 && (
                <Alert variant="warning" className="fs-12 mt-2 mb-0 py-2">
                  <IconifyIcon icon="solar:danger-triangle-broken" className="me-1" />
                  The amounts now come from the advice. Your part-payments are kept and come
                  back if you remove it.
                </Alert>
              )}
            </Col>
            {!attachedAdvice && (
              <Col md={6}>
                <Form.Label className="fs-13">Bank Advice Reference</Form.Label>
                <Form.Control
                  value={adviceRef}
                  onChange={(e) => setAdviceRef(e.target.value)}
                  placeholder="Optional — appears on the voucher narration"
                />
                <Form.Text muted>
                  Narration only — for a letter written outside the system.
                </Form.Text>
              </Col>
            )}
          </Row>

          <PaymentMethodFields
            value={payment}
            onChange={setPayment}
            companyId={companyId}
            sources={payrollPaymentSources}
            showChequeMode
            leafCount={batchChequeCount}
            defaultDate={paymentDate}
            disabled={submitting || !allowOverride}
            methodHint={allowOverride
              ? 'Applies to everyone in this batch except the exceptions added on the next step.'
              : 'This company requires payroll to be disbursed by the configured method.'}
          />

          {!allowOverride && (
            <Alert variant="secondary" className="fs-12 mt-3 mb-0 py-2">
              <IconifyIcon icon="solar:lock-keyhole-broken" className="me-1" />
              Method and account are fixed in Payroll Disbursement Settings for this company.
            </Alert>
          )}
        </>
      )}

      {/* ── 4. Exceptions ─────────────────────────────────────────────────── */}
      {step.key === 'exceptions' && (
        <>
          <p className="text-muted fs-13 mb-2">
            Everyone in this batch is paid by{' '}
            <strong className="text-body">{methodLabel(payment.method)}</strong>. Add only
            the people paid differently — most batches have none, so this step is usually
            a pass.
          </p>

          <UniversalSearchableDropdown
            label="Add Exception"
            name="add_exception"
            value=""
            options={exceptionCandidates}
            onChange={(e) => addException(e.target.value)}
            disabled={submitting || exceptionCandidates.length === 0}
            placeholder={exceptionCandidates.length === 0
              ? 'Everyone selected is already an exception'
              : 'Search a selected employee to pay differently'}
            showIcon={false}
          />

          <div className="mt-3">
            {exceptionRows.length === 0 ? (
              <div className="border rounded text-center text-muted fs-13 py-4">
                No exceptions.
              </div>
            ) : (
              <div className="border rounded overflow-auto" style={{ maxHeight: 300 }}>
                <Table size="sm" className="mb-0 fs-13 align-middle">
                  <thead className="table-light">
                    <tr>
                      <th>Employee</th>
                      <th style={{ width: 150 }}>Method</th>
                      <th style={{ minWidth: 220 }}>Paid From</th>
                      <th className="text-end" style={{ width: 110 }}>Net</th>
                      <th style={{ width: 70 }} />
                    </tr>
                  </thead>
                  <tbody>
                    {exceptionRows.map(({ employee, override }) => (
                      <tr key={employee.id}>
                        <td>
                          <span className="font-monospace fw-semibold">{employee.id}</span>
                          <span className="text-muted ms-2">{employee.employee_full_name}</span>
                          <div className="text-muted fs-11">{employee.location_name}</div>
                        </td>
                        <td>
                          <GlobalDropdown
                            options={PAYMENT_METHODS}
                            value={override.method}
                            disabled={submitting}
                            onChange={(val) => val && setOverride(employee.id, {
                              method: val,
                              erp_bank_account_id: '',
                              erp_cash_account_id: '',
                              account_label: '',
                            })}
                            showLabel={false}
                            isClearable={false}
                            searchable={false}
                            size="sm"
                          />
                        </td>
                        <td>
                          {override.method === 'CHEQUE' ? (
                            <span className="text-muted fs-12">Exception cheque book, below</span>
                          ) : (
                            <UniversalSearchableDropdown
                              // Remounted per method: a bank list and a cash list are
                              // different option sets, and a stale label would lie.
                              key={`${employee.id}-${override.method}`}
                              name={`exception_account_${employee.id}`}
                              value={override.method === 'CASH'
                                ? (override.erp_cash_account_id || '')
                                : (override.erp_bank_account_id || '')}
                              valueKey="id" labelKey="label"
                              options={override.method === 'CASH'
                                ? cashAccountOptions : bankAccountOptions}
                              loading={override.method === 'CASH'
                                ? cashAccountsLoading : bankAccountsLoading}
                              fetchOptions={override.method === 'CASH'
                                ? fetchCashAccounts : fetchBankAccounts}
                              onChange={(e, row) => setOverride(employee.id, {
                                [override.method === 'CASH'
                                  ? 'erp_cash_account_id' : 'erp_bank_account_id']: e.target.value,
                                account_label: row?.label || '',
                              })}
                              disabled={submitting || !companyId}
                              placeholder={override.method === 'CASH'
                                ? 'Company default cash account'
                                : 'Company default bank account'}
                              showIcon={false}
                            />
                          )}
                        </td>
                        <td className="text-end font-monospace">
                          {formatCurrency(payAmountOf(employee))}
                        </td>
                        <td className="text-end">
                          <button
                            type="button"
                            className="btn btn-link btn-sm p-0 text-danger text-decoration-none fs-12"
                            disabled={submitting}
                            onClick={() => removeOverride(employee.id)}>
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            )}
          </div>

          {exceptionChequeCount > 0 && (
            <div className="border rounded p-3 mt-3 bg-light-subtle">
              <div className="small text-muted mb-3">
                <IconifyIcon icon="solar:bill-check-broken" className="me-1" />
                {exceptionChequeCount} exception(s) are paid by cheque — one cheque each, made
                out to the employee, on the pages chosen below.
              </div>
              <Row className="g-3">
                <Col md={6}>
                  <UniversalSearchableDropdown
                    label="Cheque Book" required name="exception_cheque_book_id"
                    value={exceptionCheque.cheque_book_id}
                    valueKey="id" labelKey="label"
                    options={chequeBookOptions}
                    loading={chequeBooksLoading}
                    fetchOptions={fetchChequeBooks}
                    // The book decides the account the cheques are drawn on.
                    onChange={(e, row) => setExceptionCheque((current) => ({
                      ...current,
                      cheque_book_id: e.target.value,
                      erp_bank_account_id: row?.bank_account_id ? String(row.bank_account_id) : '',
                      cheque_leaf_ids: [],
                      cheque_leaf_labels: {},
                    }))}
                    disabled={submitting || !companyId}
                    placeholder="Select a cheque book"
                    emptyPlaceholder="No active cheque book with free leaves"
                    showIcon={false}
                  />
                </Col>
                <Col md={6}>
                  <Form.Label>Cheque Date</Form.Label>
                  <UniversalDatePicker
                    value={exceptionCheque.cheque_date || paymentDate}
                    onChange={(e) => setExceptionCheque((current) => ({
                      ...current, cheque_date: e.target.value,
                    }))}
                    disabled={submitting}
                  />
                </Col>
                {exceptionCheque.cheque_book_id && (
                  <Col md={6}>
                    <ChequeLeafPicker
                      companyId={companyId}
                      chequeBookId={exceptionCheque.cheque_book_id}
                      sources={payrollPaymentSources}
                      multiple
                      count={exceptionChequeCount}
                      value={exceptionCheque.cheque_leaf_ids}
                      onChange={(next, labels) => setExceptionCheque((current) => ({
                        ...current, cheque_leaf_ids: next, cheque_leaf_labels: labels,
                      }))}
                      disabled={submitting}
                    />
                  </Col>
                )}
                <Col xs={12}>
                  <Form.Check
                    type="switch" id="exception-cheque-post-dated"
                    label="Post-dated cheques"
                    checked={Boolean(exceptionCheque.is_post_dated)}
                    onChange={(e) => setExceptionCheque((current) => ({
                      ...current, is_post_dated: e.target.checked,
                    }))}
                    disabled={submitting}
                  />
                </Col>
              </Row>
            </div>
          )}
        </>
      )}

      {/* ── 5. Review ─────────────────────────────────────────────────────── */}
      {step.key === 'review' && (
        <>
          <Row className="g-3">
            <Col md={6}>
              <div className="border rounded p-3 h-100">
                <div className="fs-11 text-uppercase text-muted fw-semibold mb-2">
                  By method
                </div>
                <Table size="sm" className="mb-0 fs-13">
                  <tbody>
                    {byMethod.map(([method, group]) => (
                      <tr key={method}>
                        <td>{methodLabel(method)}</td>
                        <td className="text-muted text-end">{group.count}</td>
                        <td className="text-end font-monospace">
                          {formatCurrency(group.total)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            </Col>
            <Col md={6}>
              <div className="border rounded p-3 h-100">
                <div className="fs-11 text-uppercase text-muted fw-semibold mb-2">
                  By location
                </div>
                <div className="overflow-auto" style={{ maxHeight: 200 }}>
                  <Table size="sm" className="mb-0 fs-13">
                    <tbody>
                      {byLocation.map(([location, group]) => (
                        <tr key={location}>
                          <td>{location}</td>
                          <td className="text-muted text-end">{group.count}</td>
                          <td className="text-end font-monospace">
                            {formatCurrency(group.total)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </div>
              </div>
            </Col>
          </Row>

          {chequePageRows.length > 0 && (
            <div className="border rounded p-3 mt-3">
              <div className="fs-11 text-uppercase text-muted fw-semibold mb-2">
                Cheque pages
              </div>
              <div className="overflow-auto" style={{ maxHeight: 200 }}>
                <Table size="sm" className="mb-0 fs-13">
                  <tbody>
                    {chequePageRows.map((row) => (
                      <tr key={row.key}>
                        <td>
                          {row.who}
                          {row.tag === 'Exception' && (
                            <Badge bg="warning" className="ms-2 fw-normal">Exception</Badge>
                          )}
                        </td>
                        <td className="text-end font-monospace">{row.page || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            </div>
          )}

          {/* Who, not just how much: the last thing checked before money moves. Replaces
              the separate exceptions table — an exception is a row here, tagged and
              filterable, with the account it is paid from on its second line. */}
          <DisbursementReviewList
            rows={selected}
            payAmountOf={payAmountOf}
            owedOf={outstandingOf}
            methodOf={methodOf}
            isException={isException}
            searchFields={employeeSearchFields}
            sourceOf={(employee) => {
              const override = overrideOf(employee)
              if (!override) return ''
              return override.method === 'CHEQUE'
                ? 'exception cheque book'
                : (override.account_label || 'company default')
            }}
          />

          {partialRows.length > 0 && (
            <Alert variant="warning" className="fs-12 mt-3 mb-0 py-2">
              <IconifyIcon icon="solar:wallet-money-broken" className="me-1" />
              {partialRows.length} employee(s) are paid only part of what they are owed. Their
              salary stays unpaid — and their payslip unsent — until the rest is paid.
            </Alert>
          )}

          <div className="d-flex justify-content-between align-items-center border rounded p-3 mt-3 bg-light">
            <div>
              <div className="fs-11 text-uppercase text-muted fw-semibold">Total</div>
              <div className="text-muted fs-12">
                {selected.length} employee(s) · {paymentDate}
                {partialRows.length > 0 && ` · ${partialRows.length} part-payment(s)`}
                {exceptionRows.length > 0 && ` · ${exceptionRows.length} exception(s)`}
              </div>
            </div>
            <h4 className="mb-0 font-monospace fw-bold text-success">
              {formatCurrency(selectedTotal)}
            </h4>
          </div>

          {sourceMode === 'ADVICE' && (
            <Alert variant="secondary" className="fs-12 mt-3 mb-0 py-2">
              <IconifyIcon icon="solar:document-text-broken" className="me-1" />
              Paying {selected.length} of {adviceRows.length} line(s) on {adviceRef}.
              {selected.length < adviceRows.length
                && ' The advice stays Issued until the rest are paid.'}
              {' '}Each line is paid exactly what the letter told the bank.
            </Alert>
          )}

          {blockingReason && (
            <Alert variant="warning" className="fs-12 mt-3 mb-0 py-2">
              <IconifyIcon icon="bx:error-circle" className="me-1" />
              {blockingReason}
            </Alert>
          )}

          <Alert variant="info" className="fs-12 mt-3 mb-0 py-2">
            <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
            The voucher posts first; nobody is marked paid unless it succeeds. It is created
            in <strong>Submitted</strong> status and moves no ledger balance until Accounting
            posts it, along with the bank transactions and cheques it carries.
          </Alert>
        </>
      )}

      {stepIndex > 0 && (
        <div className="mt-3">
          <AppButton
            variant="link"
            size="sm"
            icon="solar:arrow-left-broken"
            onClick={() => setStepIndex((i) => Math.max(i - 1, 0))}
            disabled={submitting}>
            Back to {steps[stepIndex - 1].label}
          </AppButton>
        </div>
      )}
    </AppModal>

    {/* Shown in place of the disburse window; closing it (done or cancelled) brings
        the disburse window back exactly as it was. */}
    {canCreateAdvice && (
      <GenerateBankAdviceModal
        show={show && generateOpen}
        onHide={() => setGenerateOpen(false)}
        payrollRun={{ id: runId, company: companyId }}
        initialSelection={selected.map((employee) => employee.id)}
        amounts={partAmountsForAdvice}
        offerIssue
        onGenerated={handleAdviceGenerated}
      />
    )}
    </>
  )
}

export default PayrollDisbursementModal
