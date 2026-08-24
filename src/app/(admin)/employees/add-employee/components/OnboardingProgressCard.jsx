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
      return !!(
        data.employee_previous_organization_name ||
        data.employee_previous_organization_designation ||
        data.employee_previous_organization_joining_date ||
        data.employee_previous_organization_leaving_date
      );
    }
    if (key === 'medical') {
      return !!(
        data.asthma_history ||
        data.diabetes_history ||
        data.heart_disease_history ||
        data.epilepsy_history ||
        data.kidney_disease_history ||
        data.blood_pressure_history ||
        (typeof data.allergy_history === 'string' && data.allergy_history.trim() !== '')
      );
    }
    if (key === 'police_case') {
      return !!(
        data.police_case_history ||
        (typeof data.police_case_description === 'string' && data.police_case_description.trim() !== '')
      );
    }
    if (key === 'bank') {
      return !!(
        (data.account_number && String(data.account_number).trim() !== '') ||
        (data.bank_name && String(data.bank_name).trim() !== '') ||
        (data.branch_name && String(data.branch_name).trim() !== '') ||
        (data.account_holder_name && String(data.account_holder_name).trim() !== '') ||
        (data.bank_address && String(data.bank_address).trim() !== '')
      );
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
    const totalFilled = requiredDone + optionalDone;
    return Math.round((totalFilled / tabs.length) * 100);
  }, [tabs, requiredDone, optionalDone]);

  return (
    <>
      <style>{`
        /* === Clean Light Progress Card === */
        .onb-progress-card-light {
          background-color: #ffffff !important;
          border: 1px solid #e2e8f0 !important;
          border-radius: 12px !important;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04) !important;
        }

        .onb-progress-pill-light {
          background-color: rgba(96, 74, 227, 0.08) !important;
          color: var(--bs-primary, #604ae3) !important;
          border: 1px solid rgba(96, 74, 227, 0.15) !important;
          font-size: 10.5px;
          font-weight: 700;
          padding: 3px 9px;
          border-radius: 6px;
        }

        .onb-progress-track-light {
          height: 6px;
          border-radius: 999px;
          background-color: #f1f5f9 !important;
          overflow: hidden;
        }

        .onb-progress-bar-light {
          height: 100%;
          border-radius: 999px;
          background: linear-gradient(90deg, #604ae3 0%, #818cf8 100%) !important;
          transition: width 0.4s ease;
        }

        .onb-row-required-light {
          background-color: #fef2f2 !important;
          border: 1px solid #fee2e2 !important;
          border-radius: 8px;
        }

        .onb-row-optional-light {
          background-color: #f0fdf4 !important;
          border: 1px solid #dcfce7 !important;
          border-radius: 8px;
        }

        .onb-progress-title {
          color: #0f172a;
        }

        .onb-checklist-label {
          color: #475569;
        }

        /* Dark Mode */
        [data-bs-theme="dark"] .onb-progress-card-light {
          background-color: #1e293b !important;
          border-color: #334155 !important;
        }
        [data-bs-theme="dark"] .onb-progress-title {
          color: #f1f5f9 !important;
        }
        [data-bs-theme="dark"] .onb-checklist-label {
          color: #cbd5e1 !important;
        }
        [data-bs-theme="dark"] .onb-progress-pill-light {
          background-color: rgba(129, 140, 248, 0.15) !important;
          color: #c7d2fe !important;
          border-color: rgba(129, 140, 248, 0.3) !important;
        }
        [data-bs-theme="dark"] .onb-progress-track-light {
          background-color: #0f172a !important;
        }
        [data-bs-theme="dark"] .onb-row-required-light {
          background-color: rgba(239, 68, 68, 0.12) !important;
          border-color: rgba(239, 68, 68, 0.25) !important;
        }
        [data-bs-theme="dark"] .onb-row-required-light .text-danger {
          color: #f87171 !important;
        }
        [data-bs-theme="dark"] .onb-row-optional-light {
          background-color: rgba(34, 197, 94, 0.12) !important;
          border-color: rgba(34, 197, 94, 0.25) !important;
        }
        [data-bs-theme="dark"] .onb-row-optional-light .text-success {
          color: #34d399 !important;
        }
      `}</style>

      <div className="p-3 onb-progress-card-light">
        {/* Header and percentage pill */}
        <div className="d-flex align-items-center justify-content-between mb-2">
          <h6 className="fs-12 fw-bold onb-progress-title m-0" style={{ letterSpacing: '-0.01em' }}>Onboarding Progress</h6>
          <span className="badge onb-progress-pill-light">
            {progressPercent}% Done
          </span>
        </div>
        
        {/* Progress Bar */}
        <div className="onb-progress-track-light mb-3">
          <div
            className="onb-progress-bar-light"
            role="progressbar"
            aria-valuenow={progressPercent}
            aria-valuemin="0"
            aria-valuemax="100"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Required & Optional Counter Panels */}
        <div className="d-flex flex-column gap-2">
          <div className="d-flex align-items-center justify-content-between p-2 onb-row-required-light">
            <div className="d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:star-fall-minimalistic-bold" className="text-danger fs-14" />
              <span className="fs-11 onb-checklist-label fw-semibold">Required Checklist</span>
            </div>
            <span className="fw-bold fs-11 text-danger">
              {requiredDone} / {requiredTotal}
            </span>
          </div>

          <div className="d-flex align-items-center justify-content-between p-2 onb-row-optional-light">
            <div className="d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:checklist-bold-duotone" className="text-success fs-14" />
              <span className="fs-11 onb-checklist-label fw-semibold">Optional Sections</span>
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
