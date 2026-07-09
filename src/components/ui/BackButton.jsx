import React from 'react'

import Button from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import clsx from 'clsx'
import { useNavigationHistory } from '@/context/NavigationHistoryContext'

const BackButton = React.forwardRef(({
  onClick,
  className,
  variant = 'outline-secondary',
  size = 'sm',
  text = 'Back',
  fallbackUrl = '/',
  ...props
}, ref) => {
  const { goBack } = useNavigationHistory()

  const handleBackClick = (e) => {
    if (onClick) {
      onClick(e)
    } else {
      goBack(fallbackUrl)
    }
  }

  return (
    <Button
      ref={ref}
      variant={variant}
      size={size}
      onClick={handleBackClick}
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
