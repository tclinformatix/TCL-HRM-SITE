'use client';

import { useCallback, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { employeeApi } from '../../employee-list/utils/employeeApi';
import { employeeDetailAPI } from '../utils/employeeDetailApi';

const optionalFetch = async (fn) => {
  try {
    return await fn();
  } catch (_) {
    return null;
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

  const { data: tabSections = {} } = useQuery({
    queryKey: ['employee-profile-section', employeeId, activeTab],
    queryFn: async () => {
      if (activeTab === 'personal_info') {
        return {
          personal_information: await optionalFetch(() =>
            employeeDetailAPI.getPersonalDetails(employeeId)
          ),
        };
      }
      if (activeTab === 'nationality') {
        return {
          nationality_information: await optionalFetch(() =>
            employeeDetailAPI.getNationalityDetails(employeeId)
          ),
        };
      }
      if (activeTab === 'contact') {
        return {
          contact_information: await optionalFetch(() =>
            employeeDetailAPI.getContactDetails(employeeId)
          ),
        };
      }
      if (activeTab === 'education_career') {
        const [educational_information, work_experience] = await Promise.all([
          optionalFetch(() => employeeDetailAPI.getEducationalDetails(employeeId)),
          optionalFetch(() => employeeDetailAPI.getWorkExperience(employeeId)),
        ]);
        return { educational_information, work_experience };
      }
      if (activeTab === 'bank') {
        return {
          bank_information: await optionalFetch(() =>
            employeeDetailAPI.getBankInfo(employeeId)
          ),
        };
      }
      if (activeTab === 'compliance_health') {
        const [medical_history, police_case_information] = await Promise.all([
          optionalFetch(() => employeeDetailAPI.getMedicalHistory(employeeId)),
          optionalFetch(() => employeeDetailAPI.getPoliceCase(employeeId)),
        ]);
        return { medical_history, police_case_information };
      }
      return {};
    },
    enabled: Boolean(employeeId && baseEmployee),
  });

  const { data: workScheduleData = null } = useQuery({
    queryKey: ['employee-profile-schedule', employeeId],
    queryFn: () => optionalFetch(() => employeeDetailAPI.getWorkSchedule(employeeId)),
    enabled: Boolean(employeeId && baseEmployee && activeTab === 'schedule'),
  });

  const {
    data: salaryStructureData = null,
    isLoading: salaryStructureLoading,
  } = useQuery({
    queryKey: ['employee-profile-salary', employeeId],
    queryFn: () =>
      optionalFetch(() => employeeDetailAPI.getSalaryStructureAssignment(employeeId)),
    enabled: Boolean(employeeId && baseEmployee && activeTab === 'salary'),
  });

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
    ]);
  }, [queryClient, employeeId]);

  return {
    employeeData,
    workScheduleData,
    salaryStructureData,
    salaryStructureLoading: Boolean(salaryStructureLoading && activeTab === 'salary'),
    loading: baseLoading,
    error: baseError?.message || null,
    refetch: refetchBase,
    refreshProfile,
  };
}

export default useEmployeeProfileData;
