'use client'

import React from 'react'
import NotFound from '@/app/not-found'
import ErrorPage from '@/app/error'
import LoadingComponent from '@/components/ui/LoadingComponent'
import AccessDenied from './AccessDenied'

/**
 * Unified guard component for managing Permissions, Initial Loading, and API Error states.
 * Eliminates redundant nesting of PageAccessGuard inside ModuleStateGuard.
 *
 * @param {object} props
 * @param {boolean} [props.canView] - Boolean indicating if user can view this page (from useModulePermissions)
 * @param {boolean} [props.isDenied] - Boolean indicating if access is explicitly denied
 * @param {string} [props.featureName] - Name of the feature for access denied messaging
 * @param {object|null} [props.apiError] - The error returned from listing hooks
 * @param {function} [props.setApiError] - Setter to clear the error on refresh
 * @param {boolean} [props.initLoading] - Whether module metadata or data is still loading
 * @param {string} [props.subName='ERP & HRM'] - Subtitle shown on loading card
 * @param {string} [props.title=''] - Main page title shown on loading card
 * @param {string} [props.message='Loading...'] - Custom message shown under the spinner
 * @param {React.ReactNode} [props.accessDeniedComponent] - Custom access denied view
 * @param {React.ReactNode} props.children - Main page layout to render once authorized and ready
 */
export const ModuleStateGuard = ({
  canView = true,
  isDenied = false,
  featureName = '',
  apiError = null,
  setApiError = null,
  initLoading = false,
  subName = 'ERP & HRM',
  title = '',
  message = 'Loading...',
  accessDeniedComponent = null,
  children,
}) => {
  // 1. Gated Access Denied Check (Synchronous)
  if (isDenied || canView === false) {
    if (accessDeniedComponent) return accessDeniedComponent
    return (
      <AccessDenied
        featureName={title || featureName || 'this module'}
        requiredAction="view"
      />
    )
  }

  // 2. API Error Handling (404 / 500)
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

  // 3. Initial Loading State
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

  // 4. Authorized and Loaded: Render Children
  return children
}

export const ModulePageGuard = ModuleStateGuard
export default ModuleStateGuard
