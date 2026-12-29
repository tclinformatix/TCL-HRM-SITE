'use client';

import React from 'react';
import { Alert } from 'react-bootstrap';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { CrudWorkbenchPage } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { employeeApi } from '@/app/(admin)/employees/employee-list/utils/employeeApi';
import AddEmployee from '../../../add-employee/components/AddEmployee';

import { ONBOARDING_REQUESTS_CONFIG } from '../../config/module.config';
import { onboardingRequestApi } from '../../utils/onboardingRequestApi';

const FEATURES = { [ONBOARDING_REQUESTS_CONFIG.featureName]: ['view', 'update'] };
const COMPANY_SCOPE = { utilsApi: employeeApi.getUtils, syncUrl: false, showSelector: false };
const PERMISSIONS = { canView: true, canCreate: true, isReadOnly: false };

function EditRejectedRequest({ companies }) {
  const { id } = useParams();
  const { data: request, isLoading, error } = useQuery({
    queryKey: ['onboarding-request-edit', id],
    queryFn: () => onboardingRequestApi.getById(id),
    // The form is filled once; a background refresh must not replace what HR is typing.
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });

  if (isLoading) return <LoadingComponent message="Loading the request..." />;
  if (error) return <Alert variant="danger">{error.message || 'Failed to load the request.'}</Alert>;
  if (!request?.can_resubmit || !request?.form) {
    return (
      <Alert variant="warning">Only a rejected request for a new employee can be edited.</Alert>
    );
  }
  return <AddEmployee companies={companies} uiPermissions={PERMISSIONS} request={request} />;
}

/**
 * Edit & Resubmit: the Add Employee form, filled with a rejected request.
 */
export default function EditOnboardingRequestPage() {
  return (
    <CrudWorkbenchPage
      config={ONBOARDING_REQUESTS_CONFIG}
      title="Edit & Resubmit"
      subName="Employee Onboarding"
      features={FEATURES}
      requiredPermission="update"
      companyScope={COMPANY_SCOPE}
      filterContainer={false}
      className="position-relative"
    >
      {({ companies }) => <EditRejectedRequest companies={companies} />}
    </CrudWorkbenchPage>
  );
}
