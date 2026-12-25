'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import LoadingComponent from '@/components/ui/LoadingComponent';
import RecordNotFoundCard from '@/components/ui/RecordNotFoundCard';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';

/**
 * Access Denied display card consuming pre-resolved permissions.
 */
export function AccessDeniedCard({
  featureName,
  requiredAction = 'view',
  title = 'Access Denied',
  backUrl,
}) {
  const router = useRouter();

  return (
    <div className="d-flex justify-content-center align-items-center my-4" style={{ minHeight: '350px' }}>
      <div className="card border-0 shadow-sm text-center py-5 px-4" style={{ maxWidth: '480px' }}>
        <IconifyIcon icon="solar:shield-warning-broken" className="fs-48 text-danger mb-3" />
        <h5 className="text-danger fw-bold">{title}</h5>
        <p className="text-muted mb-3 fs-13">
          You don&apos;t have permission to {requiredAction} this {featureName || 'resource'}.
        </p>
        {backUrl && (
          <div>
            <AppButton variant="outline-secondary" size="sm" onClick={() => router.push(backUrl)}>
              Go Back
            </AppButton>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Universal state guard for ERP details pages.
 * Consumes pre-resolved permissions from useFeaturePermissions (eliminating duplicate network requests)
 * and handles permission loading, access denial, data loading, and record-not-found states cleanly.
 *
 * @param {object} props
 * @param {object} props.config - Module configuration (RESIGNATION_CONFIG)
 * @param {object} [props.can] - Pre-resolved permissions map from useFeaturePermissions
 * @param {boolean} [props.permissionsLoading=false] - RBAC loading state
 * @param {boolean} [props.dataLoading=false] - Record data query loading state
 * @param {object} [props.record] - The loaded record data
 * @param {any} [props.error] - Query error if record failed to fetch
 * @param {React.ReactNode} props.children - Main details layout to render upon successful resolution
 */
export default function DetailsStateGuard({
  config = {},
  can = {},
  permissionsLoading = false,
  dataLoading = false,
  record = null,
  error = null,
  children,
}) {
  // 1. Permissions Loading
  if (permissionsLoading) {
    return (
      <LoadingComponent
        subName={config.subName}
        title={config.title}
        message="Checking permissions..."
      />
    );
  }

  // 2. Permission Denied (Fail-closed: access is denied unless view permission is explicitly truthy)
  if (!can?.view) {
    return (
      <AccessDeniedCard
        featureName={config.title || config.featureName}
        requiredAction="view"
        backUrl={config.basePath}
      />
    );
  }

  // 3. Data Query Loading
  if (dataLoading) {
    return (
      <LoadingComponent
        subName={config.subName}
        title={config.title}
        message={`Loading ${config.modelName?.toLowerCase() || 'record'} details...`}
      />
    );
  }

  // 4. Record Not Found or Fetch Error
  if (error || !record) {
    return (
      <RecordNotFoundCard
        modelName={config.modelName}
        message={error?.message}
        backUrl={config.basePath}
      />
    );
  }

  // 5. Success State: Render Details View
  return children;
}
