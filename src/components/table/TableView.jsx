'use client'

import React, { memo, useMemo, useState, useEffect, useRef, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { Spinner } from 'react-bootstrap'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import Button from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import CopyButton from '@/components/ui/CopyButton'
import StatusBadge from '@/components/ui/StatusBadge'
import CodeBadge from '@/components/ui/CodeBadge'
import EditButton from '@/components/ui/buttons/EditButton'
import DeleteButton from '@/components/ui/buttons/DeleteButton'
import ViewButton from '@/components/ui/buttons/ViewButton'
import { useLayoutContext } from '@/context/useLayoutContext'
import { TableSkeletonRows } from '@/components/ui/skeleton/TableSkeleton'

// ─────────────────────────────────────────────────────────────────────────────
// Standard Actions Definition
// ─────────────────────────────────────────────────────────────────────────────
export const STANDARD_ACTIONS = {
  view: {
    label: 'View Details',
    icon: 'solar:eye-broken',
    variant: 'soft-info',
    iconColor: 'text-info',
    title: 'View Details',
  },
  edit: {
    label: 'Edit',
    icon: 'solar:pen-2-broken',
    variant: 'soft-warning',
    iconColor: 'text-primary',
    title: 'Edit',
  },
  delete: {
    label: 'Delete',
    icon: 'solar:trash-bin-trash-broken',
    variant: 'soft-danger',
    iconColor: 'text-danger',
    title: 'Delete',
    category: 'danger',
  },
  history: {
    label: 'Record Audit History',
    icon: 'solar:history-broken',
    variant: 'soft-secondary',
    iconColor: 'text-secondary',
    title: 'Record Audit History',
  },
  acknowledge: {
    label: 'Acknowledge',
    icon: 'solar:check-read-broken',
    variant: 'soft-info',
    iconColor: 'text-info',
    title: 'Acknowledge',
  },
  resolve: {
    label: 'Resolve',
    icon: 'solar:check-circle-broken',
    variant: 'soft-success',
    iconColor: 'text-success',
    title: 'Resolve',
  },
  submit: {
    label: 'Submit',
    icon: 'solar:check-circle-broken',
    variant: 'soft-success',
    iconColor: 'text-success',
    title: 'Submit',
  },
  submitApproval: {
    label: 'Submit for Approval',
    icon: 'solar:arrow-right-up-broken',
    variant: 'soft-success',
    iconColor: 'text-success',
    title: 'Submit for Approval',
  },
  approve: {
    label: 'Approve',
    icon: 'solar:check-circle-broken',
    variant: 'soft-success',
    iconColor: 'text-success',
    title: 'Approve',
  },
  reject: {
    label: 'Reject',
    icon: 'solar:close-circle-broken',
    variant: 'soft-danger',
    iconColor: 'text-danger',
    title: 'Reject',
    category: 'danger',
  },
  reverse: {
    label: 'Reverse',
    icon: 'solar:restart-broken',
    variant: 'soft-danger',
    iconColor: 'text-danger',
    title: 'Reverse',
    category: 'danger',
  },
  cancel: {
    label: 'Cancel',
    icon: 'solar:close-circle-broken',
    variant: 'soft-danger',
    iconColor: 'text-danger',
    title: 'Cancel',
    category: 'danger',
  },
  save: {
    label: 'Save',
    icon: 'solar:diskette-broken',
    variant: 'soft-success',
    iconColor: 'text-success',
    title: 'Save Changes',
  },
  reopen: {
    label: 'Reopen for Revision',
    icon: 'solar:restart-broken',
    variant: 'soft-warning',
    iconColor: 'text-warning',
    title: 'Reopen for Revision',
  },
  revise: {
    label: 'Revise',
    icon: 'solar:pen-new-square-broken',
    variant: 'soft-warning',
    iconColor: 'text-warning',
    title: 'Revise',
  },
  assess: {
    label: 'Assess',
    icon: 'solar:tuning-square-broken',
    variant: 'soft-info',
    iconColor: 'text-info',
    title: 'Assess',
  },
  close: {
    label: 'Close',
    icon: 'solar:check-circle-broken',
    variant: 'soft-success',
    iconColor: 'text-success',
    title: 'Close',
  },
  budgeting: {
    label: 'Budget Management',
    icon: 'solar:dollar-minimalistic-broken',
    variant: 'soft-info',
    iconColor: 'text-info',
    title: 'Budget Management',
  },
  raiseForPo: {
    label: 'Raise for PO',
    icon: 'solar:file-send-broken',
    variant: 'soft-primary',
    iconColor: 'text-primary',
    title: 'Raise for PO',
  },
  clone: {
    label: 'Clone',
    icon: 'solar:copy-broken',
    variant: 'soft-primary',
    iconColor: 'text-primary',
    title: 'Clone',
  },
  download: {
    label: 'Download',
    icon: 'solar:download-minimalistic-broken',
    variant: 'soft-primary',
    iconColor: 'text-primary',
    title: 'Download',
  },
  export: {
    label: 'Export',
    icon: 'solar:download-minimalistic-broken',
    variant: 'soft-primary',
    iconColor: 'text-primary',
    title: 'Export',
  },
  exportPdf: {
    label: 'Export PDF',
    icon: 'solar:file-text-broken',
    variant: 'soft-danger',
    iconColor: 'text-danger',
    title: 'Export PDF',
  },
  exportExcel: {
    label: 'Export Excel',
    icon: 'solar:document-add-broken',
    variant: 'soft-success',
    iconColor: 'text-success',
    title: 'Export Excel',
  },
}

// Canonical row-action render order: neutral/utility actions leftmost, negative/undo actions
// in the middle, forward/workflow-progressing actions rightmost (ending on the strongest
// positive action). Enforced regardless of the order the `actions` prop lists them in, so
// every table renders consistently. Unknown/custom keys fall through to the end (rightmost).
const ROW_ACTION_ORDER = [
  'view',
  'edit',
  'clone',
  'download',
  'download_pdf',
  'export',
  'exportPdf',
  'exportExcel',
  'reopen',
  'revise',
  'cancel',
  'reject',
  'reverse',
  'delete',
  'history',
  'save',
  'acknowledge',
  'assess',
  'resolve',
  'submit',
  'submitApproval',
  'approve',
  'close',
  'budgeting',
  'raiseForPo',
]

// ─────────────────────────────────────────────────────────────────────────────
// Visibility & Inline Action Helpers
// ─────────────────────────────────────────────────────────────────────────────
export const isActionVisible = (action, record, can, allActions = []) => {
  if (!action) return false

  // 1. Explicit permission or needs override
  if (action.permission && can) {
    if (!can[action.permission]) return false
  }
  if (action.needs && can) {
    if (!can[action.needs]) return false
  }

  // 2. Global / standard permission gate
  let globalVisible = true
  if (action.visible !== undefined) {
    globalVisible = typeof action.visible === 'function' ? action.visible(record) : action.visible !== false
  } else if (can) {
    const isInline =
      action.inline === true ||
      action.isInline === true ||
      action.pinned === true ||
      action.key === 'save' ||
      action.key === 'inlineSave' ||
      (action.key === 'cancel' && allActions.some((a) => a.key === 'save' || a.key === 'inlineSave' || a.inline))

    if (action.key === 'edit') {
      globalVisible = !!can.update
    } else if (action.key === 'delete') {
      globalVisible = !!can.delete
    } else if (action.key === 'history') {
      globalVisible = !!can.auditView
    } else if (action.key === 'view') {
      globalVisible = !!can.view
    } else if (action.key === 'submit' || action.key === 'submitApproval') {
      globalVisible = !!can.submit
    } else if (action.key === 'approve') {
      globalVisible = !!(can.approve || can.submit)
    } else if (action.key === 'reject') {
      globalVisible = !!(can.reject || can.submit)
    } else if (action.key === 'reverse') {
      globalVisible = !!can.reverse
    } else if (action.key === 'cancel') {
      // Inline edit cancel should not be gated by workflow can.cancel
      globalVisible = isInline ? true : !!can.cancel
    } else if (action.key === 'save' || action.key === 'inlineSave') {
      globalVisible = true
    } else if (action.key === 'reopen') {
      globalVisible = !!(can.update || can.submit)
    } else if (action.key === 'revise') {
      globalVisible = !!can.submit
    } else if (action.key === 'raiseForPo') {
      globalVisible = !!can.raiseForPo
    } else if (action.key === 'acknowledge') {
      globalVisible = !!can.acknowledge
    } else if (action.key === 'resolve') {
      globalVisible = !!can.resolve
    } else if (action.key === 'assess') {
      globalVisible = !!can.assess
    } else if (action.key === 'close') {
      globalVisible = !!can.close
    } else if (action.key === 'clone') {
      globalVisible = !!can.create
    } else if (['export', 'exportPdf', 'exportExcel', 'download', 'download_pdf'].includes(action.key)) {
      globalVisible = can.export !== undefined ? !!can.export : true
    }
  }

  if (!globalVisible) return false

  // 3. Status-based gates
  if (action.showForStatuses && record?.status && !action.showForStatuses.includes(record.status)) {
    return false
  }
  if (action.hideForStatuses && record?.status && action.hideForStatuses.includes(record.status)) {
    return false
  }

  // 4. Per-row condition
  if (typeof action.visibleWhen === 'function' && !action.visibleWhen(record)) {
    return false
  }

  return true
}

export const isInlineAction = (action, allVisibleActions = []) => {
  if (!action) return false
  if (action.inline === true || action.isInline === true || action.pinned === true) {
    return true
  }
  if (action.key === 'save' || action.key === 'inlineSave') {
    return true
  }
  if (action.key === 'cancel' || action.key === 'inlineCancel' || action.key === 'cancelEdit') {
    const hasSave = allVisibleActions.some((a) => a.key === 'save' || a.key === 'inlineSave' || a.inline)
    if (hasSave) return true
  }
  return false
}

// ─────────────────────────────────────────────────────────────────────────────
// RowActionsDropdown (Unified Dropdown for Table Actions Column)
// ─────────────────────────────────────────────────────────────────────────────
export const RowActionsDropdown = memo(({
  actions = [],
  record,
  can,
  rowUrl = null,
  icon = 'solar:menu-dots-bold',
  variant,
  size = 'sm',
  rowIndex = 0,
  totalRows = 1,
}) => {
  let isDark = false
  try {
    const layout = useLayoutContext()
    isDark = layout?.theme === 'dark'
  } catch {
    isDark = false
  }

  const [isOpen, setIsOpen] = useState(false)
  const [isMounted, setIsMounted] = useState(false)
  const [isVisible, setIsVisible] = useState(false)
  const [loadingKey, setLoadingKey] = useState(null)
  const [hoveredKey, setHoveredKey] = useState(null)
  const [menuPos, setMenuPos] = useState({ top: 0, left: 0, isAbove: false })
  const buttonRef = useRef(null)
  const menuRef = useRef(null)

  // Manage smooth mount / unmount animations
  useEffect(() => {
    let animFrame
    let unmountTimer
    if (isOpen) {
      setIsMounted(true)
      animFrame = requestAnimationFrame(() => {
        setIsVisible(true)
      })
    } else {
      setIsVisible(false)
      unmountTimer = setTimeout(() => {
        setIsMounted(false)
      }, 160)
    }
    return () => {
      if (animFrame) cancelAnimationFrame(animFrame)
      if (unmountTimer) clearTimeout(unmountTimer)
    }
  }, [isOpen])

  // Filter visible actions for this specific row
  const visibleActions = useMemo(() => {
    return actions.filter((action) => isActionVisible(action, record, can, actions))
  }, [actions, record, can])

  // Categorize actions: standard vs destructive (delete, cancel, reject, reverse)
  const isDestructive = useCallback((a) => {
    if (a.inline || a.key === 'save') return false
    return (
      a.key === 'delete' ||
      (a.key === 'cancel' && a.category === 'danger') ||
      a.key === 'reject' ||
      a.key === 'reverse' ||
      a.category === 'danger' ||
      a.variant === 'soft-danger' ||
      a.variant === 'danger'
    )
  }, [])

  const standardActions = useMemo(() => {
    return visibleActions.filter((a) => !isDestructive(a))
  }, [visibleActions, isDestructive])

  const dangerActions = useMemo(() => {
    return visibleActions.filter((a) => isDestructive(a))
  }, [visibleActions, isDestructive])

  const updatePosition = useCallback(() => {
    if (!buttonRef.current) return
    const rect = buttonRef.current.getBoundingClientRect()
    const menuWidth = 195
    const estimatedHeight = Math.min(visibleActions.length * 44 + 20, 320)
    const spaceBelow = window.innerHeight - rect.bottom
    const spaceAbove = rect.top

    let isAbove = false
    let top = rect.bottom + 4
    if (spaceBelow < estimatedHeight && spaceAbove > spaceBelow) {
      top = Math.max(10, rect.top - estimatedHeight - 4)
      isAbove = true
    }

    let left = rect.right - menuWidth
    if (left < 10) left = 10

    setMenuPos({ top, left, isAbove })
  }, [visibleActions.length])

  const handleToggle = (e) => {
    e?.stopPropagation?.()
    if (!isOpen) {
      updatePosition()
      setIsOpen(true)
    } else {
      setIsOpen(false)
    }
  }

  useEffect(() => {
    if (!isOpen) return

    const openRect = buttonRef.current?.getBoundingClientRect()

    const handleOutsideClick = (e) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(e.target) &&
        buttonRef.current &&
        !buttonRef.current.contains(e.target)
      ) {
        setIsOpen(false)
      }
    }

    const handleScroll = (e) => {
      if (menuRef.current?.contains(e.target)) return
      const currentRect = buttonRef.current?.getBoundingClientRect()
      if (
        openRect &&
        currentRect &&
        Math.abs(currentRect.top - openRect.top) < 16 &&
        Math.abs(currentRect.left - openRect.left) < 16
      ) {
        updatePosition()
        return
      }
      setIsOpen(false)
    }

    const handleResize = () => {
      setIsOpen(false)
    }

    document.addEventListener('mousedown', handleOutsideClick, true)
    document.addEventListener('scroll', handleScroll, true)
    window.addEventListener('resize', handleResize)

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick, true)
      document.removeEventListener('scroll', handleScroll, true)
      window.removeEventListener('resize', handleResize)
    }
  }, [isOpen, updatePosition])

  useEffect(() => {
    if (isOpen && menuRef.current && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect()
      const menuRect = menuRef.current.getBoundingClientRect()
      const spaceBelow = window.innerHeight - rect.bottom
      const spaceAbove = rect.top

      if (spaceBelow < menuRect.height && spaceAbove > spaceBelow) {
        setMenuPos((prev) => ({
          ...prev,
          top: Math.max(10, rect.top - menuRect.height - 4),
          isAbove: true,
        }))
      }
    }
  }, [isOpen])

  const getActionColors = (actionKey, isDanger, action = {}) => {
    if (isDanger) {
      return {
        icon: '#ef4444',
        badgeBg: isDark ? 'rgba(239, 68, 68, 0.16)' : 'rgba(239, 68, 68, 0.1)',
        hoverBg: isDark ? 'rgba(239, 68, 68, 0.18)' : 'rgba(239, 68, 68, 0.08)',
        textColor: isDark ? '#f87171' : '#ef4444',
      }
    }

    const variant = String(action?.variant || '')
    if (variant === 'soft-warning' || variant === 'warning') {
      return {
        icon: isDark ? '#fbbf24' : '#d97706',
        badgeBg: isDark ? 'rgba(251, 191, 36, 0.16)' : 'rgba(217, 119, 6, 0.09)',
        hoverBg: isDark ? 'rgba(251, 191, 36, 0.12)' : 'rgba(217, 119, 6, 0.07)',
        textColor: isDark ? '#f1f5f9' : '#0f172a',
      }
    }
    if (variant === 'soft-success' || variant === 'success') {
      return {
        icon: isDark ? '#34d399' : '#059669',
        badgeBg: isDark ? 'rgba(52, 211, 153, 0.16)' : 'rgba(5, 150, 105, 0.09)',
        hoverBg: isDark ? 'rgba(52, 211, 153, 0.12)' : 'rgba(5, 150, 105, 0.07)',
        textColor: isDark ? '#f1f5f9' : '#0f172a',
      }
    }
    if (variant === 'soft-primary' || variant === 'primary') {
      return {
        icon: isDark ? '#818cf8' : '#4f46e5',
        badgeBg: isDark ? 'rgba(129, 140, 248, 0.16)' : 'rgba(79, 70, 229, 0.09)',
        hoverBg: isDark ? 'rgba(129, 140, 248, 0.12)' : 'rgba(79, 70, 229, 0.07)',
        textColor: isDark ? '#f1f5f9' : '#0f172a',
      }
    }
    if (variant === 'soft-info' || variant === 'info') {
      return {
        icon: isDark ? '#38bdf8' : '#0284c7',
        badgeBg: isDark ? 'rgba(56, 189, 248, 0.16)' : 'rgba(2, 132, 199, 0.09)',
        hoverBg: isDark ? 'rgba(56, 189, 248, 0.12)' : 'rgba(2, 132, 199, 0.07)',
        textColor: isDark ? '#f1f5f9' : '#0f172a',
      }
    }

    switch (actionKey) {
      case 'view':
      case 'acknowledge':
      case 'assess':
      case 'budgeting':
        return {
          icon: isDark ? '#38bdf8' : '#0284c7',
          badgeBg: isDark ? 'rgba(56, 189, 248, 0.16)' : 'rgba(2, 132, 199, 0.09)',
          hoverBg: isDark ? 'rgba(56, 189, 248, 0.12)' : 'rgba(2, 132, 199, 0.07)',
          textColor: isDark ? '#f1f5f9' : '#0f172a',
        }
      case 'edit':
      case 'clone':
      case 'raiseForPo':
      case 'download':
      case 'download_pdf':
      case 'export':
      case 'exportPdf':
      case 'preview':
        return {
          icon: isDark ? '#818cf8' : '#4f46e5',
          badgeBg: isDark ? 'rgba(129, 140, 248, 0.16)' : 'rgba(79, 70, 229, 0.09)',
          hoverBg: isDark ? 'rgba(129, 140, 248, 0.12)' : 'rgba(79, 70, 229, 0.07)',
          textColor: isDark ? '#f1f5f9' : '#0f172a',
        }
      case 'submit':
      case 'submitApproval':
      case 'approve':
      case 'resolve':
      case 'close':
      case 'exportExcel':
      case 'generate':
        return {
          icon: isDark ? '#34d399' : '#059669',
          badgeBg: isDark ? 'rgba(52, 211, 153, 0.16)' : 'rgba(5, 150, 105, 0.09)',
          hoverBg: isDark ? 'rgba(52, 211, 153, 0.12)' : 'rgba(5, 150, 105, 0.07)',
          textColor: isDark ? '#f1f5f9' : '#0f172a',
        }
      case 'reopen':
      case 'revise':
      case 'analyze':
        return {
          icon: isDark ? '#fbbf24' : '#d97706',
          badgeBg: isDark ? 'rgba(251, 191, 36, 0.16)' : 'rgba(217, 119, 6, 0.09)',
          hoverBg: isDark ? 'rgba(251, 191, 36, 0.12)' : 'rgba(217, 119, 6, 0.07)',
          textColor: isDark ? '#f1f5f9' : '#0f172a',
        }
      case 'history':
        return {
          icon: isDark ? '#94a3b8' : '#64748b',
          badgeBg: isDark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(100, 116, 139, 0.09)',
          hoverBg: isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(100, 116, 139, 0.07)',
          textColor: isDark ? '#f1f5f9' : '#0f172a',
        }
      default:
        return {
          icon: isDark ? '#94a3b8' : '#64748b',
          badgeBg: isDark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(100, 116, 139, 0.09)',
          hoverBg: isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(100, 116, 139, 0.07)',
          textColor: isDark ? '#f1f5f9' : '#0f172a',
        }
    }
  }

  if (visibleActions.length === 0) return null

  const handleActionClick = async (action, e) => {
    e?.stopPropagation?.()
    setIsOpen(false)
    const key = action.key || action.label
    const isDisabled = typeof action.disabled === 'function' ? action.disabled(record) : !!action.disabled
    if (isDisabled) return

    const onClick = action.onClick
    if (onClick) {
      try {
        const result = onClick(record, e)
        if (result instanceof Promise) {
          setLoadingKey(key)
          await result
        }
      } catch (err) {
        console.error('RowAction error:', err)
      } finally {
        setLoadingKey(null)
      }
    }
  }

  const renderDropdownItem = (action) => {
    if (typeof action.customRender === 'function') {
      return (
        <div key={action.key || 'custom'} onClick={(e) => e.stopPropagation()}>
          {action.customRender(record)}
        </div>
      )
    }

    const standard = STANDARD_ACTIONS[action.key] || {}
    const label = action.label ?? standard.label ?? action.title ?? action.key ?? 'Action'
    const rawIcon = typeof action.icon === 'function' ? action.icon(record) : (action.icon ?? standard.icon)
    const itemIcon = rawIcon === 'spinner' ? null : rawIcon
    const isDanger = isDestructive(action)
    const key = action.key || action.label || label

    const isLoading =
      (typeof action.loading === 'function' ? action.loading(record) : action.loading) ||
      loadingKey === key
    const isDisabled =
      (typeof action.disabled === 'function' ? action.disabled(record) : action.disabled) ||
      isLoading

    const isHovered = hoveredKey === key
    const themeColors = getActionColors(action.key, isDanger, action)

    const itemBg = isHovered && !isDisabled && !isLoading ? themeColors.hoverBg : 'transparent'
    const itemColor = isHovered && !isDisabled && !isLoading
      ? (isDanger ? themeColors.textColor : (isDark ? '#ffffff' : '#4338ca'))
      : themeColors.textColor

    const isViewAction = action.key === 'view' || action.title === 'View Details' || action.label === 'View'
    const targetHref = action.href || (isViewAction ? rowUrl : null)

    const itemContent = (
      <>
        {itemIcon && (
          <div
            className="d-flex align-items-center justify-content-center flex-shrink-0"
            style={{
              width: '28px',
              height: '28px',
              borderRadius: '7px',
              backgroundColor: themeColors.badgeBg,
              color: themeColors.icon,
              transition: 'transform 0.15s cubic-bezier(0.4, 0, 0.2, 1)',
              transform: isHovered && !isDisabled && !isLoading ? 'scale(1.08)' : 'scale(1)',
            }}
          >
            <IconifyIcon icon={itemIcon} className="fs-16" />
          </div>
        )}
        <span className="flex-grow-1 text-truncate">{label}</span>
        {isLoading && (
          <Spinner
            animation="border"
            size="sm"
            className="ms-auto flex-shrink-0"
            style={{ width: '13px', height: '13px' }}
          />
        )}
      </>
    )

    const itemStyle = {
      display: 'flex',
      alignItems: 'center',
      gap: '12px',
      padding: '8px 12px',
      minHeight: '38px',
      marginBottom: '2px',
      backgroundColor: itemBg,
      color: itemColor,
      transition: 'background-color 0.15s ease, color 0.15s ease, transform 0.15s ease',
      transform: isHovered && !isDisabled && !isLoading ? 'translateX(2px)' : 'translateX(0)',
      cursor: isDisabled ? 'not-allowed' : 'pointer',
      opacity: isDisabled ? 0.45 : 1,
      fontWeight: 500,
      fontSize: '13.5px',
      borderRadius: '8px',
      textDecoration: 'none',
    }

    if (targetHref && !isDisabled) {
      return (
        <Link
          key={key}
          href={targetHref}
          role="button"
          tabIndex={isDisabled ? -1 : 0}
          onClick={(e) => {
            handleActionClick(action, e)
          }}
          onMouseEnter={() => setHoveredKey(key)}
          onMouseLeave={() => setHoveredKey(null)}
          style={itemStyle}
        >
          {itemContent}
        </Link>
      )
    }

    return (
      <div
        key={key}
        role="button"
        tabIndex={isDisabled ? -1 : 0}
        onClick={(e) => {
          if (!isDisabled) {
            handleActionClick(action, e)
          }
        }}
        onMouseEnter={() => setHoveredKey(key)}
        onMouseLeave={() => setHoveredKey(null)}
        style={itemStyle}
      >
        {itemContent}
      </div>
    )
  }

  const menuContent = isMounted && typeof document !== 'undefined' ? (
    createPortal(
      <div
        ref={menuRef}
        className="border shadow-lg"
        onClick={(e) => e.stopPropagation()}
        style={{
          position: 'fixed',
          top: `${menuPos.top}px`,
          left: `${menuPos.left}px`,
          minWidth: '195px',
          zIndex: 99999,
          borderRadius: '12px',
          padding: '6px 6px',
          borderColor: isDark ? 'rgba(51, 65, 85, 0.85)' : 'rgba(226, 232, 240, 0.9)',
          background: isDark ? 'rgba(30, 41, 59, 0.96)' : 'rgba(255, 255, 255, 0.98)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          boxShadow: isDark
            ? '0 20px 45px -4px rgba(0, 0, 0, 0.75), 0 0 0 1px rgba(255, 255, 255, 0.08)'
            : '0 20px 45px -4px rgba(15, 23, 42, 0.14), 0 0 0 1px rgba(0, 0, 0, 0.05)',
          opacity: isVisible ? 1 : 0,
          transform: isVisible
            ? 'scale(1) translateY(0)'
            : (menuPos.isAbove ? 'scale(0.95) translateY(4px)' : 'scale(0.95) translateY(-4px)'),
          transformOrigin: menuPos.isAbove ? 'bottom right' : 'top right',
          transition: 'opacity 0.16s cubic-bezier(0.16, 1, 0.3, 1), transform 0.16s cubic-bezier(0.16, 1, 0.3, 1)',
          pointerEvents: isVisible ? 'auto' : 'none',
        }}
      >
        {standardActions.map(renderDropdownItem)}
        {standardActions.length > 0 && dangerActions.length > 0 && (
          <div
            style={{
              height: '1px',
              backgroundColor: isDark ? 'rgba(51, 65, 85, 0.8)' : 'rgba(241, 245, 249, 0.9)',
              margin: '6px 4px',
            }}
          />
        )}
        {dangerActions.map(renderDropdownItem)}
      </div>,
      document.body
    )
  ) : null

  return (
    <div className="d-inline-block position-relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={handleToggle}
        className="d-inline-flex align-items-center justify-content-center p-0 border-0 shadow-none"
        style={{
          width: '28px',
          height: '28px',
          borderRadius: '6px',
          background: isOpen
            ? (isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(96, 74, 227, 0.12)')
            : (isDark ? 'rgba(255, 255, 255, 0.07)' : 'rgba(0, 0, 0, 0.04)'),
          border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid rgba(0, 0, 0, 0.08)',
          color: isOpen ? (isDark ? '#ffffff' : '#604ae3') : (isDark ? '#94a3b8' : '#64748b'),
          transition: 'all 0.18s cubic-bezier(0.4, 0, 0.2, 1)',
          transform: isOpen ? 'scale(1.04)' : 'scale(1)',
          cursor: 'pointer',
        }}
        title="Actions"
      >
        <IconifyIcon icon={icon} className="fs-16" />
      </button>

      {menuContent}
    </div>
  )
})
RowActionsDropdown.displayName = 'RowActionsDropdown'

