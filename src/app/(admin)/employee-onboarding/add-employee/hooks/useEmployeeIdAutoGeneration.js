'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { onboardingApi } from '../utils/onboardingApi';

/**
 * Manages automatic employee ID generation with monotonic request sequencing
 * and immediate invalidation of stale automatic IDs on context or manual edits.
 */
export function useEmployeeIdAutoGeneration({
  companyId,
  appointmentLocationId,
  workingLocationId,
  departmentId,
  isReadOnly = false,
  /** The form starts with an ID of its own: keep it until the user asks for a new one. */
  keepInitialId = false,
  setValue,
  fetchEmployeeId = onboardingApi.autoGenerateEmployeeId,
}) {
  const [isGeneratingId, setIsGeneratingId] = useState(false);
  const [generatedId, setGeneratedId] = useState('');
  const [idGenerationError, setIdGenerationError] = useState('');
  const [isIdManuallyChanged, setIsIdManuallyChanged] = useState(keepInitialId);

  const requestSeqRef = useRef(0);
  const manualRef = useRef(keepInitialId);
  const lastContextKeyRef = useRef(null);

  const primaryLocation = appointmentLocationId || workingLocationId || '';
  const contextKey =
    companyId && primaryLocation
      ? `${companyId}|${primaryLocation}|${departmentId || ''}`
      : '';

  const invalidateInFlight = useCallback(() => {
    requestSeqRef.current += 1;
    setIsGeneratingId(false);
  }, []);

  const clearAutomaticId = useCallback(
    ({ clearError = true } = {}) => {
      setGeneratedId('');
      if (clearError) {
        setIdGenerationError('');
      }
      if (!manualRef.current) {
        setValue('employee_id', '', { shouldValidate: true, shouldDirty: true });
      }
    },
    [setValue]
  );

  const generateAndApplyEmployeeId = useCallback(
    async ({
      targetCompanyId = companyId,
      targetLocationId = primaryLocation,
      targetDepartmentId = departmentId || '',
    } = {}) => {
      const reqId = ++requestSeqRef.current;
      try {
        setIsGeneratingId(true);
        setIdGenerationError('');
        const employeeId = await fetchEmployeeId({
          companyId: targetCompanyId,
          locationId: targetLocationId,
          departmentId: targetDepartmentId,
        });

        if (requestSeqRef.current !== reqId || manualRef.current) {
          return;
        }

        setGeneratedId(employeeId);
        setValue('employee_id', employeeId, { shouldValidate: true, shouldDirty: true });
      } catch (err) {
        if (requestSeqRef.current !== reqId || manualRef.current) {
          return;
        }
        setGeneratedId('');
        setValue('employee_id', '', { shouldValidate: true, shouldDirty: true });
        setIdGenerationError(err?.message || 'Failed to generate employee ID');
      } finally {
        if (requestSeqRef.current === reqId) {
          setIsGeneratingId(false);
        }
      }
    },
    [companyId, primaryLocation, departmentId, fetchEmployeeId, setValue]
  );

  useEffect(() => {
    const contextChanged =
      lastContextKeyRef.current !== null && lastContextKeyRef.current !== contextKey;
    lastContextKeyRef.current = contextKey;

    if (contextChanged) {
      requestSeqRef.current += 1;
      setIsGeneratingId(false);
      clearAutomaticId();
    }

    if (isReadOnly || manualRef.current || !contextKey) {
      return undefined;
    }

    generateAndApplyEmployeeId({
      targetCompanyId: companyId,
      targetLocationId: primaryLocation,
      targetDepartmentId: departmentId || '',
    });

    return () => {
      requestSeqRef.current += 1;
    };
  }, [
    contextKey,
    companyId,
    primaryLocation,
    departmentId,
    isReadOnly,
    clearAutomaticId,
    generateAndApplyEmployeeId,
  ]);

  const handleManualGenerateEmployeeId = useCallback(
    (onBlocked) => {
      if (isReadOnly) {
        onBlocked?.('generate employee IDs for');
        return;
      }
      if (!companyId || !primaryLocation) {
        setIdGenerationError('Please select company and location first');
        return;
      }
      manualRef.current = false;
      setIsIdManuallyChanged(false);
      invalidateInFlight();
      clearAutomaticId();
      generateAndApplyEmployeeId({
        targetCompanyId: companyId,
        targetLocationId: primaryLocation,
        targetDepartmentId: departmentId || '',
      });
    },
    [
      isReadOnly,
      companyId,
      primaryLocation,
      departmentId,
      invalidateInFlight,
      clearAutomaticId,
      generateAndApplyEmployeeId,
    ]
  );

  const handleEmployeeIdChange = useCallback(
    (value, onBlocked) => {
      if (isReadOnly) {
        onBlocked?.('modify employee IDs for');
        return;
      }
      if (value !== generatedId) {
        manualRef.current = true;
        setIsIdManuallyChanged(true);
        setGeneratedId('');
        setIdGenerationError('');
        invalidateInFlight();
      }
    },
    [isReadOnly, generatedId, invalidateInFlight]
  );

  const resetAutomaticMode = useCallback(() => {
    manualRef.current = false;
    setIsIdManuallyChanged(false);
    invalidateInFlight();
    clearAutomaticId();
  }, [invalidateInFlight, clearAutomaticId]);

  return {
    isGeneratingId,
    generatedId,
    idGenerationError,
    isIdManuallyChanged,
    handleManualGenerateEmployeeId,
    handleEmployeeIdChange,
    resetAutomaticMode,
  };
}

export default useEmployeeIdAutoGeneration;
