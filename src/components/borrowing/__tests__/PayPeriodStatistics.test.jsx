import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), prefetch: vi.fn() }),
}))

vi.mock('@/components/wrappers/IconifyIcon', () => ({
  default: ({ icon }) => <span data-testid="icon" data-icon={icon} />,
}))

import PayPeriodStatistics from '@/components/borrowing/PayPeriodStatistics'

const mount = async (element) => {
  const container = document.createElement('div')
  document.body.appendChild(container)
  const root = createRoot(container)
  await act(async () => {
    root.render(element)
  })
  return {
    container,
    unmount: async () => {
      await act(async () => {
        root.unmount()
      })
      container.remove()
    },
  }
}

describe('Shared Borrowing PayPeriodStatistics', () => {
  afterEach(() => {
    document.body.innerHTML = ''
    vi.clearAllMocks()
  })

  it('renders error alert and invokes retry handler', async () => {
    const onRetry = vi.fn()
    const onClose = vi.fn()
    const view = await mount(
      <PayPeriodStatistics
        statistics={null}
        loading={false}
        error="Backend timeout"
        onRetry={onRetry}
        onClose={onClose}
      />
    )

    expect(view.container.textContent).toContain('Could not load pay period statistics')
    expect(view.container.textContent).toContain('Backend timeout')

    const retryBtn = Array.from(view.container.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Retry')
    )
    await act(async () => {
      retryBtn.click()
    })
    expect(onRetry).toHaveBeenCalledTimes(1)

    await view.unmount()
  })

  it('filters entries by search term and renders totals and links', async () => {
    const statistics = {
      pay_period: {
        name: 'November 2026',
        start_date: '2026-11-01',
        end_date: '2026-11-30',
      },
      is_processed: false,
      entries: [
        {
          id: 101,
          employee: {
            employee_id: 'E01',
            employee_full_name: 'Tariq Hassan',
            department: 'Engineering',
            designation: 'Lead Engineer',
            location: 'Dhaka HQ',
          },
          expected_amount: 5000,
          remaining_after: 15000,
        },
        {
          id: 102,
          employee: {
            employee_id: 'E02',
            employee_full_name: 'Farhana Akter',
            department: 'HR',
            designation: 'Executive',
            location: 'Chattogram',
          },
          expected_amount: 3000,
          remaining_after: 7000,
        },
      ],
    }

    const view = await mount(
      <PayPeriodStatistics
        statistics={statistics}
        loading={false}
        detailBasePath="/salary/salary-advance-management"
        recordPluralLabel="advances"
      />
    )

    expect(view.container.textContent).toContain('Repayment Analytics for November 2026')
    expect(view.container.textContent).toContain('Tariq Hassan')
    expect(view.container.textContent).toContain('Farhana Akter')

    const searchInput = view.container.querySelector('input[type="search"], input[placeholder*="Search"]')
    expect(searchInput).toBeTruthy()
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
    await act(async () => {
      setter.call(searchInput, 'Tariq')
      searchInput.dispatchEvent(new Event('input', { bubbles: true }))
      searchInput.dispatchEvent(new Event('change', { bubbles: true }))
    })

    expect(view.container.textContent).toContain('Showing 1 of 2 active advances')
    expect(view.container.textContent).toContain('Tariq Hassan')
    expect(view.container.textContent).not.toContain('Farhana Akter')

    await view.unmount()
  })
})