// ─────────────────────────────────────────────────────────────────────────────
// ActionButton (Fallback flat button renderer)
// ─────────────────────────────────────────────────────────────────────────────
const ActionButton = memo(({ action, record, can }) => {
  const standard = STANDARD_ACTIONS[action.key] || {}

  // Enforce standard styles for known keys to guarantee design consistency.
  // If action.key is not in STANDARD_ACTIONS, fall back to action properties.
  const label = action.label ?? standard.label ?? ''
  const rawIcon = typeof action.icon === 'function' ? action.icon(record) : (action.icon ?? standard.icon)
  const icon = rawIcon === 'spinner' ? null : rawIcon
  const variant = typeof action.variant === 'function' ? action.variant(record) : (action.variant ?? standard.variant ?? 'light')

  const {
    visible,
    visibleWhen,
    onClick,
    disabled = false,
    loading = false,
  } = action

  const [clickedLoading, setClickedLoading] = useState(false)

  if (!isActionVisible(action, record, can)) return null

  const isLoading = (typeof loading === 'function' ? loading(record) : loading) || clickedLoading
  const isDisabled = (typeof disabled === 'function' ? disabled(record) : disabled) || isLoading

  const resolvedTitle = typeof action.title === 'function'
    ? action.title(record)
    : (action.title || standard.title || label)

  const handleClick = async () => {
    if (isDisabled) return

    const isNavigationAction =
      (action.key === 'view' || action.key === 'budgeting' || label?.toLowerCase() === 'view') &&
      action.isNavigation !== false

    if (isNavigationAction) {
      setClickedLoading(true)
      const timeoutId = setTimeout(() => {
        setClickedLoading(false)
      }, 3000)

      try {
        const result = onClick?.(record)
        if (result instanceof Promise) {
          await result
          clearTimeout(timeoutId)
          setClickedLoading(false)
        }
      } catch (err) {
        console.error('Action onClick error:', err)
        clearTimeout(timeoutId)
        setClickedLoading(false)
      }
    } else {
      // Standard instantaneous execution for modal trigger / dialog buttons
      try {
        const result = onClick?.(record)
        if (result instanceof Promise) {
          setClickedLoading(true)
          await result
        }
      } catch (err) {
        console.error('Action onClick error:', err)
      } finally {
        setClickedLoading(false)
      }
    }
  }

  const commonProps = {
    variant,
    size: 'sm',
    onClick: handleClick,
    disabled: isDisabled,
    loading: isLoading,
    iconOnly: true,
    style: { pointerEvents: isDisabled ? 'none' : 'auto' },
  }

  let renderedButton = null
  if (action.key === 'edit') {
    renderedButton = <EditButton {...commonProps} />
  } else if (action.key === 'delete') {
    renderedButton = <DeleteButton {...commonProps} />
  } else if (action.key === 'view') {
    renderedButton = <ViewButton {...commonProps} />
  } else {
    renderedButton = (
      <Button
        variant={variant}
        size="sm"
        onClick={handleClick}
        disabled={isDisabled}
        className="d-inline-flex align-items-center justify-content-center"
        style={{
          width: '28px',
          height: '28px',
          padding: 0,
          borderRadius: '6px',
          pointerEvents: isDisabled ? 'none' : 'auto',
        }}
      >
        {isLoading ? (
          <Spinner
            animation="border"
            size="sm"
            style={{
              width: '0.85rem',
              height: '0.85rem',
            }}
          />
        ) : (
          icon && <IconifyIcon icon={icon} className="fs-16" />
        )}
      </Button>
    )
  }

  return (
    <span
      title={resolvedTitle}
      className="d-inline-block"
      style={{ cursor: isDisabled ? 'not-allowed' : 'pointer' }}
    >
      {renderedButton}
    </span>
  )
})
ActionButton.displayName = 'ActionButton'

