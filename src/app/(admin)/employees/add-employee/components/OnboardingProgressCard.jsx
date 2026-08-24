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
    <>
      <style>{`
        .glassy-progress-card {
          background-color: rgba(255, 255, 255, 0.7) !important;
          border: 1px solid rgba(var(--bs-primary-rgb, 96, 74, 227), 0.12) !important;
          box-shadow: 0 4px 16px 0 rgba(0, 0, 0, 0.03) !important;
          border-radius: 12px !important;
        }

        .glassy-progress-title {
          color: var(--bs-heading-color, #1e293b) !important;
        }

        .glassy-progress-pill {
          background-color: rgba(var(--bs-primary-rgb, 96, 74, 227), 0.08) !important;
          color: var(--bs-primary, #604ae3) !important;
          border: 1px solid rgba(var(--bs-primary-rgb, 96, 74, 227), 0.1) !important;
        }

        .glassy-progress-row-required {
          background-color: rgba(239, 68, 68, 0.03) !important;
          border: 1px solid rgba(239, 68, 68, 0.1) !important;
        }

        .glassy-progress-row-optional {
          background-color: rgba(34, 197, 94, 0.03) !important;
          border: 1px solid rgba(34, 197, 94, 0.1) !important;
        }

        /* Dark mode overrides */
        [data-bs-theme="dark"] .glassy-progress-card {
          background-color: rgba(15, 23, 42, 0.5) !important;
          border: 1px solid rgba(var(--bs-primary-rgb, 96, 74, 227), 0.15) !important;
          box-shadow: 0 4px 16px 0 rgba(0, 0, 0, 0.15) !important;
        }

        [data-bs-theme="dark"] .glassy-progress-pill {
          background-color: rgba(var(--bs-primary-rgb, 96, 74, 227), 0.15) !important;
          color: #a5b4fc !important;
          border: 1px solid rgba(var(--bs-primary-rgb, 96, 74, 227), 0.2) !important;
        }

        [data-bs-theme="dark"] .glassy-progress-row-required {
          background-color: rgba(239, 68, 68, 0.06) !important;
          border: 1px solid rgba(239, 68, 68, 0.15) !important;
        }

        [data-bs-theme="dark"] .glassy-progress-row-optional {
          background-color: rgba(34, 197, 94, 0.06) !important;
          border: 1px solid rgba(34, 197, 94, 0.15) !important;
        }
      `}</style>

      <div className="p-3 glassy-progress-card">
        {/* Header and percentage pill */}
        <div className="d-flex align-items-center justify-content-between mb-2">
          <h6 className="fs-12 fw-bold glassy-progress-title m-0" style={{ letterSpacing: '-0.01em' }}>Onboarding Progress</h6>
          <span 
            className="badge rounded-pill fw-bold glassy-progress-pill" 
            style={{ 
              fontSize: '10px',
              padding: '4px 8px'
            }}
          >
            {progressPercent}% Done
          </span>
        </div>
        
        {/* Sleek Gradient Progress Bar */}
        <div className="progress mb-3" style={{ height: '6px', backgroundColor: 'rgba(var(--bs-primary-rgb, 96, 74, 227), 0.06)' }}>
          <div
            className="progress-bar rounded-pill progress-bar-shimmer"
            role="progressbar"
            aria-valuenow={progressPercent}
            aria-valuemin="0"
            aria-valuemax="100"
            style={{
              width: `${progressPercent}%`,
              transition: 'width 0.5s cubic-bezier(0.4, 0, 0.2, 1)'
            }}
          />
        </div>

        {/* Required & Optional Counter Panels */}
        <div className="d-flex flex-column gap-2">
          <div className="d-flex align-items-center justify-content-between p-2 rounded-2 glassy-progress-row-required">
            <div className="d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:star-fall-minimalistic-bold" className="text-danger fs-14" />
              <span className="fs-11 text-muted" style={{ fontWeight: '500' }}>Required Checklist</span>
            </div>
            <span className="fw-bold fs-11 text-danger">
              {requiredDone} / {requiredTotal}
            </span>
          </div>

          <div className="d-flex align-items-center justify-content-between p-2 rounded-2 glassy-progress-row-optional">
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
    </>
  );
};

export default OnboardingProgressCard;
