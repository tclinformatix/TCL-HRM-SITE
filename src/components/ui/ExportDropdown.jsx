import React from 'react'
import { Dropdown } from 'react-bootstrap'
import clsx from 'clsx'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const ExportDropdown = ({
  onExport,
  can = { export: true, excel_export: true },
  exportFormat = null,
  hasEmployeeList = false,
  variant = 'outline-primary',
  size = 'sm',
  disabled = false,
  label = 'Export',
  pill = true,
  className,
}) => {
  const hasExport = Boolean(can?.export)
  const hasExcel = Boolean(can?.excel_export)

  if (!hasExport && !hasExcel) return null

  return (
    <>
      <style
        dangerouslySetInnerHTML={{
          __html: `
        .custom-export-dropdown .dropdown-menu {
          border: 1px solid rgba(0, 0, 0, 0.08) !important;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1) !important;
          border-radius: 8px !important;
          padding: 4px !important;
          background-color: #ffffff !important;
          z-index: 1050 !important;
        }
        .custom-export-dropdown .dropdown-item {
          border-radius: 6px !important;
          padding: 6px 10px !important;
          font-size: 13px !important;
          font-weight: 500 !important;
          color: #374151 !important;
          display: flex !important;
          align-items: center !important;
          gap: 8px !important;
          transition: all 0.15s ease-in-out !important;
          border: none !important;
          background: transparent !important;
        }
        .custom-export-dropdown .dropdown-item:hover:not(:disabled) {
          background-color: rgba(96, 165, 250, 0.1) !important;
          color: #1d4ed8 !important;
          opacity: 1 !important;
        }
        .custom-export-dropdown .dropdown-item:disabled {
          opacity: 0.6 !important;
          cursor: not-allowed !important;
        }
        html[data-bs-theme='dark'] .custom-export-dropdown .dropdown-menu {
          background-color: #1f2937 !important;
          border-color: rgba(255, 255, 255, 0.08) !important;
        }
        html[data-bs-theme='dark'] .custom-export-dropdown .dropdown-item {
          color: #e5e7eb !important;
        }
        html[data-bs-theme='dark'] .custom-export-dropdown .dropdown-item:hover:not(:disabled) {
          background-color: rgba(96, 165, 250, 0.15) !important;
          color: #60a5fa !important;
        }
      `,
        }}
      />

      <Dropdown className="custom-export-dropdown">
        <Dropdown.Toggle
          as={AppButton}
          variant={variant}
          size={size}
          pill={pill}
          className={clsx('arrow-none d-inline-flex align-items-center gap-1', className)}
          disabled={disabled || Boolean(exportFormat)}
          loading={!!exportFormat}
        >
          <IconifyIcon icon="solar:download-minimalistic-broken" className="fs-16" />
          {label}
          <IconifyIcon icon="solar:alt-arrow-down-linear" className="fs-14" />
        </Dropdown.Toggle>
        <Dropdown.Menu>
          {/* PDF Option */}
          {hasExport && (
            hasEmployeeList ? (
              <>
                <Dropdown.Item onClick={() => onExport('pdf', false)} disabled={!!exportFormat}>
                  <IconifyIcon icon="solar:file-text-broken" className="me-1 text-danger" />
                  PDF (Summary Only)
                </Dropdown.Item>
                <Dropdown.Item onClick={() => onExport('pdf', true)} disabled={!!exportFormat}>
                  <IconifyIcon icon="solar:users-group-two-rounded-broken" className="me-1 text-danger" />
                  PDF (With Employee List)
                </Dropdown.Item>
              </>
            ) : (
              <Dropdown.Item onClick={() => onExport('pdf')} disabled={!!exportFormat}>
                <IconifyIcon icon="solar:file-text-broken" className="me-1 text-danger" />
                Export PDF
              </Dropdown.Item>
            )
          )}

          {/* Divider if both exist */}
          {hasExport && hasExcel && <Dropdown.Divider className="my-1" />}

          {/* Excel Option */}
          {hasExcel && (
            hasEmployeeList ? (
              <>
                <Dropdown.Item onClick={() => onExport('excel', false)} disabled={!!exportFormat}>
                  <IconifyIcon icon="solar:file-spreadsheet-broken" className="me-1 text-success" />
                  Excel (Summary Only)
                </Dropdown.Item>
                <Dropdown.Item onClick={() => onExport('excel', true)} disabled={!!exportFormat}>
                  <IconifyIcon icon="solar:users-group-two-rounded-broken" className="me-1 text-success" />
                  Excel (With Employee List)
                </Dropdown.Item>
              </>
            ) : (
              <Dropdown.Item onClick={() => onExport('excel')} disabled={!!exportFormat}>
                <IconifyIcon icon="solar:file-spreadsheet-broken" className="me-1 text-success" />
                Export Excel
              </Dropdown.Item>
            )
          )}
        </Dropdown.Menu>
      </Dropdown>
    </>
  )
}

export default ExportDropdown