// ─────────────────────────────────────────────────────────────────────────────
// TableView
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Pure, stateless, reusable table.
 * No filtering or pagination — own those in the parent.
 */
const TableView = ({
  data = [],
  columns = [],
  actions = [],
  loading = false,
  emptyText = 'No records found.',
  emptyAction = null,
  striped = false,
  bordered = true,
  onRowClick = null,
  getRowUrl = null,
  rowUrl = null,
  getRowHref = null,
  rowHref = null,
  rowLoading = null,
  srStartsFrom = 0,
  showSerial = true,
  rowClassName = null, // (record) => string
  /**
   * footerCells: optional array of { content, colSpan, align, className }
   * Renders a <tfoot> row after all data rows.
   */
  footerCells = null,
  underlineColumn = '', // ← specify column key to underline on row hover
  can = null, // ← pass can object for standard permission checking
  actionHandlers = null,
  onView = null,
  onEdit = null,
  onDelete = null,
  onHistory = null,
  onClone = null,
  wrapperStyle = null,
  isNavigation = true,
  asDropdown = true, // ← unified dropdown mode (default: true)
  actionsDropdownIcon = 'solar:menu-dots-bold',
  actionsDropdownVariant = 'light',
  showRowSpinner = false,
}) => {
  const router = useRouter()
  const resolvedGetRowUrl =
    getRowUrl ||
    getRowHref ||
    (typeof rowUrl === 'function' ? rowUrl : null) ||
    (typeof rowHref === 'function' ? rowHref : null) ||
    (typeof rowUrl === 'string' ? () => rowUrl : null) ||
    (typeof rowHref === 'string' ? () => rowHref : null)

  const normalizedActions = useMemo(() => {
    if (!Array.isArray(actions)) return []
    const handlers = {
      ...(actionHandlers || {}),
      view: onView || actionHandlers?.view || actionHandlers?.onView || (resolvedGetRowUrl ? (r) => router.push(resolvedGetRowUrl(r)) : onRowClick),
      edit: onEdit || actionHandlers?.edit || actionHandlers?.onEdit,
      history: onHistory || actionHandlers?.history || actionHandlers?.onHistory,
      delete: onDelete || actionHandlers?.delete || actionHandlers?.onDelete,
      clone: onClone || actionHandlers?.clone || actionHandlers?.onClone,
    }

    return actions.map((act) => {
      if (typeof act === 'string') {
        const handler =
          handlers[act] ||
          handlers[`on${act.charAt(0).toUpperCase() + act.slice(1)}`]
        return {
          key: act,
          onClick: handler,
        }
      }
      if (act && typeof act === 'object' && !act.onClick) {
        const fallbackHandler =
          handlers[act.key] ||
          handlers[`on${act.key?.charAt(0).toUpperCase() + act.key?.slice(1)}`]
        if (fallbackHandler) {
          return { ...act, onClick: fallbackHandler }
        }
      }
      return act
    })
  }, [actions, actionHandlers, onView, onEdit, onHistory, onDelete, onClone, resolvedGetRowUrl, onRowClick, router])

  const orderedActions = useMemo(() => {
    return [...normalizedActions].sort((a, b) => {
      if (a.key === 'history' && b.key !== 'history') return 1
      if (b.key === 'history' && a.key !== 'history') return -1
      if (a.key === 'delete' && b.key !== 'delete') return 1
      if (b.key === 'delete' && a.key !== 'delete') return -1
      const ai = ROW_ACTION_ORDER.indexOf(a.key)
      const bi = ROW_ACTION_ORDER.indexOf(b.key)
      return (ai === -1 ? Infinity : ai) - (bi === -1 ? Infinity : bi)
    })
  }, [normalizedActions])

  const hasAnyInlineAction = useMemo(() => {
    return normalizedActions.some(
      (a) =>
        a.inline === true ||
        a.isInline === true ||
        a.pinned === true ||
        a.key === 'save' ||
        a.key === 'inlineSave'
    )
  }, [normalizedActions])

  const [clickedRowId, setClickedRowId] = useState(null)

  const handleRowClick = async (record, idx, e, { fromRowLink = false } = {}) => {
    if (clickedRowId !== null) return

    // Don't trigger loading on clicks to interactive elements (buttons, links, selects, inputs, checkboxes)
    const tagName = e.target.tagName?.toLowerCase()
    if (
      tagName === 'button' ||
      tagName === 'input' ||
      tagName === 'select' ||
      tagName === 'textarea' ||
      e.target.closest('.btn') ||
      e.target.closest('.dropdown') ||
      e.target.closest('input') ||
      (!fromRowLink && (tagName === 'a' || e.target.closest('a')))
    ) {
      return
    }

    if (!isNavigation) {
      onRowClick?.(record, e)
      return
    }

    const rowId = record.id ?? idx
    if (showRowSpinner) {
      setClickedRowId(rowId)
    }

    // Safety timeout: clear loading spinner after 4 seconds in case there is no page unmount/navigation
    const timeoutId = setTimeout(() => {
      setClickedRowId((prev) => (prev === rowId ? null : prev))
    }, 4000)

    try {
      const result = onRowClick?.(record, e)
      if (result instanceof Promise) {
        await result
        clearTimeout(timeoutId)
        setClickedRowId((prev) => (prev === rowId ? null : prev))
      }
    } catch (err) {
      console.error('Row click handler error:', err)
      clearTimeout(timeoutId)
      setClickedRowId((prev) => (prev === rowId ? null : prev))
    }
  }

  const isRowLoading = (record, idx) => {
    return (rowLoading === true) ||
      (typeof rowLoading === 'function' ? rowLoading(record, idx) : rowLoading === (record.id ?? idx)) ||
      (clickedRowId === (record.id ?? idx))
  }

  const hasActions = normalizedActions.length > 0
  const colSpan = columns.length + (hasActions ? 1 : 0) + (showSerial ? 1 : 0)

  const checkboxCol = columns.find((col) => col.key === 'checkbox')
  const otherColumns = columns.filter((col) => col.key !== 'checkbox')

  const thStyle = {
    whiteSpace: 'nowrap',
    fontWeight: 600,
    fontSize: '0.78rem',
    letterSpacing: '0.05em',
    color: '#8a929d',
    backgroundColor: 'var(--bs-light)',
    paddingTop: '0.75rem',
    paddingBottom: '0.75rem',
    position: 'sticky',
    top: 0,
    zIndex: 1,
  }

  const renderBody = () => {
    if (loading) {
      return (
        <TableSkeletonRows
          rows={5}
          columns={otherColumns}
          showSerial={showSerial}
          hasCheckbox={Boolean(checkboxCol)}
          hasActions={hasActions}
          asDropdown={asDropdown}
          hasAnyInlineAction={hasAnyInlineAction}
        />
      )
    }

    if (!data.length) {
      return (
        <tr>
          <td colSpan={colSpan} className="text-center py-5 border-0">
            <IconifyIcon icon="solar:inbox-broken" className="text-muted d-block mx-auto mb-1" style={{ fontSize: 38 }} />
            <span className="text-muted d-block">{emptyText}</span>
            {emptyAction?.onClick && (
              <Button variant={emptyAction.variant || 'primary'} size="sm" className="mt-3" onClick={emptyAction.onClick}>
                {emptyAction.icon && <IconifyIcon icon={emptyAction.icon} className="" />}
                {emptyAction.label || 'Create'}
              </Button>
            )}
          </td>
        </tr>
      )
    }

    return data.map((record, idx) => {
      const customClass = typeof rowClassName === 'function' ? rowClassName(record) : rowClassName || ''
      const loadingRow = isRowLoading(record, idx)
      const currentRowUrl = resolvedGetRowUrl ? resolvedGetRowUrl(record, idx) : null

      const visibleRowActions = hasActions
        ? orderedActions.filter((action) => isActionVisible(action, record, can, orderedActions))
        : []

      const inlineActions = asDropdown
        ? visibleRowActions.filter((a) => isInlineAction(a, visibleRowActions))
        : visibleRowActions

      const dropdownActions = asDropdown
        ? visibleRowActions.filter((a) => !isInlineAction(a, visibleRowActions))
        : []

      return (
        <tr
          key={record.id ?? idx}
          className={`table-row-fade-in ${customClass}`.trim()}
          style={{
            verticalAlign: 'middle',
            cursor: loadingRow ? 'wait' : (onRowClick || currentRowUrl ? 'pointer' : 'default'),
            opacity: loadingRow ? 0.7 : 1,
            pointerEvents: loadingRow ? 'none' : 'auto',
            animationDelay: `${Math.min(idx * 0.07, 1.2)}s`,
          }}
          onClick={(e) => {
            if (loadingRow) return
            if ((e.ctrlKey || e.metaKey) && currentRowUrl) {
              window.open(currentRowUrl, '_blank')
              return
            }
            if (onRowClick) {
              handleRowClick(record, idx, e)
            } else if (currentRowUrl && isNavigation) {
              const tagName = e.target.tagName?.toLowerCase()
              if (
                tagName === 'button' ||
                tagName === 'a' ||
                tagName === 'input' ||
                tagName === 'select' ||
                tagName === 'textarea' ||
                e.target.closest('.btn') ||
                e.target.closest('.dropdown') ||
                e.target.closest('a') ||
                e.target.closest('input')
              ) {
                return
              }
              router.push(currentRowUrl)
            }
          }}
          onAuxClick={(e) => {
            if (e.button === 1 && currentRowUrl && !loadingRow) {
              e.preventDefault()
              window.open(currentRowUrl, '_blank')
            }
          }}>
          {checkboxCol && (
            <td
              key={checkboxCol.id ?? checkboxCol.key}
              onClick={(e) => {
                e.stopPropagation()
                checkboxCol.onCellClick?.(record, e)
              }}
              onAuxClick={(e) => e.stopPropagation()}
              style={{
                width: checkboxCol.width,
                minWidth: checkboxCol.minWidth ?? checkboxCol.width,
                textAlign: checkboxCol.align ?? 'start',
                whiteSpace: 'nowrap',
                verticalAlign: 'middle',
                cursor: 'default',
              }}>
              {typeof checkboxCol.render === 'function' ? checkboxCol.render(record[checkboxCol.key], record) : <span className="text-body">{record[checkboxCol.key] ?? '—'}</span>}
            </td>
          )}

          {showSerial && (
            <td className="text-muted" style={{ width: 40, minWidth: 40 }}>
              {loadingRow ? (
                <Spinner
                  animation="border"
                  variant="primary"
                  size="sm"
                  style={{ width: '1rem', height: '1rem' }}
                />
              ) : (() => {
                const serialText = idx + srStartsFrom + 1
                const serialClass =
                  underlineColumn === 'serial' || underlineColumn === '#'
                    ? 'row-hover-underline'
                    : ''
                if (currentRowUrl) {
                  return (
                    <Link
                      href={currentRowUrl}
                      prefetch={false}
                      className={`${serialClass} text-decoration-none text-reset d-block w-100`.trim()}
                      onClick={(e) => {
                        e.stopPropagation()
                        if (e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && onRowClick) {
                          e.preventDefault()
                          handleRowClick(record, idx, e, { fromRowLink: true })
                        }
                      }}
                    >
                      {serialText}
                    </Link>
                  )
                }
                return serialClass ? <span className={serialClass}>{serialText}</span> : serialText
              })()}
            </td>
          )}

          {otherColumns.map((col, colIdx) => {
            const value = col.key != null ? record[col.key] : undefined
            let cellContent
            if (col.isCode) {
              const rawVal = typeof col.render === 'function' ? col.render(value, record) : value
              if (rawVal != null && typeof rawVal === 'object' && rawVal.$$typeof) {
                cellContent = rawVal
              } else {
                cellContent = <CodeBadge value={rawVal} />
              }
            } else if (typeof col.render === 'function') {
              cellContent = col.render(value, record)
            } else if (
              col.key &&
              (col.key.toLowerCase().endsWith('status') ||
                col.key.toLowerCase() === 'status_display' ||
                col.key.toLowerCase() === 'is_active' ||
                col.key.toLowerCase() === 'active' ||
                col.key.toLowerCase() === 'is_current')
            ) {
              cellContent = <StatusBadge value={value} status_display={record?.status_display} />
            } else {
              cellContent = <span className="text-body">{value ?? '—'}</span>
            }

            const hasUnderlineCol = otherColumns.some(
              (c) => c.underlineOnHover || (underlineColumn && c.key === underlineColumn)
            )
            const shouldUnderline =
              col.underlineOnHover ||
              (underlineColumn && col.key === underlineColumn) ||
              (!hasUnderlineCol && colIdx === 0 && !col.isCode && !checkboxCol)

            const isAlreadyInteractive =
              Boolean(col.interactive) ||
              (cellContent != null &&
                typeof cellContent === 'object' &&
                (cellContent.type === Link ||
                  cellContent.type?.name === 'TableLink' ||
                  cellContent.type?.displayName === 'TableLink' ||
                  (typeof cellContent.type?.isInteractiveCell === 'function'
                    ? cellContent.type.isInteractiveCell(cellContent.props)
                    : Boolean(cellContent.type?.isInteractiveCell)) ||
                  cellContent.type === 'a' ||
                  cellContent.type === 'button' ||
                  cellContent.type === 'input' ||
                  cellContent.type === 'select' ||
                  cellContent.type === 'textarea' ||
                  cellContent.props?.href != null ||
                  (cellContent.props?.basePath != null &&
                    cellContent.props?.id != null &&
                    cellContent.props?.id !== '')))

            const wrapWithRowLink = (node, className) => (
              <Link
                href={currentRowUrl}
                prefetch={false}
                className={className}
                onClick={(e) => {
                  e.stopPropagation()
                  if (e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && onRowClick) {
                    e.preventDefault()
                    handleRowClick(record, idx, e, { fromRowLink: true })
                  }
                }}
              >
                {node}
              </Link>
            )

            const isCopyableCell = Boolean(col.copyable && value != null && value !== '')

            if (currentRowUrl && !isAlreadyInteractive) {
              cellContent = wrapWithRowLink(
                cellContent,
                shouldUnderline
                  ? 'row-hover-underline text-decoration-none text-reset d-block w-100'
                  : 'text-decoration-none text-reset d-block w-100'
              )
            } else if (shouldUnderline) {
              cellContent = <span className="row-hover-underline">{cellContent}</span>
            }

            if (isCopyableCell) {
              cellContent = (
                <div className="d-flex align-items-center justify-content-between gap-2 w-100">
                  <span className="text-wrap">{cellContent}</span>
                  <CopyButton text={String(value)} label={col.label} />
                </div>
              )
            }
            if (colIdx === 0 && !showSerial && loadingRow) {
              cellContent = (
                <div className="d-flex align-items-center gap-2">
                  <Spinner
                    animation="border"
                    variant="primary"
                    size="sm"
                    style={{ width: '1rem', height: '1rem', flexShrink: 0 }}
                  />
                  {cellContent}
                </div>
              )
            }
            return (
              <td
                key={col.id ?? col.key}
                style={{
                  width: col.width,
                  minWidth: col.minWidth ?? col.width,
                  textAlign: col.align ?? 'start',
                  whiteSpace: col.whiteSpace ?? 'nowrap',
                  verticalAlign: 'middle',
                }}>
                {cellContent}
              </td>
            )
          })}

          {hasActions && (
            <td
              className="sticky-action-col text-end pe-3"
              style={{
                whiteSpace: 'nowrap',
                width: asDropdown ? (hasAnyInlineAction ? 92 : 72) : 1,
                minWidth: asDropdown ? (hasAnyInlineAction ? 92 : 72) : 1,
                paddingTop: '6px',
                paddingBottom: '6px',
                textAlign: 'end',
              }}
              onClick={(e) => e.stopPropagation?.()}
            >
              <div className="d-flex gap-1 align-items-center justify-content-end">
                {inlineActions.map((action) => (
                  <ActionButton key={action.key} action={action} record={record} can={can} />
                ))}
                {dropdownActions.length > 0 && (
                  <RowActionsDropdown
                    actions={dropdownActions}
                    record={record}
                    can={can}
                    rowUrl={currentRowUrl}
                    icon={actionsDropdownIcon}
                    variant={actionsDropdownVariant}
                    rowIndex={idx}
                    totalRows={data?.length || 1}
                  />
                )}
                {visibleRowActions.length === 0 && (
                  <span className="text-muted">—</span>
                )}
              </div>
            </td>
          )}
        </tr>
      )
    })
  }

  return (
    <div
      className="table-responsive"
      style={{
        minHeight: (data && data.length > 0 && data.length <= 3) ? '180px' : undefined,
        ...wrapperStyle,
      }}
    >
      <table
        className={['table align-middle text-nowrap table-hover mb-0', striped ? 'table-striped' : '', bordered ? 'table-bordered' : '']
          .filter(Boolean)
          .join(' ')}>
        <thead className="bg-light-subtle">
          <tr>
            {checkboxCol && (
              <th
                key={checkboxCol.id ?? checkboxCol.key}
                style={{
                  ...thStyle,
                  width: checkboxCol.width,
                  minWidth: checkboxCol.minWidth ?? checkboxCol.width,
                  textAlign: checkboxCol.align ?? 'start',
                }}>
                {checkboxCol.label}
              </th>
            )}
            {showSerial && <th style={{
              ...thStyle,
              width: 40,
              minWidth: 40
            }}>#</th>}
            {otherColumns.map((col, ind) => (
              <th
                key={col.id ?? col.key ?? ind}
                style={{
                  ...thStyle,
                  // Headers are nowrap by default, which makes a long label — not `width` —
                  // the column's real minimum. `headerWhiteSpace: 'normal'` lets a column opt
                  // into wrapping its header onto two lines so `width` is honoured.
                  whiteSpace: col.headerWhiteSpace ?? thStyle.whiteSpace,
                  width: col.width,
                  textAlign: col.align ?? 'start',
                }}>
                {col.label}
              </th>
            ))}
            {hasActions && (
              <th
                className="sticky-action-header text-end pe-3"
                style={{
                  ...thStyle,
                  textAlign: 'end',
                  width: asDropdown ? (hasAnyInlineAction ? 92 : 72) : undefined,
                  minWidth: asDropdown ? (hasAnyInlineAction ? 92 : 72) : undefined,
                }}
              >
                Actions
              </th>
            )}
          </tr>
        </thead>
        <tbody>{renderBody()}</tbody>
        {footerCells && footerCells.length > 0 && data.length > 0 && (
          <tfoot>
            <tr style={{
              verticalAlign: 'middle',
            }}>
              {footerCells.map((cell, i) => (
                <td
                  key={i}
                  colSpan={cell.colSpan ?? 1}
                  className={cell.className ?? ''}
                  style={{
                    textAlign: cell.align ?? 'start',
                    whiteSpace: 'nowrap',
                    paddingTop: '0.6rem',
                    paddingBottom: '0.6rem',
                    borderTop: '2px solid var(--bs-border-color)',
                    backgroundColor: 'var(--bs-light)',
                    position: 'sticky',
                    bottom: 0,
                    zIndex: 1,
                  }}>
                  {cell.content ?? null}
                </td>
              ))}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  )
}

export default memo(TableView)
