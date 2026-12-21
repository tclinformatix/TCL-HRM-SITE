import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

const toastSpy = vi.fn()

vi.mock('@/components/wrappers/IconifyIcon', () => ({
  default: ({ icon }) => <span data-testid="icon" data-icon={icon} />,
}))

vi.mock('@/utils/toast', () => ({
  showToast: (...args) => toastSpy(...args),
}))

import { BulkActionModal, LifecycleActionModal } from '@/components/modals'
import { buildStandardLifecycleFields } from '@/components/modals/LifecycleActionModal'
import { getPaymentLifecycleModalProps } from '@/app/(admin)/accounting/payment-management/utils/helper'
import { getVendorBillLifecycleModalProps } from '@/app/(admin)/procurement-management/vendor-bill/utils/helper'
import { getChequeLifecycleModalProps } from '@/app/(admin)/accounting/cheque-management/utils/helper'

const mount = async (element) => {
  const container = document.createElement('div')
  document.body.appendChild(container)
  const root = createRoot(container)
  await act(async () => {
    root.render(element)
  })
  return {
    container,
    rerender: async (next) => {
      await act(async () => {
        root.render(next)
      })
    },
    unmount: async () => {
      await act(async () => {
        root.unmount()
      })
      container.remove()
    },
  }
}

const setInputValue = async (el, value) => {
  const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  const setter = Object.getOwnPropertyDescriptor(proto, 'value').set
  await act(async () => {
    setter.call(el, value)
    el.dispatchEvent(new Event('input', { bubbles: true }))
    el.dispatchEvent(new Event('change', { bubbles: true }))
  })
}

