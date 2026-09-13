'use client'

import { useEffect, useState } from 'react'
import { Dropdown } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import BaseURL from '@/components/utils/BaseURL'
import { secureTokenManager } from '@/utils/secureTokenManager'
import { showToast } from '@/utils/toast'
import { openPdfPreview } from '@/utils/openPdfPreview'

/**
 * DownloadApplicationButton — the “Download Application” action on a loan or
 * salary-advance details page.
 *
 * It asks the backend what the user may choose before it decides what to
 * render: with the company enforcing its default template, or with only one
 * active template, a picker would be a menu with one item, so the button opens
 * the document directly. Only a genuine choice produces a dropdown.
 *
 * The four call sites differ only in the API prefix, so this takes one:
 *   /api/service_payroll/loan                       loan management
 *   /api/service_payroll/loan/employee              employee self-service
 *   /api/service_payroll/salary-advances            advance management
 *   /api/service_payroll/salary-advances/employee   employee self-service
 */
const DownloadApplicationButton = ({
  basePath,
  recordId,
  disabled = false,
  variant = 'soft-primary',
  label = 'Download Application',
  asDropdownItem = false,
}) => {
  const [options, setOptions] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!recordId) return
    let cancelled = false
    ;(async () => {
      try {
        const response = await fetch(
          `${BaseURL}${basePath}/${recordId}/application/templates/`,
          { headers: { Authorization: `Bearer ${secureTokenManager.getToken('access_token')}` } },
        )
        if (!response.ok) return
        const data = await response.json()
        if (!cancelled) setOptions(data)
      } catch {
        // The button still works without this: the download endpoint resolves
        // its own template, so a failed options call costs the picker, not the
        // document.
      }
    })()
    return () => { cancelled = true }
  }, [basePath, recordId])

  const open = (templateId) => {
    setLoading(true)
    try {
      openPdfPreview({
        path: `${basePath}/${recordId}/application/pdf/`,
        query: templateId ? { template_id: templateId } : {},
      })
    } catch (err) {
      showToast(err.message || 'Could not open the application.', 'danger')
    } finally {
      setLoading(false)
    }
  }

  const templates = options?.templates || []
  const canChoose = options && !options.enforce_default && templates.length > 1

  if (!canChoose) {
    return (
      <AppButton
        variant={variant}
        size="sm"
        icon="solar:file-download-broken"
        loading={loading}
        disabled={disabled || !recordId}
        onClick={() => open(null)}>
        {label}
      </AppButton>
    )
  }

  return (
    <Dropdown>
      <Dropdown.Toggle
        as={AppButton}
        variant={variant}
        size="sm"
        icon="solar:file-download-broken"
        disabled={disabled || !recordId}>
        {label}
      </Dropdown.Toggle>
      <Dropdown.Menu align="end" className="shadow-sm">
        <Dropdown.Header className="fs-11 text-uppercase fw-bold">Template</Dropdown.Header>
        {templates.map((template) => (
          <Dropdown.Item
            key={template.id}
            className="fs-13 d-flex align-items-center gap-2"
            onClick={() => open(template.id)}>
            <IconifyIcon
              icon={template.is_default ? 'solar:star-bold' : 'solar:document-text-broken'}
              className={template.is_default ? 'text-warning' : 'text-muted'}
            />
            {template.name}
          </Dropdown.Item>
        ))}
      </Dropdown.Menu>
    </Dropdown>
  )
}

export default DownloadApplicationButton
