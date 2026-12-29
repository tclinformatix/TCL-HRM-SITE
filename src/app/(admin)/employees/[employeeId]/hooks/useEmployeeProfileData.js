'use client';

import { useCallback, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { employeeApi } from '../../employee-list/utils/employeeApi';
import { employeeDetailAPI } from '../utils/employeeDetailApi';

const isConfirmedMissingError = (err) => {
  if (!err || typeof err !== 'object') return false;
  const status = err.status ?? err.response?.status;
  if (status === 404 || err.code === 'NOT_FOUND') {
    return true;
  }
  return (
    status === 400 &&
    /no\s+[\w\s]+matches the given query/i.test(String(err.message || ''))
  );
};

const fetchOptionalSection = async (fn) => {
  try {
    return await fn();
  } catch (err) {
    if (isConfirmedMissingError(err)) {
      return null;
    }
    throw err;
  }
};

/**
 * Loads the core employee record alongside tab-scoped profile subsections via TanStack Query.
 */
export function useEmployeeProfileData(employeeId, activeTab = 'personal_info') {
  const queryClient = useQueryClient();

  const {
    data: baseEmployee,
    isLoading: baseLoading,
    error: baseError,
    refetch: refetchBase,
  } = useQuery({
    queryKey: ['employee-profile-base', employeeId],
    queryFn: async () => {
      const response = await employeeApi.getById(employeeId);
      if (!response) {
        throw new Error('Employee not found');
      }
      return response;
    },
    enabled: Boolean(employeeId),
  });

  const sectionQuery = useQuery({
    queryKey: ['employee-profile-section', employeeId, activeTab],
    retry: false,
    queryFn: async () => {
      if (activeTab === 'personal_info') {
        return {
          personal_information: await fetchOptionalSection(() =>
            employeeDetailAPI.getPersonalDetails(employeeId)
          ),
        };
      }
      if (activeTab === 'nationality') {
        return {
          nationality_information: await fetchOptionalSection(() =>
            employeeDetailAPI.getNationalityDetails(employeeId)
          ),
        };
      }
      if (activeTab === 'contact') {
        return {
          contact_information: await fetchOptionalSection(() =>
            employeeDetailAPI.getContactDetails(employeeId)
          ),
        };
      }
      if (activeTab === 'education_career') {
        const [educational_information, work_experience] = await Promise.all([
          fetchOptionalSection(() => employeeDetailAPI.getEducationalDetails(employeeId)),
          fetchOptionalSection(() => employeeDetailAPI.getWorkExperience(employeeId)),
        ]);
        return { educational_information, work_experience };
      }
      if (activeTab === 'bank') {
        return {
          bank_information: await fetchOptionalSection(() =>
            employeeDetailAPI.getBankInfo(employeeId)
          ),
        };
      }
      if (activeTab === 'compliance_health') {
        const [medical_history, police_case_information] = await Promise.all([
          fetchOptionalSection(() => employeeDetailAPI.getMedicalHistory(employeeId)),
          fetchOptionalSection(() => employeeDetailAPI.getPoliceCase(employeeId)),
        ]);
        return { medical_history, police_case_information };
      }
      return {};
    },
    enabled: Boolean(employeeId && baseEmployee),
  });

  const scheduleQuery = useQuery({
    queryKey: ['employee-profile-schedule', employeeId],
    retry: false,
    queryFn: () => fetchOptionalSection(() => employeeDetailAPI.getWorkSchedule(employeeId)),
    enabled: Boolean(employeeId && baseEmployee && activeTab === 'schedule'),
  });

  const salaryQuery = useQuery({
    queryKey: ['employee-profile-salary', employeeId],
    retry: false,
    queryFn: () =>
      fetchOptionalSection(() => employeeDetailAPI.getSalaryStructureAssignment(employeeId)),
    enabled: Boolean(employeeId && baseEmployee && activeTab === 'salary'),
  });

  const tabSections = sectionQuery.data || {};
  const workScheduleData = scheduleQuery.data ?? null;
  const salaryStructureData = salaryQuery.data ?? null;

  const activeSectionQuery =
    activeTab === 'salary'
      ? salaryQuery
      : activeTab === 'schedule'
      ? scheduleQuery
      : activeTab === 'reporting'
      ? null
      : sectionQuery;

  const sectionLoading = Boolean(
    employeeId &&
      activeSectionQuery &&
      (baseLoading ||
        activeSectionQuery.isLoading ||
        (activeSectionQuery.isFetching &&
          activeSectionQuery.data === undefined &&
          !activeSectionQuery.isError))
  );
  const sectionError = activeSectionQuery?.error?.message || null;
  const retrySection = useCallback(() => activeSectionQuery?.refetch?.(), [activeSectionQuery]);

  const employeeData = useMemo(() => {
    if (!baseEmployee) return null;
    return {
      personal_information: null,
      contact_information: null,
      educational_information: null,
      work_experience: null,
      nationality_information: null,
      medical_history: null,
      police_case_information: null,
      bank_information: null,
      ...baseEmployee,
      ...Object.fromEntries(
        Object.entries(tabSections || {}).filter(([, val]) => val !== undefined && val !== null)
      ),
    };
  }, [baseEmployee, tabSections]);

  const refreshProfile = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['employee-profile-base', employeeId] }),
      queryClient.invalidateQueries({ queryKey: ['employee-profile-section', employeeId] }),
      queryClient.invalidateQueries({ queryKey: ['employee-profile-schedule', employeeId] }),
      queryClient.invalidateQueries({ queryKey: ['employee-profile-salary', employeeId] }),
      queryClient.invalidateQueries({ queryKey: ['employee-pending-changes', employeeId] }),
    ]);
  }, [queryClient, employeeId]);

  return {
    employeeData,
    workScheduleData,
    salaryStructureData,
    salaryStructureLoading: Boolean(salaryQuery.isLoading && activeTab === 'salary'),
    baseLoading,
    sectionLoading,
    loading: Boolean(baseLoading || sectionLoading),
    error: baseError?.message || null,
    sectionError,
    retrySection,
    refetch: refetchBase,
    refreshProfile,
  };
}

export default useEmployeeProfileData;
