'use client';

import { useQuery } from '@tanstack/react-query';
import { http } from '@/utils/httpClient';

const PROFILE_ENDPOINT = '/api/system_manager/common-properties/my-profile/';

export const fetchCurrentProfile = () => http.get(PROFILE_ENDPOINT);

/**
 * Universal hook providing the authenticated employee's profile and company ID.
 * Caches in TanStack Query across all employee self-service ("My") pages.
 */
export function useCurrentEmployee() {
  const {
    data: profile,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: ['my-profile'],
    queryFn: fetchCurrentProfile,
    staleTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const companyId = profile?.company?.id ? String(profile.company.id) : '';

  return {
    profile,
    companyId,
    company: profile?.company || null,
    employeeId: profile?.employee_id || '',
    fullName: profile?.full_name || '',
    isSuperuser: Boolean(profile?.is_superuser),
    isEmployee: Boolean(profile?.is_employee),
    department: profile?.department || null,
    designation: profile?.designation || null,
    workingLocation: profile?.working_location || null,
    contactInformation: profile?.contact_information || null,
    picture: profile?.picture || null,
    isLoading,
    isFetching,
    error,
    refetch,
  };
}

export default useCurrentEmployee;
