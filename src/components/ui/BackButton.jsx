import React from 'react'

import { useRouter } from 'next/navigation'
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
  onClick,
  ...props
}, ref) => {
  const router = useRouter()
  const { goBack, getPreviousUrl } = useNavigationHistory()
  const [internalLoading, setInternalLoading] = React.useState(false)

  const loading = externalLoading !== undefined ? externalLoading : internalLoading

  const handleBackClick = (e) => {
    if (e && typeof e.preventDefault === 'function') {
      e.preventDefault()
    }
    setInternalLoading(true)

    if (typeof onClick === 'function') {
      try {
        const result = onClick(e)
        if (result && typeof result.finally === 'function') {
          result.finally(() => {
            setTimeout(() => setInternalLoading(false), 500)
          })
        }
      } catch (err) {
        setInternalLoading(false)
      }
      return
    }

    const currentPath = typeof window !== 'undefined' ? window.location.pathname : ''
    const previousUrl = typeof getPreviousUrl === 'function' ? getPreviousUrl() : null
    const previousPathname = previousUrl ? previousUrl.split('?')[0] : ''
    const isLoop = previousPathname === currentPath || (previousPathname && previousPathname.startsWith(currentPath + '/'))

    try {
      if (isLoop) {
        router.push(fallbackUrl)
      } else if (typeof goBack === 'function') {
        goBack(fallbackUrl)
      } else {
        router.push(fallbackUrl)
      }
    } catch (err) {
      console.error('BackButton context navigation failed:', err)
      try {
        router.push(fallbackUrl)
      } catch (routerErr) {
        console.error('BackButton router navigation failed:', routerErr)
        window.location.href = fallbackUrl
      }
    } finally {
      setTimeout(() => {
        setInternalLoading(false)
      }, 1500)
    }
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
