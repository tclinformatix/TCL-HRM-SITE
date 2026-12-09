import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

vi.mock('@/components/wrappers/IconifyIcon', () => ({
  default: ({ icon }) => <span data-testid="icon" data-icon={icon} />,
}))

import MessFoodingDisbursementModal from '../modals/MessFoodingDisbursementModal'
import { messFoodingDisbursementApi } from '../../../utils/messFoodingDisbursementApi'
import { showToast } from '@/utils/toast'

const mount = async (element) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const wrap = (el) => <QueryClientProvider client={queryClient}>{el}</QueryClientProvider>
  const container = document.createElement('div')
  document.body.appendChild(container)
  const root = createRoot(container)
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
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
  await act(async () => {
    setter.call(input, value)
    input.dispatchEvent(new Event('input', { bubbles: true }))
    input.dispatchEvent(new Event('change', { bubbles: true }))
  })
}

const findButtonByText = (text) =>
  Array.from(document.body.querySelectorAll('.modal button')).find((btn) =>
    btn.textContent.includes(text),
  )

const sampleHeaderRecord = {
  pk: 42,
  status: 'Draft',
  mess_fooding_information: {
    company_name: 'Tanvir Constructions Limited',
    location_name: 'Head Office',
  },
  pay_period_information: {
    id: 27,
    company: 1,
    company_name: 'Tanvir Constructions Limited',
    period_name: 'July 2026',
    start_date: '2026-07-01',
    end_date: '2026-07-31',
  },
}

describe('MessFoodingDisbursementModal (unified create & edit)', () => {
  let mounted

  beforeEach(() => {
    mounted = null
    vi.clearAllMocks()
  })

  afterEach(async () => {
    if (mounted) {
      await mounted.unmount()
      mounted = null
    }
    document.body.innerHTML = ''
    vi.restoreAllMocks()
  })

  it('renders create mode locked to parentRecord, validates amount, and submits mess_fooding_header payload', async () => {
    const onSubmit = vi.fn()

    mounted = await mount(
      <MessFoodingDisbursementModal
        show={true}
        onHide={vi.fn()}
        onSubmit={onSubmit}
        parentRecord={sampleHeaderRecord}
        preselectedCompany="1"
        initialHeader="42"
      />,
    )

    const modalText = document.body.querySelector('.modal-content').textContent
    expect(modalText).toContain('Add Mess Fooding Disbursement')
    expect(modalText).toContain('Head Office')
    expect(modalText).toContain('July 2026')

    const dateHiddenInput = document.body.querySelector('input[name="date"]')
    expect(dateHiddenInput.value).toBe('2026-07-01')

    const saveBtn = findButtonByText('Save Disbursement')
    expect(saveBtn).toBeTruthy()

    // Empty amount blocks submit without calling onSubmit
    await act(async () => {
      saveBtn.click()
    })
    expect(onSubmit).not.toHaveBeenCalled()

    const amountInput = document.body.querySelector('input[type="number"]')
    await setInputValue(amountInput, '12500.50')

    await act(async () => {
      saveBtn.click()
    })

    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(onSubmit).toHaveBeenCalledWith({
      mess_fooding_header: 42,
      date: '2026-07-01',
      amount: '12500.50',
    })
  })

  it('loads headers in standalone create mode and aligns date within selected header pay period', async () => {
    const onSubmit = vi.fn()
    const getUtilsSpy = vi
      .spyOn(messFoodingDisbursementApi, 'getUtils')
      .mockResolvedValue({
        mess_fooding_header: [
          {
            id: 88,
            mess_fooding__location__name: 'Gazipur Site',
            pay_period__period_name: 'August 2026',
            pay_period__start_date: '2026-08-01',
            pay_period__end_date: '2026-08-31',
            status: 'Draft',
          },
        ],
      })

    mounted = await mount(
      <MessFoodingDisbursementModal
        show={true}
        onHide={vi.fn()}
        onSubmit={onSubmit}
        companies={[{ id: 1, name: 'TCL' }, { id: 2, name: 'Other Co' }]}
        preselectedCompany="1"
      />,
    )

    await vi.waitFor(() => {
      expect(getUtilsSpy).toHaveBeenCalledWith({
        mess_fooding_header: 'true',
        company_id: '1',
      })
      const dd = document.body.querySelector('[data-name="mess_fooding_header"] .form-control')
      expect(dd).toBeTruthy()
      expect(dd.textContent).not.toContain('Loading')
    })

    const headerDropdown = document.body.querySelector('[data-name="mess_fooding_header"] .form-control')
    await act(async () => {
      headerDropdown.click()
    })
    const optionBtn = Array.from(document.body.querySelectorAll('[data-guide-popup="true"] button'))
      .find((b) => b.textContent.includes('Gazipur Site - August 2026'))
    expect(optionBtn).toBeTruthy()
    await act(async () => {
      optionBtn.click()
    })

    const dateHiddenInput = document.body.querySelector('input[name="date"]')
    expect(dateHiddenInput.value).toBe('2026-08-01')

    const amountInput = document.body.querySelector('input[type="number"]')
    await setInputValue(amountInput, '7500')

    await act(async () => {
      findButtonByText('Save Disbursement').click()
    })

    expect(onSubmit).toHaveBeenCalledWith({
      mess_fooding_header: 88,
      date: '2026-08-01',
      amount: '7500',
    })
  })

  it('renders edit mode when record is passed, warns on out-of-bounds date, and submits update payload without header', async () => {
    const onSubmit = vi.fn()

    mounted = await mount(
      <MessFoodingDisbursementModal
        show={true}
        onHide={vi.fn()}
        onSubmit={onSubmit}
        parentRecord={sampleHeaderRecord}
        record={{
          pk: 9,
          date: '2026-06-30',
          amount: '4200.00',
        }}
      />,
    )

    const modalText = document.body.querySelector('.modal-content').textContent
    expect(modalText).toContain('Edit Mess Fooding Disbursement')
    expect(modalText).toContain('Head Office')
    expect(modalText).toContain('Draft')

    const updateBtn = findButtonByText('Update Disbursement')
    expect(updateBtn).toBeTruthy()

    // Out-of-period date triggers warning toast and aborts submit
    await act(async () => {
      updateBtn.click()
    })
    expect(showToast).toHaveBeenCalledWith(expect.stringContaining('cannot be before'), 'warning')
    expect(onSubmit).not.toHaveBeenCalled()

    // Rerender with an in-bounds record and submit
    await mounted.rerender(
      <MessFoodingDisbursementModal
        show={true}
        onHide={vi.fn()}
        onSubmit={onSubmit}
        parentRecord={sampleHeaderRecord}
        record={{
          pk: 9,
          date: '2026-07-15',
          amount: '4200.00',
        }}
      />,
    )

    const amountInput = document.body.querySelector('input[type="number"]')
    expect(amountInput.value).toBe('4200.00')
    await setInputValue(amountInput, '4500')

    await act(async () => {
      findButtonByText('Update Disbursement').click()
    })

    expect(onSubmit).toHaveBeenCalledWith({
      date: '2026-07-15',
      amount: '4500',
    })
  })
})
