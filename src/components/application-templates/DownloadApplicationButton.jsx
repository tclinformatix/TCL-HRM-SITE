'use client'

import { useEffect, useState } from 'react'
import { Dropdown } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import BaseURL from '@/components/utils/BaseURL'
import { useLayoutContext } from '@/context/useLayoutContext'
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
  const [isHovered, setIsHovered] = useState(false)

  let isDark = false
  try {
    const layout = useLayoutContext()
    isDark = layout?.theme === 'dark'
  } catch {
    isDark = false
  }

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

  if (asDropdownItem) {
    const themeColors = {
      icon: isDark ? '#38bdf8' : '#0284c7',
      badgeBg: isDark ? 'rgba(56, 189, 248, 0.16)' : 'rgba(2, 132, 199, 0.09)',
      hoverBg: isDark ? 'rgba(56, 189, 248, 0.12)' : 'rgba(2, 132, 199, 0.07)',
      textColor: isDark ? '#f1f5f9' : '#0f172a',
    }

    const itemBg = isHovered && !disabled && !loading ? themeColors.hoverBg : 'transparent'
    const itemColor = isHovered && !disabled && !loading
      ? (isDark ? '#ffffff' : '#4338ca')
      : themeColors.textColor

    if (!canChoose) {
      return (
        <Dropdown.Item
          as="button"
          className="d-flex align-items-center rounded-2"
          disabled={disabled || !recordId || loading}
          onClick={() => open(null)}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '8px 12px',
            minHeight: '38px',
            marginBottom: '2px',
            fontWeight: 500,
            fontSize: '13.5px',
            letterSpacing: '-0.1px',
            lineHeight: '1.4',
            cursor: (disabled || !recordId || loading) ? 'not-allowed' : 'pointer',
            opacity: (disabled || !recordId) ? 0.45 : 1,
            backgroundColor: itemBg,
            color: itemColor,
            transition: 'background-color 0.15s ease, color 0.15s ease, transform 0.15s ease',
            transform: isHovered && !disabled && !loading ? 'translateX(2px)' : 'translateX(0)',
            border: 'none',
            width: '100%',
            textAlign: 'left',
          }}
        >
          <div
            className="d-flex align-items-center justify-content-center flex-shrink-0"
            style={{
              width: '28px',
              height: '28px',
              borderRadius: '7px',
              backgroundColor: themeColors.badgeBg,
              color: themeColors.icon,
              transition: 'transform 0.15s cubic-bezier(0.4, 0, 0.2, 1)',
              transform: isHovered && !disabled && !loading ? 'scale(1.08)' : 'scale(1)',
            }}
          >
            <IconifyIcon icon="solar:file-download-broken" className="fs-16" />
          </div>
          <span className="flex-grow-1 text-truncate" style={{ paddingRight: '4px' }}>
            {label}
          </span>
          {loading && (
            <span
              className="spinner-border spinner-border-sm ms-auto flex-shrink-0"
              style={{ width: '13px', height: '13px', color: themeColors.icon }}
            />
          )}
        </Dropdown.Item>
      )
    }

    return (
      <Dropdown className="w-100" drop="end">
        <Dropdown.Toggle
          as="div"
          className="d-flex align-items-center rounded-2 cursor-pointer"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '8px 12px',
            minHeight: '38px',
            marginBottom: '2px',
            fontWeight: 500,
            fontSize: '13.5px',
            letterSpacing: '-0.1px',
            lineHeight: '1.4',
            cursor: (disabled || !recordId || loading) ? 'not-allowed' : 'pointer',
            opacity: (disabled || !recordId) ? 0.45 : 1,
            backgroundColor: itemBg,
            color: itemColor,
            transition: 'background-color 0.15s ease, color 0.15s ease, transform 0.15s ease',
            transform: isHovered && !disabled && !loading ? 'translateX(2px)' : 'translateX(0)',
          }}
        >
          <div
            className="d-flex align-items-center justify-content-center flex-shrink-0"
            style={{
              width: '28px',
              height: '28px',
              borderRadius: '7px',
              backgroundColor: themeColors.badgeBg,
              color: themeColors.icon,
              transition: 'transform 0.15s cubic-bezier(0.4, 0, 0.2, 1)',
              transform: isHovered && !disabled && !loading ? 'scale(1.08)' : 'scale(1)',
            }}
          >
            <IconifyIcon icon="solar:file-download-broken" className="fs-16" />
          </div>
          <span className="flex-grow-1 text-truncate" style={{ paddingRight: '4px' }}>
            {label}
          </span>
          <IconifyIcon icon="solar:alt-arrow-right-linear" className="fs-12 text-muted ms-auto" />
        </Dropdown.Toggle>
        <Dropdown.Menu
          className="border shadow-lg py-1"
          style={{
            minWidth: '200px',
            borderRadius: '12px',
            borderColor: isDark ? 'rgba(51, 65, 85, 0.85)' : 'rgba(226, 232, 240, 0.9)',
            background: isDark ? 'rgba(30, 41, 59, 0.96)' : 'rgba(255, 255, 255, 0.98)',
            backdropFilter: 'blur(16px)',
          }}
        >
          <Dropdown.Header className="fs-11 text-uppercase fw-bold text-muted px-3 py-1">
            Select Template
          </Dropdown.Header>
          {templates.map((template) => (
            <Dropdown.Item
              key={template.id}
              className="fs-13 d-flex align-items-center gap-2 py-2 px-3"
              onClick={() => open(template.id)}
            >
              <IconifyIcon
                icon={template.is_default ? 'solar:star-bold' : 'solar:document-text-broken'}
                className={template.is_default ? 'text-warning fs-15' : 'text-muted fs-15'}
              />
              <span className="text-truncate">{template.name}</span>
            </Dropdown.Item>
          ))}
        </Dropdown.Menu>
      </Dropdown>
    )
  }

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
