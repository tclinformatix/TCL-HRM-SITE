'use client'

import React from 'react'
import NotFound from '@/app/not-found'
import ErrorPage from '@/app/error'
import LoadingComponent from '@/components/ui/LoadingComponent'

/**
 * Standard guard component for managing initial loading and API error states inside inventory/ERP modules.
 *
 * @param {object} props
 * @param {object|null} props.apiError - The error returned from the listing hooks
 * @param {function} props.setApiError - Setter to clear the error on refresh
 * @param {boolean} props.initLoading - State checking whether module metadata is still loading
 * @param {string} [props.subName='Inventory Management'] - Subtitle shown on loading card
 * @param {string} [props.title=''] - Main page title shown on loading card
 * @param {string} [props.message='Loading...'] - Custom message shown under the spinner
 * @param {React.ReactNode} props.children - Main page layout to render once loaded
 */
export const ModuleStateGuard = ({
  apiError,
  setApiError,
  initLoading,
  subName = 'Inventory Management',
  title = '',
  message = 'Loading...',
  children,
}) => {
  if (apiError) {
    if (apiError.status === 404) {
      return <NotFound />
    }
    if (apiError.status === 500) {
      return (
        <ErrorPage
          error={apiError}
          reset={() => {
            if (setApiError) setApiError(null)
            window.location.reload()
          }}
        />
      )
    }
  }

  if (initLoading) {
    const displayMessage = message && !message.toLowerCase().includes('checking') ? message : 'Loading...'
    return (
      <LoadingComponent
        subName={subName}
        title={title}
        message={displayMessage}
      />
    )
  }

  return children
}

export default ModuleStateGuard
