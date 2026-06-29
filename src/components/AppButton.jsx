import React from 'react'
import { Button } from 'react-bootstrap'
import clsx from 'clsx'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const AppButton = React.forwardRef(({
  size = 'sm',
  className,
  children,
  style,
  icon,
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
    return child
  })

  const renderedIcon = icon ? (
    typeof icon === 'string' ? (
      <IconifyIcon icon={icon} className="fs-16" />
    ) : (
      icon
    )
  ) : null

  return (
    <Button
      ref={ref}
      size={size}
      style={{...style, height: '32px' }}
      className={clsx('text-nowrap d-inline-flex align-items-center justify-content-center gap-1', className)}
      {...props}
    >
      {renderedIcon}
      {processedChildren}
    </Button>
  )
})

AppButton.displayName = 'AppButton'

export default AppButton
