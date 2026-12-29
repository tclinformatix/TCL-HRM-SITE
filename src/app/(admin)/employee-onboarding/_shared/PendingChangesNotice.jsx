'use client';

import React from 'react';
import Link from 'next/link';
import { Alert } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import { FEATURE_KEYS, guideAnchor, useFeaturePermissions } from '@/core';
import { onboardingRequestUrl } from '../onboarding-requests/config/module.config';
import { onboardingRequestApi } from '../onboarding-requests/utils/onboardingRequestApi';

/**
 * Tells whoever opens an employee that some of what they see is about to change.
 * `section` limits the notice to one section, such as `salary_structure`.
 */
export default function PendingChangesNotice({ employeeId, section, className = 'mb-3' }) {
  const { can } = useFeaturePermissions(FEATURE_KEYS.ONBOARDING_REQUESTS, ['view']);
  const { data = [] } = useQuery({
    queryKey: ['employee-pending-changes', employeeId],
    queryFn: () => onboardingRequestApi.pendingForEmployee(employeeId),
    enabled: Boolean(employeeId),
    retry: false,
  });

  const requests = (Array.isArray(data) ? data : []).filter(
    (request) => !section || request.sections.some((item) => item.key === section)
  );
  if (!requests.length) return null;

  return (
    <Alert
      variant="warning"
      className={`fs-13 ${className}`}
      {...guideAnchor('onboarding-requests.pending_notice')}
    >
      <strong>Changes waiting for approval.</strong> The current information stays until they are
      approved.
      {requests.map((request) => (
        <div key={request.id}>
          {request.sections.map((item) => item.label).join(', ')}
          {request.submitted_by_name ? `, submitted by ${request.submitted_by_name}` : ''}
          {can.view && (
            <>
              {' '}
              <Link href={onboardingRequestUrl(request.id, request.company_id)}>
                View request #{request.id}
              </Link>
            </>
          )}
        </div>
      ))}
    </Alert>
  );
}