describe('BulkActionModal', () => {
  afterEach(() => {
    document.body.innerHTML = ''
    vi.clearAllMocks()
  })

  it('requires mandatory comments, shows toast and closes when showResults is false', async () => {
    const onHide = vi.fn()
    const onSuccess = vi.fn()
    const onConfirm = vi.fn().mockResolvedValue({
      showResults: false,
      toastMessage: 'Approved 1 item(s).',
    })

    const view = await mount(
      <BulkActionModal
        show={true}
        onHide={onHide}
        action="reject"
        selectedRows={[{ id: 10, name: 'Tariq Hassan' }]}
        title="Bulk Reject Records"
        variant="danger"
        submitLabel="Reject Selected"
        previewColumns={[{ key: 'name', label: 'Employee', render: (r) => r.name }]}
        commentField={{
          label: 'Rejection Reason',
          required: true,
          requiredError: 'Reason is required.',
          placeholder: 'Enter reason...',
        }}
        onConfirm={onConfirm}
        onSuccess={onSuccess}
      />
    )

    expect(document.body.textContent).toContain('Bulk Reject Records')
    expect(document.body.textContent).toContain('Tariq Hassan')

    const submitBtn = document.body.querySelector('.modal button[type="submit"]')
    expect(submitBtn.disabled).toBe(true)

    const textarea = document.body.querySelector('.modal textarea')
    await setInputValue(textarea, 'Duplicate submission')
    expect(submitBtn.disabled).toBe(false)

    await act(async () => {
      submitBtn.click()
    })

    expect(onConfirm).toHaveBeenCalledWith({
      action: 'reject',
      rows: [{ id: 10, name: 'Tariq Hassan' }],
      comment: 'Duplicate submission',
    })
    expect(toastSpy).toHaveBeenCalledWith('Approved 1 item(s).', 'success')
    expect(onSuccess).toHaveBeenCalledTimes(1)
    expect(onHide).toHaveBeenCalledTimes(1)

    await view.unmount()
  })

  it('switches cleanly to the KPI summary and results table when showResults is true', async () => {
    const onHide = vi.fn()
    const onConfirm = vi.fn().mockResolvedValue({
      showResults: true,
      succeededCount: 1,
      failedCount: 1,
      items: [
        { id: 1, location: 'Dhaka', message: 'Submitted' },
        { id: 2, location: 'Sylhet', message: 'No collection entries' },
      ],
      toastMessage: 'Some headers could not be submitted.',
      toastVariant: 'warning',
    })

    const view = await mount(
      <BulkActionModal
        show={true}
        onHide={onHide}
        action="submit"
        selectedRows={[
          { pk: 1, location: 'Dhaka' },
          { pk: 2, location: 'Sylhet' },
        ]}
        title="Bulk Submit Headers"
        resultTitle="Bulk Submit Results"
        submitLabel="Submit Headers"
        previewColumns={[{ key: 'location', label: 'Location', render: (r) => r.location }]}
        resultColumns={[
          { key: 'location', label: 'Location', render: (item) => item.location },
          { key: 'message', label: 'Message', render: (item) => item.message },
        ]}
        onConfirm={onConfirm}
      />
    )

    const submitBtn = document.body.querySelector('.modal button[type="submit"]')
    await act(async () => {
      submitBtn.click()
    })

    expect(document.body.textContent).toContain('Bulk Submit Results')
    expect(document.body.textContent).toContain('Successful')
    expect(document.body.textContent).toContain('Failed')
    expect(document.body.textContent).toContain('No collection entries')
    expect(onHide).not.toHaveBeenCalled()

    await view.unmount()
  })

  it('extracts JSON API error details into inline validation state and toast', async () => {
    const onConfirm = vi.fn().mockRejectedValue(
      new Error(JSON.stringify({ detail: 'Period is already finalized.' }))
    )

    const view = await mount(
      <BulkActionModal
        show={true}
        onHide={vi.fn()}
        action="approve"
        selectedRows={[{ id: 1, name: 'Nadia' }]}
        title="Bulk Approve"
        submitLabel="Approve Selected"
        previewColumns={[{ key: 'name', label: 'Employee', render: (r) => r.name }]}
        commentField={{ label: 'Remarks', required: false }}
        onConfirm={onConfirm}
      />
    )

    const submitBtn = document.body.querySelector('.modal button[type="submit"]')
    await act(async () => {
      submitBtn.click()
    })

    expect(toastSpy).toHaveBeenCalledWith('Period is already finalized.', 'danger')
    expect(document.body.textContent).toContain('Period is already finalized.')

    await view.unmount()
  })
})

