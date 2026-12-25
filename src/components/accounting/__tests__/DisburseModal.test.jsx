import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

vi.mock('@/components/wrappers/IconifyIcon', () => ({
  default: ({ icon }) => <span data-testid="icon" data-icon={icon} />,
}))

import DisburseModal, { RowLabel, amountError } from '@/components/accounting/DisburseModal'
import PaymentMethodFields from '@/components/accounting/PaymentMethodFields'
import { todayDhaka } from '@/utils/dhakaDate'

const makeSources = () => ({
  bankAccounts: vi.fn().mockResolvedValue({
    results: [{ id: 11, label: 'Main Bank · 1001' }],
    next: null,
  }),
  cashAccounts: vi.fn().mockResolvedValue({
    results: [{ id: 21, label: 'C01 — Petty Cash' }],
    next: null,
  }),
  chequeBooks: vi.fn().mockResolvedValue({
    results: [{ id: 31, bank_account_id: 11, label: 'CB-01 · 10 leaves left' }],
    next: null,
  }),
  costCenters: vi.fn().mockResolvedValue({ results: [], next: null }),
})

const mount = async (element) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const container = document.createElement('div')
  document.body.appendChild(container)
  const root = createRoot(container)
  const wrap = (node) => (
    <QueryClientProvider client={queryClient}>
      {node}
    </QueryClientProvider>
  )
  await act(async () => {
    root.render(wrap(element))
  })
  return {
    container,
    rerender: async (nextElement) => {
      await act(async () => {
        root.render(wrap(nextElement))
      })
    },
    unmount: async () => {
      await act(async () => {
        root.unmount()
      })
      queryClient.clear()
      container.remove()
    },
  }
}

const setInputValue = async (input, value) => {
  const proto = input.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  const setter = Object.getOwnPropertyDescriptor(proto, 'value').set
  await act(async () => {
    setter.call(input, value)
    input.dispatchEvent(new Event('input', { bubbles: true }))
    input.dispatchEvent(new Event('change', { bubbles: true }))
  })
}

const selectDropdownOption = async (fieldName, optionText) => {
  const wrapper = document.body.querySelector(`[data-name="${fieldName}"]`)
  expect(wrapper).toBeTruthy()
  const trigger = wrapper.querySelector('.form-control')
  await act(async () => {
    trigger.click()
  })
  const buttons = Array.from(document.body.querySelectorAll('[data-guide-popup="true"] button'))
  const target = buttons.find((btn) => btn.textContent.includes(optionText))
  expect(target).toBeTruthy()
  await act(async () => {
    target.click()
  })
}

const findButtonByText = (text) =>
  Array.from(document.body.querySelectorAll('.modal button')).find((btn) =>
    btn.textContent.includes(text),
  )

