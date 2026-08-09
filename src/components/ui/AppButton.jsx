import React, { useState } from 'react'
import { Button, Spinner } from 'react-bootstrap'
import clsx from 'clsx'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const AppButton = React.forwardRef(({
  size = 'sm',
  className,
  children,
  style,
  icon,
  loading = false,
  disabled,
  loadOnClick = false,
  onClick,
  ...props
}, ref) => {
  const [clicked, setClicked] = useState(false)

  const isBtnLoading = loading || clicked

  const handleClick = (e) => {
    if (loadOnClick) {
      setClicked(true)
    }
    if (onClick) {
      onClick(e)
    }
  }
  const processedChildren = React.Children.map(children, child => {
    if (typeof child === 'string') {
      const trimmed = child.trim()
      if (!trimmed) return null
      return <span className="d-inline-flex align-items-center lh-1" style={{ transform: 'translateY(1px)' }}>{trimmed}</span>
    }
    if (typeof child === 'number') {
      return <span className="d-inline-flex align-items-center lh-1" style={{ transform: 'translateY(1px)' }}>{child}</span>
    }
    if (React.isValidElement(child) && child.type === 'span') {
      const childProps = child.props || {}
      return (
        <span
          {...childProps}
          className={clsx('d-inline-flex align-items-center lh-1', childProps.className)}
          style={{ ...childProps.style, transform: 'translateY(1px)' }}
        />
      )
    }
    return child
  })

  const renderedIcon = isBtnLoading ? (
    <span className="d-inline-flex align-items-center">
      <Spinner animation="border" size="sm" as="span" role="status" aria-hidden="true" style={{ width: '1em', height: '1em' }} />
    </span>
  ) : icon ? (
    typeof icon === 'string' ? (
      <span className="d-inline-flex align-items-center" >
        <IconifyIcon icon={icon} className="fs-16" />
      </span>
    ) : (
      <span className="d-inline-flex align-items-center" >
        {icon}
      </span>
    )
  ) : null

  return (
    <>
      <style
        dangerouslySetInnerHTML={{
          __html: `
        /* Light mode overrides (default or theme=light) */
        html:not([data-bs-theme='dark']) .btn-soft-primary {
            background-color: rgba(29, 78, 216, 0.08) !important;
            border: 1px solid rgba(37, 99, 235, 0.3) !important;
            color: #1d4ed8 !important;
        }
        html:not([data-bs-theme='dark']) .btn-soft-primary:hover:not(:disabled) {
            background-color: rgba(37, 99, 235, 0.18) !important;
            color: #1e40af !important;
        }

        html:not([data-bs-theme='dark']) .btn-soft-secondary {
            background-color: rgba(71, 85, 105, 0.08) !important;
            border: 1px solid rgba(100, 116, 139, 0.3) !important;
            color: #475569 !important;
        }
        html:not([data-bs-theme='dark']) .btn-soft-secondary:hover:not(:disabled) {
            background-color: rgba(100, 116, 139, 0.18) !important;
            color: #334155 !important;
        }

        html:not([data-bs-theme='dark']) .btn-outline-secondary {
            border: 1px solid #cbd5e1 !important;
            color: #475569 !important;
            background-color: transparent !important;
        }
        html:not([data-bs-theme='dark']) .btn-outline-secondary:hover:not(:disabled) {
            background-color: #f1f5f9 !important;
            border-color: #94a3b8 !important;
            color: #1e293b !important;
        }
        html:not([data-bs-theme='dark']) .btn-outline-secondary:disabled,
        html:not([data-bs-theme='dark']) .btn-outline-secondary.disabled {
            border-color: #e2e8f0 !important;
            color: #cbd5e1 !important;
            background-color: transparent !important;
            opacity: 0.65 !important;
        }

        html:not([data-bs-theme='dark']) .btn-soft-success {
            background-color: rgba(21, 128, 61, 0.08) !important;
            border: 1px solid rgba(22, 163, 74, 0.3) !important;
            color: #15803d !important;
        }
        html:not([data-bs-theme='dark']) .btn-soft-success:hover:not(:disabled) {
            background-color: rgba(22, 163, 74, 0.18) !important;
            color: #166534 !important;
        }

        html:not([data-bs-theme='dark']) .btn-soft-warning {
            background-color: rgba(180, 83, 9, 0.08) !important;
            border: 1px solid rgba(217, 119, 6, 0.3) !important;
            color: #b45309 !important;
        }
        html:not([data-bs-theme='dark']) .btn-soft-warning:hover:not(:disabled) {
            background-color: rgba(217, 119, 6, 0.18) !important;
            color: #92400e !important;
        }

        html:not([data-bs-theme='dark']) .btn-soft-danger {
            background-color: rgba(185, 28, 28, 0.08) !important;
            border: 1px solid rgba(220, 38, 38, 0.3) !important;
            color: #b91c1c !important;
        }
        html:not([data-bs-theme='dark']) .btn-soft-danger:hover:not(:disabled) {
            background-color: rgba(220, 38, 38, 0.18) !important;
            color: #991b1b !important;
        }

        html:not([data-bs-theme='dark']) .btn-soft-info {
            background-color: rgba(15, 118, 110, 0.08) !important;
            border: 1px solid rgba(13, 148, 136, 0.3) !important;
            color: #0f766e !important;
        }
        html:not([data-bs-theme='dark']) .btn-soft-info:hover:not(:disabled) {
            background-color: rgba(13, 148, 136, 0.18) !important;
            color: #115e59 !important;
        }

        html[data-bs-theme='dark'] .btn-soft-primary {
            background-color: rgba(96, 165, 250, 0.12) !important;
            border: 1px solid rgba(96, 165, 250, 0.25) !important;
            color: #60a5fa !important;
        }
        html[data-bs-theme='dark'] .btn-soft-primary:hover:not(:disabled) {
            background-color: rgba(96, 165, 250, 0.22) !important;
            color: #93c5fd !important;
        }

        html[data-bs-theme='dark'] .btn-soft-secondary {
            background-color: rgba(148, 163, 184, 0.12) !important;
            border: 1px solid rgba(148, 163, 184, 0.25) !important;
            color: #cbd5e1 !important;
        }
        html[data-bs-theme='dark'] .btn-soft-secondary:hover:not(:disabled) {
            background-color: rgba(148, 163, 184, 0.22) !important;
            color: #f8fafc !important;
        }

        html[data-bs-theme='dark'] .btn-outline-secondary {
            border: 1px solid #475569 !important;
            color: #cbd5e1 !important;
            background-color: transparent !important;
        }
        html[data-bs-theme='dark'] .btn-outline-secondary:hover:not(:disabled) {
            background-color: #475569 !important;
            color: #ffffff !important;
        }
        html[data-bs-theme='dark'] .btn-outline-secondary:disabled,
        html[data-bs-theme='dark'] .btn-outline-secondary.disabled {
            border-color: #334155 !important;
            color: #64748b !important;
            background-color: transparent !important;
            opacity: 0.65 !important;
        }

        html[data-bs-theme='dark'] .btn-soft-success {
            background-color: rgba(74, 222, 128, 0.12) !important;
            border: 1px solid rgba(74, 222, 128, 0.25) !important;
            color: #4ade80 !important;
        }
        html[data-bs-theme='dark'] .btn-soft-success:hover:not(:disabled) {
            background-color: rgba(74, 222, 128, 0.22) !important;
            color: #86efac !important;
        }

        html[data-bs-theme='dark'] .btn-soft-warning {
            background-color: rgba(251, 191, 36, 0.12) !important;
            border: 1px solid rgba(251, 191, 36, 0.25) !important;
            color: #fbbf24 !important;
        }
        html[data-bs-theme='dark'] .btn-soft-warning:hover:not(:disabled) {
            background-color: rgba(251, 191, 36, 0.22) !important;
            color: #fde047 !important;
        }

        html[data-bs-theme='dark'] .btn-soft-danger {
            background-color: rgba(248, 113, 113, 0.12) !important;
            border: 1px solid rgba(248, 113, 113, 0.25) !important;
            color: #f87171 !important;
        }
        html[data-bs-theme='dark'] .btn-soft-danger:hover:not(:disabled) {
            background-color: rgba(248, 113, 113, 0.22) !important;
            color: #fca5a5 !important;
        }

        html[data-bs-theme='dark'] .btn-soft-info {
            background-color: rgba(45, 212, 191, 0.12) !important;
            border: 1px solid rgba(45, 212, 191, 0.25) !important;
            color: #2dd4bf !important;
        }
        html[data-bs-theme='dark'] .btn-soft-info:hover:not(:disabled) {
            background-color: rgba(45, 212, 191, 0.22) !important;
            color: #99f6e4 !important;
        }

        /* Make sure icons inherit the color in both modes */
        html:not([data-bs-theme='dark']) .btn-soft-primary *,
        html:not([data-bs-theme='dark']) .btn-soft-secondary *,
        html:not([data-bs-theme='dark']) .btn-soft-success *,
        html:not([data-bs-theme='dark']) .btn-soft-warning *,
        html:not([data-bs-theme='dark']) .btn-soft-danger *,
        html:not([data-bs-theme='dark']) .btn-soft-info *,
        html[data-bs-theme='dark'] .btn-soft-primary *,
        html[data-bs-theme='dark'] .btn-soft-secondary *,
        html[data-bs-theme='dark'] .btn-soft-success *,
        html[data-bs-theme='dark'] .btn-soft-warning *,
        html[data-bs-theme='dark'] .btn-soft-danger *,
        html[data-bs-theme='dark'] .btn-soft-info * {
            color: inherit !important;
        }
      `
        }}
      />
      <Button
        ref={ref}
        size={size}
        style={{ height: '32px', ...style }}
        className={clsx('text-nowrap d-inline-flex align-items-center justify-content-center gap-1', className)}
        disabled={disabled || isBtnLoading}
        onClick={handleClick}
        {...props}
      >
        {renderedIcon}
        {processedChildren}
      </Button>
    </>
  );
})

AppButton.displayName = 'AppButton'

export default AppButton
