import React from 'react'
import { Button } from 'react-bootstrap'
import clsx from 'clsx'

const AppButton = React.forwardRef(({
  size = 'sm',
  className,
  children,
  ...props
}, ref) => {
  return (
    <Button
      ref={ref}
      size={size}
      className={clsx('text-nowrap d-inline-flex align-items-center justify-content-center gap-0', className)}
      {...props}
    >
      {children}
    </Button>
  )
})

AppButton.displayName = 'AppButton'

export default AppButton