describe('DisburseModal (unified single & bulk disbursement modal)', () => {
  let mounted

  beforeEach(() => {
    mounted = null
  })

  afterEach(async () => {
    if (mounted) {
      await mounted.unmount()
      mounted = null
    }
    document.body.innerHTML = ''
    vi.restoreAllMocks()
  })

  describe('amountError validation helper', () => {
    it('rejects empty, zero, negative, >2 decimals, and amounts exceeding outstanding', () => {
      expect(amountError('', 1000)).toBeTruthy()
      expect(amountError('0', 1000)).toBe('Must be more than zero.')
      expect(amountError('-50', 1000)).toBeTruthy()
      expect(amountError('10.123', 1000)).toBe('Enter an amount with up to 2 decimals.')
      expect(amountError('1000.01', 1000)).toContain('is left')
      expect(amountError('250.50', 1000)).toBeNull()
    })
  })

  describe('Single-record mode', () => {
    it('prefills outstanding amount and Dhaka local date, validates partial/invalid amounts, and submits single payload', async () => {
      const onConfirm = vi.fn()
      const sources = makeSources()

      mounted = await mount(
        <DisburseModal
          show={true}
          onHide={vi.fn()}
          onConfirm={onConfirm}
          title="Disburse Loan"
          companyId="7"
          sources={sources}
          subject={{
            outstanding: '5000.00',
            employeeName: 'Ayesha Rahman',
            employeeId: 'EMP-101',
          }}
        />,
      )

      const modalText = document.body.querySelector('.modal-content').textContent
      expect(modalText).toContain('Ayesha Rahman')
      expect(modalText).toContain('EMP-101')
      expect(modalText).toContain('5,000.00')

      const amountInput = document.body.querySelector('input[type="number"]')
      const dateInput = document.body.querySelector('input[name="disbursement_date"]')
      expect(amountInput.value).toBe('5000.00')
      expect(dateInput.value).toBe(todayDhaka())

      const submitBtn = findButtonByText('Confirm Disbursement')
      expect(submitBtn.disabled).toBe(false)

      // Zero amount should disable submit
      await setInputValue(amountInput, '0')
      expect(submitBtn.disabled).toBe(true)

      // Over-outstanding should disable submit
      await setInputValue(amountInput, '6000')
      expect(submitBtn.disabled).toBe(true)

      // Valid partial amount re-enables submit
      await setInputValue(amountInput, '2500.50')
      expect(submitBtn.disabled).toBe(false)

      const refInput = document.body.querySelector('input[placeholder="Your own reference"]')
      await setInputValue(refInput, 'REF-001')

      const remarksInput = document.body.querySelector('textarea')
      await setInputValue(remarksInput, 'First tranche')

      await act(async () => {
        submitBtn.click()
      })

      expect(onConfirm).toHaveBeenCalledTimes(1)
      expect(onConfirm).toHaveBeenCalledWith({
        disbursed_amount: '2500.50',
        disbursement_date: todayDhaka(),
        reference_no: 'REF-001',
        remarks: 'First tranche',
        payment_method: 'BANK',
        erp_bank_account_id: null,
        erp_cash_account_id: null,
        erp_cost_center_id: null,
      })
    })

    it('allows Payee Name and Cheque Number in single CHEQUE mode and requires a cheque book', async () => {
      const onConfirm = vi.fn()
      const sources = makeSources()

      mounted = await mount(
        <DisburseModal
          show={true}
          onHide={vi.fn()}
          onConfirm={onConfirm}
          companyId="7"
          sources={sources}
          defaultMethod="CHEQUE"
          subject={{
            outstanding: '3000',
            employeeName: 'Tariq Hasan',
            employeeId: 'EMP-202',
          }}
        />,
      )

      const modalContent = document.body.querySelector('.modal-content')
      expect(modalContent.textContent).toContain('Payee Name')
      expect(modalContent.textContent).toContain('Cheque Number')
      expect(modalContent.textContent).toContain('Choose a cheque book')

      const submitBtn = findButtonByText('Confirm Disbursement')
      expect(submitBtn.disabled).toBe(true)

      await selectDropdownOption('cheque_book_id', 'CB-01')
      expect(submitBtn.disabled).toBe(false)

      const payeeInput = document.body.querySelector('input[placeholder="Who the cheque is made out to"]')
      const chequeNoInput = document.body.querySelector('input[placeholder="Auto from next leaf if blank"]')
      await setInputValue(payeeInput, 'Tariq H.')
      await setInputValue(chequeNoInput, 'CHQ-7788')

      await act(async () => {
        submitBtn.click()
      })

      expect(onConfirm).toHaveBeenCalledWith(
        expect.objectContaining({
          payment_method: 'CHEQUE',
          erp_bank_account_id: '11',
          cheque: expect.objectContaining({
            cheque_book_id: '31',
            cheque_number: 'CHQ-7788',
            payee_name: 'Tariq H.',
            is_post_dated: false,
          }),
        }),
      )
    })
  })

  describe('Batch mode', () => {
    const sampleRows = [
      { id: 10, employeeName: 'Karim', employeeId: 'E-10', outstanding: '1000.00', periodName: 'July 2026' },
      { id: 20, employeeName: 'Nadia', employeeId: 'E-20', outstanding: '2000.00', periodName: 'August 2026' },
    ]

    it('hides dead Payee Name and Cheque Number inputs in batch CHEQUE mode and builds per-employee cheque items', async () => {
      const onDisburseBatch = vi.fn().mockResolvedValue({
        voucher_no: 'JV-901',
        items: [
          { id: 10, outcome: 'POSTED' },
          { id: 20, outcome: 'POSTED' },
        ],
      })
      const onFinished = vi.fn()
      const sources = makeSources()

      mounted = await mount(
        <DisburseModal
          show={true}
          onHide={vi.fn()}
          rows={sampleRows}
          onDisburseBatch={onDisburseBatch}
          sources={sources}
          companyId="7"
          noun="advance"
          title="Disburse Selected Advances"
          defaultMethod="CHEQUE"
          allowPartial
          onFinished={onFinished}
        />,
      )

      const modalContent = document.body.querySelector('.modal-content')
      // Dead single-cheque inputs must NOT appear in batch mode
      expect(modalContent.querySelector('input[placeholder="Who the cheque is made out to"]')).toBeNull()
      expect(modalContent.querySelector('input[placeholder="Auto from next leaf if blank"]')).toBeNull()
      expect(modalContent.textContent).toContain('One cheque per employee')
      expect(modalContent.textContent).toContain('2 leaves in all')

      // Select cheque book
      await selectDropdownOption('cheque_book_id', 'CB-01')

      // Edit first row partial amount
      const payNowInputs = modalContent.querySelectorAll('table input[type="number"]')
      expect(payNowInputs).toHaveLength(2)
      await setInputValue(payNowInputs[0], '400.00')

      const submitBtn = findButtonByText('Disburse 2 advances')
      expect(submitBtn.disabled).toBe(false)

      await act(async () => {
        submitBtn.click()
      })

      expect(onDisburseBatch).toHaveBeenCalledTimes(1)
      const [itemsArg, batchArg] = onDisburseBatch.mock.calls[0]
      expect(itemsArg).toEqual([
        {
          id: 10,
          disbursed_amount: '400.00',
          cheque: { cheque_number: '', cheque_date: todayDhaka(), payee_name: 'Karim' },
        },
        {
          id: 20,
          disbursed_amount: '2000.00',
          cheque: { cheque_number: '', cheque_date: todayDhaka(), payee_name: 'Nadia' },
        },
      ])
      expect(batchArg).toEqual({
        disbursement_date: todayDhaka(),
        reference_no: '',
        remarks: '',
        payment_method: 'CHEQUE',
        erp_bank_account_id: '11',
        erp_cash_account_id: null,
        erp_cost_center_id: null,
        cheque: { cheque_book_id: '31', is_post_dated: false },
      })
      expect(onFinished).toHaveBeenCalledTimes(1)

      // Results persist even when caller clears rows after onFinished
      await mounted.rerender(
        <DisburseModal
          show={true}
          onHide={vi.fn()}
          rows={[]}
          onDisburseBatch={onDisburseBatch}
          sources={sources}
          companyId="7"
          noun="advance"
          title="Disburse Selected Advances"
          defaultMethod="CHEQUE"
          allowPartial
          onFinished={onFinished}
        />,
      )

      expect(document.body.querySelector('.modal-content').textContent).toContain('2 of 2 disbursed.')
      expect(document.body.querySelector('.modal-content').textContent).toContain('Voucher JV-901')
      expect(findButtonByText('Close')).toBeTruthy()
    })

    it('reports per-item skips and batch failures accurately', async () => {
      const onDisburseBatch = vi.fn().mockRejectedValue(new Error('Ledger account closed'))

      mounted = await mount(
        <DisburseModal
          show={true}
          onHide={vi.fn()}
          rows={sampleRows}
          onDisburseBatch={onDisburseBatch}
          sources={makeSources()}
          companyId="7"
          noun="loan"
          defaultMethod="BANK"
        />,
      )

      const submitBtn = findButtonByText('Disburse 2 loans')
      await act(async () => {
        submitBtn.click()
      })

      const modalText = document.body.querySelector('.modal-content').textContent
      expect(modalText).toContain('0 of 2 disbursed.')
      expect(modalText).toContain('Ledger account closed')
    })

    it('reports per-item skipped outcomes separately from posted rows', async () => {
      const onDisburseBatch = vi.fn().mockResolvedValue({
        voucher_no: 'JV-902',
        items: [
          { id: 10, outcome: 'POSTED' },
          { id: 20, outcome: 'SKIPPED', detail: 'Already covered by JV-800' },
        ],
      })

      mounted = await mount(
        <DisburseModal
          show={true}
          onHide={vi.fn()}
          rows={sampleRows}
          onDisburseBatch={onDisburseBatch}
          sources={makeSources()}
          companyId="7"
          noun="loan"
          defaultMethod="BANK"
        />,
      )

      const submitBtn = findButtonByText('Disburse 2 loans')
      await act(async () => {
        submitBtn.click()
      })

      const modalText = document.body.querySelector('.modal-content').textContent
      expect(modalText).toContain('1 of 2 disbursed.')
      expect(modalText).toContain('Voucher JV-902')
      expect(modalText).toContain('Already covered by JV-800')
    })
  })

  describe('PaymentMethodFields backward compatibility', () => {
    it('still renders Payee Name for consolidated payroll cheque mode', async () => {
      mounted = await mount(
        <PaymentMethodFields
          value={{ method: 'CHEQUE', cheque_mode: 'CONSOLIDATED' }}
          onChange={vi.fn()}
          companyId="1"
          sources={makeSources()}
          showChequeMode={true}
          leafCount={2}
        />,
      )

      expect(mounted.container.querySelector('input[placeholder="Who the cheque is made out to"]')).toBeTruthy()
      expect(mounted.container.querySelector('input[placeholder="Auto from next leaf if blank"]')).toBeNull()
    })

    it('exports RowLabel for callers and tests', () => {
      expect(typeof RowLabel).toBe('function')
    })
  })
})