describe('LifecycleActionModal & module configs', () => {
  afterEach(() => {
    document.body.innerHTML = ''
    vi.clearAllMocks()
  })

  it('builds reverse fields and executes payment reverse via getPaymentLifecycleModalProps', async () => {
    const reverseSpy = vi.fn().mockResolvedValue({})
    const fakeApi = { payments: { cancel: vi.fn(), reverse: reverseSpy } }
    const onDone = vi.fn()
    const showAlert = vi.fn()
    const props = getPaymentLifecycleModalProps(fakeApi)

    const view = await mount(
      <LifecycleActionModal
        action={{
          key: 'reverse',
          needs: 'reverse',
          label: 'Reverse',
          payment: {
            id: 77,
            payment_no: 'PAY-0077',
            payment_date: '2026-11-20',
            amount: 15000,
            status: 'POSTED',
          },
        }}
        onHide={vi.fn()}
        onDone={onDone}
        showAlert={showAlert}
        {...props}
      />
    )

    expect(document.body.textContent).toContain('Reverse payment PAY-0077')
    expect(document.body.textContent).toContain('Posts a mirror entry and unwinds the AP settlement.')

    const textarea = document.body.querySelector('.modal textarea')
    await setInputValue(textarea, 'Duplicate posting')

    const submitBtn = document.body.querySelector('.modal button[type="submit"]')
    await act(async () => {
      submitBtn.click()
    })

    expect(reverseSpy).toHaveBeenCalledWith(77, {
      reversal_date: '2026-11-20',
      reason: 'Duplicate posting',
    })
    expect(showAlert).toHaveBeenCalledWith('Reverse done', 'success')
    expect(onDone).toHaveBeenCalledTimes(1)

    await view.unmount()
  })

  it('validates mandatory rejection reason via toast for vendor bills and submits payload', async () => {
    const rejectSpy = vi.fn().mockResolvedValue({})
    const fakeApi = { bills: { reject: rejectSpy, reverse: vi.fn(), submitApproval: vi.fn() } }
    const props = getVendorBillLifecycleModalProps(fakeApi)

    const view = await mount(
      <LifecycleActionModal
        action={{
          key: 'reject',
          needs: 'reject',
          label: 'Reject',
          bill: { id: 88, bill_no: 'BILL-0088', total_payable: 9200, status: 'PENDING_APPROVAL' },
        }}
        onHide={vi.fn()}
        onDone={vi.fn()}
        showAlert={vi.fn()}
        {...props}
      />
    )

    const submitBtn = document.body.querySelector('.modal button[type="submit"]')
    await act(async () => {
      submitBtn.click()
    })
    expect(rejectSpy).not.toHaveBeenCalled()
    expect(toastSpy).toHaveBeenCalledWith('A reason is required to reject.', 'danger')

    const textarea = document.body.querySelector('.modal textarea')
    await setInputValue(textarea, 'Wrong PO price')
    await act(async () => {
      submitBtn.click()
    })

    expect(rejectSpy).toHaveBeenCalledWith(88, {
      rejection_reason: 'Wrong PO price',
      reason: 'Wrong PO price',
    })

    await view.unmount()
  })

  it('handles cheque bounce numeric fee conversion and toast error reporting', async () => {
    const bounceSpy = vi.fn().mockRejectedValue(new Error('Cheque already settled'))
    const fakeApi = { cheques: { clear: vi.fn(), bounce: bounceSpy, stop: vi.fn(), cancel: vi.fn() } }
    const props = getChequeLifecycleModalProps(fakeApi)

    const view = await mount(
      <LifecycleActionModal
        action={{
          key: 'bounce',
          needs: 'bounce',
          label: 'Bounce',
          cheque: { id: 55, cheque_number: '998877', amount: 5000, status: 'PRESENTED' },
        }}
        onHide={vi.fn()}
        onDone={vi.fn()}
        showAlert={vi.fn()}
        {...props}
      />
    )

    expect(document.body.textContent).toContain('Bounce cheque #998877')

    const feeInput = document.body.querySelector('.modal input[type="number"]')
    await setInputValue(feeInput, '250.5')

    const noteArea = document.body.querySelector('.modal textarea')
    await setInputValue(noteArea, 'Returned unpaid')

    const submitBtn = document.body.querySelector('.modal button[type="submit"]')
    await act(async () => {
      submitBtn.click()
    })

    expect(bounceSpy).toHaveBeenCalledWith(55, {
      reason: 'INSUFFICIENT_FUNDS',
      note: 'Returned unpaid',
      fee_amount: 250.5,
    })
    expect(toastSpy).toHaveBeenCalledWith('Cheque already settled', 'danger')

    await view.unmount()
  })

  it('builds standard lifecycle field arrays cleanly via buildStandardLifecycleFields', () => {
    const reverseFields = buildStandardLifecycleFields({
      needs: 'reverse',
      actionLabel: 'Reverse',
      entityLabel: 'receipt',
      defaultDate: '2026-10-12',
      reversalHelpText: 'Unwinds AR',
      reasonRequired: false,
    })
    expect(reverseFields).toHaveLength(2)
    expect(reverseFields[0]).toMatchObject({
      name: 'reversal_date',
      type: 'date',
      defaultValue: '2026-10-12',
      helpText: 'Unwinds AR',
    })
    expect(reverseFields[1]).toMatchObject({
      name: 'reason',
      required: false,
      label: 'Reason (optional)',
    })
  })
})
