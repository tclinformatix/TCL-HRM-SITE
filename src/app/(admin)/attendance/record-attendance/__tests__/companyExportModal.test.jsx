import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

vi.mock('@/components/wrappers/IconifyIcon', () => ({
  default: ({ icon }) => <span data-testid="icon" data-icon={icon} />,
}))

import CompanyExportModal from '../modals/CompanyExportModal'
import CustomRangeExportModal from '../modals/CustomRangeExportModal'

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

describe('Attendance Export Modals using global ExportDropdown', () => {
  afterEach(() => {
    document.body.innerHTML = ''
    vi.clearAllMocks()
  })

  it('renders daily, summarized, and calendar modes inside CompanyExportModal and triggers export', async () => {
    const onSubmit = vi.fn()
    const view = await mount(
      <CompanyExportModal
        show={true}
        onHide={vi.fn()}
        reportMode="calendar"
        companies={[{ id: 1, name: 'TCL' }]}
        selectedCompany="1"
        selectedDate="2026-11-15"
        uiPermissions={{ canExport: true, canExportExcel: true }}
        onSubmit={onSubmit}
      />
    )

    expect(document.body.textContent).toContain('Export Monthly Report - Calendar')
    expect(document.body.textContent).toContain('Monthly Calendar Report')
    expect(document.body.textContent).toContain('TCL')

    const exportToggle = document.body.querySelector('.custom-export-dropdown button')
    expect(exportToggle).toBeTruthy()
    await act(async () => {
      exportToggle.click()
    })

    const excelItem = Array.from(
      document.body.querySelectorAll('.custom-export-dropdown .dropdown-item')
    ).find((el) => el.textContent.includes('Export Excel'))
    expect(excelItem).toBeTruthy()
    await act(async () => {
      excelItem.click()
    })

    expect(onSubmit).toHaveBeenCalledWith({ format: 'excel' })
    await view.unmount()
  })

  it('disables ExportDropdown in CustomRangeExportModal until start and end dates are chosen', async () => {
    const onSubmit = vi.fn()
    const view = await mount(
      <CustomRangeExportModal
        show={true}
        onHide={vi.fn()}
        customRangeType="company"
        companies={[{ id: 1, name: 'TCL' }]}
        selectedCompany="1"
        uiPermissions={{ canExport: true, canExportExcel: false }}
        onSubmit={onSubmit}
      />
    )

    const exportToggle = document.body.querySelector('.custom-export-dropdown button')
    expect(exportToggle).toBeTruthy()
    expect(exportToggle.disabled).toBe(true)

    await view.unmount()
  })
})
