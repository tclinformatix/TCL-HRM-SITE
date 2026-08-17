'use client';

import React, { useMemo } from 'react';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const OnboardingProgressCard = ({
  tabs = [],
  mandatorySteps = [],
  localCompletedTabs = {},
  tabErrors = {},
  watchedFields = {}
}) => {
  const isOptionalTabFilled = (key, data) => {
    if (!data) return false;
    if (key === 'work_experience') {
      return !!(data.employee_previous_organization_name || data.employee_previous_organization_designation);
    }
    if (key === 'medical') {
      return !!(data.employee_blood_pressure || data.employee_any_food_allergies || data.employee_chronic_illness_details || data.employee_any_other_medical_history);
    }
    if (key === 'police_case') {
      return !!(data.employee_any_police_case_history || data.employee_any_police_case_details);
    }
    if (key === 'bank') {
      return !!(data.employee_bank_account_no || data.employee_bank_name || data.employee_bank_account_name);
    }
    return false;
  };

  // Calculations
  const requiredTotal = mandatorySteps.length;
  const requiredDone = useMemo(() => {
    return mandatorySteps.filter(key => localCompletedTabs[key] && !tabErrors[key]).length;
  }, [mandatorySteps, localCompletedTabs, tabErrors]);

  const optionalTotal = tabs.length - requiredTotal;
  const optionalDone = useMemo(() => {
    return tabs
      .filter(t => !mandatorySteps.includes(t.key))
      .filter(t => isOptionalTabFilled(t.key, watchedFields)).length;
  }, [tabs, mandatorySteps, watchedFields]);

  const progressPercent = useMemo(() => {
    if (tabs.length === 0) return 0;
    const completedCount = Object.values(localCompletedTabs).filter(Boolean).length;
    return Math.round((completedCount / tabs.length) * 100);
  }, [tabs, localCompletedTabs]);

  return (
    <div 
      className="p-3 rounded-3" 
      style={{ 
        backgroundColor: 'var(--bs-card-bg, #ffffff)', 
        border: '1px solid rgba(147, 51, 234, 0.12)',
        boxShadow: '0 4px 20px -5px rgba(147, 51, 234, 0.05)'
      }}
    >
      {/* Header and percentage pill */}
      <div className="d-flex align-items-center justify-content-between mb-2">
        <h6 className="fs-12 fw-bold text-dark m-0" style={{ letterSpacing: '-0.01em' }}>Onboarding Progress</h6>
        <span 
          className="badge rounded-pill fw-bold" 
          style={{ 
            backgroundColor: 'rgba(147, 51, 234, 0.08)', 
            color: '#9333ea',
            fontSize: '10px',
            padding: '4px 8px'
          }}
        >
          {progressPercent}% Done
        </span>
      </div>
      
      {/* Sleek Gradient Progress Bar */}
      <div className="progress mb-3" style={{ height: '6px', backgroundColor: 'rgba(147, 51, 234, 0.04)' }}>
        <div
          className="progress-bar rounded-pill"
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin="0"
          aria-valuemax="100"
          style={{
            width: `${progressPercent}%`,
            background: 'linear-gradient(90deg, #9333ea 0%, #a855f7 100%)',
            transition: 'width 0.5s cubic-bezier(0.4, 0, 0.2, 1)'
          }}
        />
      </div>

      {/* Required & Optional Counter Panels */}
      <div className="d-flex flex-column gap-2">
        <div 
          className="d-flex align-items-center justify-content-between p-2 rounded-2" 
          style={{ 
            backgroundColor: 'rgba(239, 68, 68, 0.01)', 
            border: '1px solid rgba(239, 68, 68, 0.05)' 
          }}
        >
          <div className="d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:star-fall-minimalistic-bold" className="text-danger fs-14" />
            <span className="fs-11 text-muted" style={{ fontWeight: '500' }}>Required Checklist</span>
          </div>
          <span className="fw-bold fs-11 text-danger">
            {requiredDone} / {requiredTotal}
          </span>
        </div>

        <div 
          className="d-flex align-items-center justify-content-between p-2 rounded-2" 
          style={{ 
            backgroundColor: 'rgba(34, 197, 94, 0.01)', 
            border: '1px solid rgba(34, 197, 94, 0.05)' 
          }}
        >
          <div className="d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:checklist-bold-duotone" className="text-success fs-14" />
            <span className="fs-11 text-muted" style={{ fontWeight: '500' }}>Optional Sections</span>
          </div>
          <span className="fw-bold fs-11 text-success">
            {optionalDone} / {optionalTotal}
          </span>
        </div>
      </div>
    </div>
  );
};

export default OnboardingProgressCard;
