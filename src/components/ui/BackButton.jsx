import React from 'react'

import Button from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import clsx from 'clsx'

const BackButton = React.forwardRef(({
  onClick,
  className,
  variant = 'outline-secondary',
  size = 'sm',
  text = 'Back',
  ...props
}, ref) => {
  return (
    <Button
      ref={ref}
      variant={variant}
      size={size}
      onClick={onClick}
      className={clsx('d-inline-flex align-items-center text-nowrap', className)}
      {...props}
    >
      <IconifyIcon icon="solar:arrow-left-broken" className="" />
      {/* {text} */}
      Back
    </Button>
  )
})

BackButton.displayName = 'BackButton'

export default BackButton
