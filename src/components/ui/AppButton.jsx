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
  pill = false,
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
    <Button
      ref={ref}
      size={size}
      style={{ height: pill ? '34px' : '32px', borderRadius: pill ? '50rem' : undefined, ...style }}
      className={clsx(
        'text-nowrap d-inline-flex align-items-center justify-content-center gap-1',
        pill && 'rounded-pill px-3',
        className
      )}
      disabled={disabled || isBtnLoading}
      onClick={handleClick}
      {...props}
    >
      {renderedIcon}
      {processedChildren}
    </Button>
  )
})

AppButton.displayName = 'AppButton'

export default AppButton
