import React from 'react'

import Button from '@/components/ui/AppButton';
import clsx from 'clsx'
import { useNavigationHistory } from '@/context/NavigationHistoryContext'

const BackButton = React.forwardRef(({
  className,
  variant = 'outline-secondary',
  size = 'sm',
  text = 'Back',
  fallbackUrl = '/',
  loading: externalLoading,
  ...props
}, ref) => {
  const { goBack } = useNavigationHistory()
  const [internalLoading, setInternalLoading] = React.useState(false)

  const loading = externalLoading !== undefined ? externalLoading : internalLoading

  const handleBackClick = (e) => {
    if (e && typeof e.preventDefault === 'function') {
      e.preventDefault()
    }
    setInternalLoading(true)
    goBack(fallbackUrl)
  }

  return (
    <Button
      ref={ref}
      variant={variant}
      size={size}
      onClick={handleBackClick}
      className={clsx('d-inline-flex align-items-center text-nowrap', className)}
      icon="solar:arrow-left-broken"
      loading={loading}
      {...props}
    >
      {text}
    </Button>
  )
})

BackButton.displayName = 'BackButton'

export default BackButton
