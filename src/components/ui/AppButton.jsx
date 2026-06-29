import React from 'react'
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
  ...props
}, ref) => {
  const processedChildren = React.Children.map(children, child => {
    if (typeof child === 'string') {
      const trimmed = child.trim()
      if (!trimmed) return null
      return <span className="lh-1" style={{ transform: 'translateY(1px)' }}>{trimmed}</span>
    }
    if (typeof child === 'number') {
      return <span className="lh-1" style={{ transform: 'translateY(1px)' }}>{child}</span>
    }
    if (React.isValidElement(child) && child.type === 'span') {
      const childProps = child.props || {}
      return (
        <span
          {...childProps}
          className={clsx('lh-1', childProps.className)}
          style={{ ...childProps.style, transform: 'translateY(1px)' }}
        />
      )
    }
    return child
  })

  const renderedIcon = loading ? (
    <span className="d-inline-flex align-items-center" style={{ transform: 'translateY(1px)' }}>
      <Spinner animation="border" size="sm" as="span" role="status" aria-hidden="true" style={{ width: '1em', height: '1em' }} />
    </span>
  ) : icon ? (
    typeof icon === 'string' ? (
      <span className="d-inline-flex align-items-center" style={{ transform: 'translateY(1px)' }}>
        <IconifyIcon icon={icon} className="fs-16" />
      </span>
    ) : (
      <span className="d-inline-flex align-items-center" style={{ transform: 'translateY(1px)' }}>
        {icon}
      </span>
    )
  ) : null

  return (
    <Button
      ref={ref}
      size={size}
      style={{...style, height: '32px' }}
      className={clsx('text-nowrap d-inline-flex align-items-center justify-content-center gap-1', className)}
      disabled={disabled || loading}
      {...props}
    >
      {renderedIcon}
      {processedChildren}
    </Button>
  )
})

AppButton.displayName = 'AppButton'

export default AppButton
