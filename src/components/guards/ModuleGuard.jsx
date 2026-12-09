'use client';

import React from 'react';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { AccessDeniedCard } from '@/components/guards/DetailsStateGuard';
import ErrorPage from '@/app/error';
import NotFound from '@/app/not-found';

/**
 * Universal Guard for ERP listing pages.
 * Replaces both PageAccessGuard and ModuleStateGuard with zero redundant network checks.
 *
 * @param {object} props
 * @param {object} props.config - Module configuration (e.g. RESIGNATION_CONFIG)
 * @param {object} [props.can] - Pre-resolved permissions map from useFeaturePermissions
 * @param {boolean} [props.loading=false] - Permissions or initial metadata loading
 * @param {any} [props.apiError] - API error if any
 * @param {React.ReactNode} props.children
 */
export default function ModuleGuard({
  config = {},
  can = {},
  loading = false,
  apiError = null,
  children,
}) {
  // 1. Loading State
  if (loading) {
    return (
      <LoadingComponent
        subName={config.subName}
        title={config.title}
        message="Loading..."
      />
    );
  }

  // 2. Permission Denied State (Fail-closed: access is denied unless view permission is explicitly truthy)
  if (!can?.view) {
    return (
      <AccessDeniedCard
        featureName={config.title || config.featureName}
        requiredAction="view"
      />
    );
  }

  // 3. API Errors
  if (apiError) {
    if (apiError.status === 403) {
      return (
        <AccessDeniedCard
          featureName={config.title || config.featureName}
          requiredAction="view"
        />
      );
    }
    if (apiError.status === 404) {
      return <NotFound />;
    }
    if (apiError.status === 500) {
      return <ErrorPage error={apiError} reset={() => window.location.reload()} />;
    }
  }

  // 4. Content
  return children;
}
