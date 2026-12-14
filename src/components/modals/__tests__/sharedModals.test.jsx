import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

vi.mock('@/components/wrappers/IconifyIcon', () => ({
  default: ({ icon }) => <span data-testid="icon" data-icon={icon} />,
}))

vi.mock('@/utils/toast', () => ({
  showToast: vi.fn(),
}))

import { StatusHistoryModal, BulkAssignEmployeesModal } from '@/components/modals'

const mount = async (element) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  })
  const container = document.createElement('div')
  document.body.appendChild(container)
  const root = createRoot(container)
  await act(async () => {
    root.render(<QueryClientProvider client={queryClient}>{element}</QueryClientProvider>)
  })
  return {
    container,
    unmount: async () => {
      await act(async () => {
        root.unmount()
      })
      queryClient.clear()
      container.remove()
    },
  }
}

describe('StatusHistoryModal', () => {
  afterEach(() => {
    document.body.innerHTML = ''
    vi.clearAllMocks()
  })

  it('fetches and displays document status and transaction logs', async () => {
    const fetchHistory = vi.fn().mockResolvedValue({
      current_status: 'Approved',
      rfq_no: 'RFQ-2026-014',
      transaction_log: [
        {
          id: 1,
          performed_at: '2026-12-01T10:00:00Z',
          performed_by_name: 'Alice Rahman',
          transaction_type_display: 'Approved',
          description: 'Approved by procurement lead',
          ip_address: '10.0.0.5',
        },
      ],
    })

    const view = await mount(
      <StatusHistoryModal
        show={true}
        onHide={vi.fn()}
        documentId={42}
        documentNo="RFQ-2026-014"
        documentLabel="RFQ Number"
        documentNoField="rfq_no"
        fetchHistory={fetchHistory}
      />
    )
    await act(async () => {})

    expect(fetchHistory).toHaveBeenCalledWith(42)
    expect(document.body.textContent).toContain('RFQ Number')
    expect(document.body.textContent).toContain('RFQ-2026-014')
    expect(document.body.textContent).toContain('Alice Rahman')
    expect(document.body.textContent).toContain('Approved by procurement lead')

    await view.unmount()
  })

  it('renders custom empty message when no logs are present', async () => {
    const fetchHistory = vi.fn().mockResolvedValue({
      current_status: 'Draft',
      po_no: 'PO-001',
      transaction_log: [],
    })

    const view = await mount(
      <StatusHistoryModal
        show={true}
        onHide={vi.fn()}
        documentId={9}
        documentLabel="PO Number"
        documentNoField="po_no"
        fetchHistory={fetchHistory}
        emptyText="Nothing logged yet."
      />
    )
    await act(async () => {})

    expect(document.body.textContent).toContain('PO-001')
    expect(document.body.textContent).toContain('Nothing logged yet.')

    await view.unmount()
  })
})

describe('BulkAssignEmployeesModal', () => {
  afterEach(() => {
    document.body.innerHTML = ''
    vi.clearAllMocks()
  })

  const companies = [
    { id: 1, name: 'TCL' },
    { id: 2, name: 'Subsidiary' },
  ]

  const sampleEmployees = {
    results: [
      {
        employee_id: 'EMP-001',
        employee_first_name: 'Nadia',
        employee_last_name: 'Karim',
        employee_designation__title: 'Engineer',
        employee_department__name: 'Civil',
      },
    ],
    next: null,
  }

  it('fetches designations and submits department payload in department mode', async () => {
    const fetchUtils = vi.fn().mockResolvedValue({
      employees: sampleEmployees,
      designations: [{ id: 10, title: 'Senior Engineer', designation_code: 'SE' }],
    })
    const onSubmit = vi.fn()

    const view = await mount(
      <BulkAssignEmployeesModal
        show={true}
        onHide={vi.fn()}
        onSubmit={onSubmit}
        targetType="department"
        targetEntity={{ id: 5, name: 'Operations', company: 1 }}
        fetchUtils={fetchUtils}
        companies={companies}
        preselectedCompany="1"
      />
    )
    await act(async () => {})

    expect(fetchUtils).toHaveBeenCalledWith({
      company_id: '1',
      employee: 'true',
      employees_page: 1,
      designation: 'true',
    })
    expect(document.body.textContent).toContain('Bulk Assign Employees to Operations')

    const trigger = document.body.querySelector('.universal-multi-select-dropdown .form-control')
    expect(trigger).toBeTruthy()
    await act(async () => {
      trigger.click()
    })
    expect(document.body.textContent).toContain('Nadia Karim')

    const itemRow = document.body.querySelector('.ums-option-row')
    expect(itemRow).toBeTruthy()
    await act(async () => {
      itemRow.click()
    })

    const submitBtn = Array.from(document.body.querySelectorAll('.modal button[type="submit"]'))[0]
    await act(async () => {
      submitBtn.click()
    })

    expect(onSubmit).toHaveBeenCalledWith({
      company_id: 1,
      department_id: 5,
      employee_ids: ['EMP-001'],
      designation_id: null,
    })

    await view.unmount()
  })

  it('fetches departments and submits designation payload in designation mode', async () => {
    const fetchUtils = vi.fn().mockResolvedValue({
      employees: sampleEmployees,
      departments: [{ id: 7, name: 'Finance', department_code: 'FIN' }],
    })
    const onSubmit = vi.fn()

    const view = await mount(
      <BulkAssignEmployeesModal
        show={true}
        onHide={vi.fn()}
        onSubmit={onSubmit}
        targetType="designation"
        targetEntity={{ id: 12, title: 'Site Manager', company: 1 }}
        fetchUtils={fetchUtils}
        companies={companies}
        preselectedCompany="1"
      />
    )
    await act(async () => {})

    expect(fetchUtils).toHaveBeenCalledWith({
      company_id: '1',
      employee: 'true',
      employees_page: 1,
      department: 'true',
    })
    expect(document.body.textContent).toContain('Bulk Assign Employees to Site Manager')

    const trigger = document.body.querySelector('.universal-multi-select-dropdown .form-control')
    expect(trigger).toBeTruthy()
    await act(async () => {
      trigger.click()
    })

    const itemRow = document.body.querySelector('.ums-option-row')
    expect(itemRow).toBeTruthy()
    await act(async () => {
      itemRow.click()
    })

    const submitBtn = Array.from(document.body.querySelectorAll('.modal button[type="submit"]'))[0]
    await act(async () => {
      submitBtn.click()
    })

    expect(onSubmit).toHaveBeenCalledWith({
      company_id: 1,
      designation_id: 12,
      employee_ids: ['EMP-001'],
      department_id: undefined,
    })

    await view.unmount()
  })
})
