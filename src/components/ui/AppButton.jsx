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

        /* Make sure icons inherit the color in dark mode */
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
        style={{...style, height: '32px' }}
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
