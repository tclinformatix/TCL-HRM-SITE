'use client';

import React from 'react';
import { Col } from 'react-bootstrap';
import { useSearchParams } from 'next/navigation';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import OnboardingProgressCard from './OnboardingProgressCard';
import { guideAnchor } from '@/guidance/anchor';

// Literal strings so the guide anchor check can find them in the source.
const STEP_ANCHORS = {
  basic: 'add-employee.step.basic',
  personal: 'add-employee.step.personal',
  contact: 'add-employee.step.contact',
  education: 'add-employee.step.education',
  nationality: 'add-employee.step.nationality',
  salary_structure: 'add-employee.step.salary_structure',
  work_schedule: 'add-employee.step.work_schedule',
  work_experience: 'add-employee.step.work_experience',
  bank: 'add-employee.step.bank',
  medical: 'add-employee.step.medical',
  police_case: 'add-employee.step.police_case',
};

const OnboardingSidebar = ({
  activeTab,
  setActiveTab,
  tabs = [],
  localCompletedTabs = {},
  tabErrors = {},
  mandatorySteps = [],
  watchedFields = {}
}) => {
  // ?guide-capture=1 lets the user guide's screenshot run open later steps without filling
  // earlier ones. It only moves between steps; Create still validates every required step.
  const guideCapture = useSearchParams().get('guide-capture') === '1';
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

  React.useEffect(() => {
    const activeItem = document.querySelector('.onb-step-item.active-step');
    if (activeItem) {
      activeItem.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    const activeMobileItem = document.querySelector('.mobile-step-item.active-mobile-step');
    if (activeMobileItem) {
      activeMobileItem.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  }, [activeTab]);

  // Resolve visual status for each tab
  const getTabState = (tab) => {
    const isActive = activeTab === tab.key;
    const isMandatory = mandatorySteps.includes(tab.key);
    const isFilled = !isMandatory && isOptionalTabFilled(tab.key, watchedFields);
    const isCompleted = isMandatory
      ? (!!localCompletedTabs[tab.key] && !tabErrors[tab.key])
      : isFilled;

    let state = 'pending'; // 'active' | 'completed' | 'required' | 'pending'
    let badgeText = isMandatory ? 'Required' : 'Optional';
    let badgeStyle = 'badge-optional';
    let iconName = tab.icon;

    if (isActive) {
      state = 'active';
      badgeText = 'Active';
      badgeStyle = 'badge-active';
    } else if (isMandatory) {
      if (isCompleted) {
        state = 'completed';
        badgeText = 'Completed';
        badgeStyle = 'badge-completed';
        iconName = 'solar:check-circle-bold';
      } else {
        state = 'required';
        badgeText = 'Required';
        badgeStyle = 'badge-required';
        iconName = 'solar:danger-circle-bold';
      }
    } else {
      if (isCompleted) {
        state = 'completed';
        badgeText = 'Completed';
        badgeStyle = 'badge-completed';
        iconName = 'solar:check-circle-bold';
      } else {
        state = 'pending';
        badgeText = 'Optional';
        badgeStyle = 'badge-optional';
      }
    }

    return { isActive, isCompleted, isMandatory, isFilled, state, badgeText, badgeStyle, iconName };
  };

  return (
    <>
      <style>{`
        /* === Sidebar Container === */
        .onb-sidebar-container {
          background-color: #f8fafc !important;
          border-right: 1px solid #e2e8f0 !important;
        }
        [data-bs-theme="dark"] .onb-sidebar-container {
          background-color: #0f172a !important;
          border-right: 1px solid #1e293b !important;
        }

        /* === Step Navigation Items === */
        .onb-step-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 10px 14px;
          border-radius: 10px;
          background-color: #ffffff;
          border: 1px solid #e2e8f0;
          transition: all 0.2s ease;
          position: relative;
        }
        .onb-step-item.clickable-step {
          cursor: pointer !important;
        }
        .onb-step-item.clickable-step:hover {
          background-color: #f1f5f9;
          border-color: #cbd5e1;
          transform: translateX(2px);
        }
        .onb-step-item.non-clickable-step {
          cursor: not-allowed !important;
          opacity: 0.65;
        }
        .onb-step-item.active-step {
          background-color: #ffffff !important;
          border: 1.5px solid var(--bs-primary, #604ae3) !important;
          box-shadow: 0 3px 12px rgba(96, 74, 227, 0.1) !important;
          cursor: default !important;
          opacity: 1 !important;
        }
        .onb-step-item.active-step::before {
          content: '';
          position: absolute;
          left: 0;
          top: 8px;
          bottom: 8px;
          width: 3.5px;
          border-radius: 0 4px 4px 0;
          background-color: var(--bs-primary, #604ae3);
        }

        /* === Icons / Circle Badges === */
        .onb-step-icon-wrap {
          width: 34px;
          height: 34px;
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          transition: all 0.2s ease;
        }
        .onb-step-icon-wrap.state-active {
          background: linear-gradient(135deg, var(--bs-primary, #604ae3) 0%, #4f46e5 100%);
          color: #ffffff;
          box-shadow: 0 2px 6px rgba(96, 74, 227, 0.3);
        }
        .onb-step-icon-wrap.state-completed {
          background-color: #ecfdf5;
          color: #10b981;
          border: 1px solid #a7f3d0;
        }
        .onb-step-icon-wrap.state-required {
          background-color: #fef2f2;
          color: #ef4444;
          border: 1px solid #fecaca;
        }
        .onb-step-icon-wrap.state-pending {
          background-color: #f1f5f9;
          color: #64748b;
          border: 1px solid #e2e8f0;
        }

        /* === Step Typography === */
        .onb-step-title {
          font-size: 13px;
          font-weight: 600;
          color: #0f172a;
          line-height: 1.3;
          margin: 0;
        }
        .active-step .onb-step-title {
          font-weight: 700;
          color: var(--bs-primary, #604ae3);
        }
        .onb-step-desc {
          font-size: 11px;
          color: #64748b;
          margin: 0;
          line-height: 1.3;
        }

        /* === Pill Badges === */
        .onb-badge {
          font-size: 10px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.03em;
          padding: 2px 8px;
          border-radius: 6px;
          white-space: nowrap;
        }
        .badge-active {
          background-color: rgba(96, 74, 227, 0.08);
          color: var(--bs-primary, #604ae3);
          border: 1px solid rgba(96, 74, 227, 0.2);
        }
        .badge-completed {
          background-color: #ecfdf5;
          color: #059669;
          border: 1px solid #a7f3d0;
        }
        .badge-required {
          background-color: #fef2f2;
          color: #dc2626;
          border: 1px solid #fecaca;
        }
        .badge-optional {
          background-color: #f1f5f9;
          color: #64748b;
          border: 1px solid #e2e8f0;
        }

        /* === Dark Mode Support === */
        [data-bs-theme="dark"] .onb-sidebar-container {
          background-color: #0f172a !important;
          border-right: 1px solid #1e293b !important;
        }
        [data-bs-theme="dark"] .onb-step-item {
          background-color: #1e293b;
          border-color: #334155;
        }
        [data-bs-theme="dark"] .onb-step-item.clickable-step:hover {
          background-color: #283548 !important;
          border-color: #475569 !important;
        }
        [data-bs-theme="dark"] .onb-step-item.clickable-step:hover .onb-step-title {
          color: #ffffff !important;
        }
        [data-bs-theme="dark"] .onb-step-item.clickable-step:hover .onb-step-desc {
          color: #cbd5e1 !important;
        }
        [data-bs-theme="dark"] .onb-step-item.active-step {
          background-color: rgba(99, 102, 241, 0.12) !important;
          border-color: #6366f1 !important;
          box-shadow: 0 4px 14px rgba(99, 102, 241, 0.18) !important;
        }
        [data-bs-theme="dark"] .onb-step-item.active-step::before {
          background-color: #818cf8;
        }
        [data-bs-theme="dark"] .onb-step-title {
          color: #f1f5f9;
        }
        [data-bs-theme="dark"] .active-step .onb-step-title {
          color: #818cf8;
          font-weight: 700;
        }
        [data-bs-theme="dark"] .onb-step-desc {
          color: #94a3b8;
        }

        /* Dark Mode Icon Badges */
        [data-bs-theme="dark"] .onb-step-icon-wrap.state-active {
          background: linear-gradient(135deg, #6366f1 0%, #4f46e5 100%);
          color: #ffffff;
          box-shadow: 0 2px 8px rgba(99, 102, 241, 0.4);
          border: none;
        }
        [data-bs-theme="dark"] .onb-step-icon-wrap.state-completed {
          background-color: rgba(16, 185, 129, 0.15);
          color: #34d399;
          border: 1px solid rgba(52, 211, 153, 0.3);
        }
        [data-bs-theme="dark"] .onb-step-icon-wrap.state-required {
          background-color: rgba(239, 68, 68, 0.15);
          color: #f87171;
          border: 1px solid rgba(248, 113, 113, 0.3);
        }
        [data-bs-theme="dark"] .onb-step-icon-wrap.state-pending {
          background-color: rgba(148, 163, 184, 0.1);
          color: #94a3b8;
          border: 1px solid rgba(148, 163, 184, 0.2);
        }

        /* Dark Mode Badges */
        [data-bs-theme="dark"] .badge-active {
          background-color: rgba(99, 102, 241, 0.2);
          color: #a5b4fc;
          border: 1px solid rgba(129, 140, 248, 0.4);
        }
        [data-bs-theme="dark"] .badge-completed {
          background-color: rgba(16, 185, 129, 0.15);
          color: #34d399;
          border: 1px solid rgba(52, 211, 153, 0.3);
        }
        [data-bs-theme="dark"] .badge-required {
          background-color: rgba(239, 68, 68, 0.15);
          color: #f87171;
          border: 1px solid rgba(248, 113, 113, 0.3);
        }
        [data-bs-theme="dark"] .badge-optional {
          background-color: rgba(148, 163, 184, 0.12);
          color: #94a3b8;
          border: 1px solid rgba(148, 163, 184, 0.2);
        }

        /* Header & Mobile Dark Mode */
        .onb-wizard-heading {
          color: #0f172a;
        }
        [data-bs-theme="dark"] .onb-wizard-heading {
          color: #f1f5f9 !important;
        }
        .onb-sidebar-footer {
          background-color: inherit;
          border-top: 1px solid #e2e8f0;
        }
        [data-bs-theme="dark"] .onb-sidebar-footer {
          border-top: 1px solid #1e293b !important;
        }

        .onb-mobile-stepper-container {
          background-color: #f8fafc;
          border-bottom: 1px solid #e2e8f0;
        }
        [data-bs-theme="dark"] .onb-mobile-stepper-container {
          background-color: #0f172a !important;
          border-bottom: 1px solid #1e293b !important;
        }

        .onb-mobile-step-item {
          background-color: #ffffff;
          border: 1px solid #e2e8f0;
          transition: all 0.2s ease;
          cursor: default;
        }
        .onb-mobile-step-item.active-mobile-step {
          background-color: rgba(96, 74, 227, 0.1);
          border: 1.5px solid var(--bs-primary, #604ae3);
        }
        [data-bs-theme="dark"] .onb-mobile-step-item {
          background-color: #1e293b !important;
          border-color: #334155 !important;
        }
        [data-bs-theme="dark"] .onb-mobile-step-item.active-mobile-step {
          background-color: rgba(99, 102, 241, 0.2) !important;
          border-color: #818cf8 !important;
        }

        .hide-scrollbar::-webkit-scrollbar {
          display: none;
        }

        /* Custom Vertical Scrollbar */
        .onb-custom-scrollbar {
          overflow-y: auto;
          scrollbar-width: thin;
          scrollbar-color: rgba(96, 74, 227, 0.3) transparent;
        }
        .onb-custom-scrollbar::-webkit-scrollbar {
          width: 5px;
        }
        .onb-custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .onb-custom-scrollbar::-webkit-scrollbar-thumb {
          background-color: rgba(96, 74, 227, 0.25);
          border-radius: 999px;
          transition: background-color 0.2s ease;
        }
        .onb-custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background-color: rgba(96, 74, 227, 0.5);
        }
        [data-bs-theme="dark"] .onb-custom-scrollbar {
          scrollbar-color: rgba(129, 140, 248, 0.35) transparent;
        }
        [data-bs-theme="dark"] .onb-custom-scrollbar::-webkit-scrollbar-thumb {
          background-color: rgba(129, 140, 248, 0.3);
        }
        [data-bs-theme="dark"] .onb-custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background-color: rgba(129, 140, 248, 0.55);
        }
      `}</style>

      {/* Mobile Horizontal Stepper */}
      <Col xs={12} className="d-md-none p-0">
        <div 
          className="d-flex flex-row overflow-auto flex-nowrap align-items-center gap-2 py-2 px-3 onb-mobile-stepper-container hide-scrollbar" 
          style={{ 
            scrollbarWidth: 'none',
            msOverflowStyle: 'none'
          }}
        >
          {tabs.map((tab) => {
            const { isActive, isMandatory, state, iconName, isCompleted } = getTabState(tab);
            const isClickable = (isCompleted || guideCapture) && !isActive;

            return (
              <div 
                key={tab.key}
                {...guideAnchor(STEP_ANCHORS[tab.key])}
                className={`d-flex align-items-center gap-2 py-1.5 px-3 rounded-pill flex-shrink-0 onb-mobile-step-item ${isActive ? 'active-mobile-step' : ''} ${isClickable ? 'clickable-step' : (isActive ? '' : 'non-clickable-step')}`}
                onClick={() => {
                  if (isClickable && typeof setActiveTab === 'function') {
                    setActiveTab(tab.key);
                  }
                }}
                style={{
                  cursor: isClickable ? 'pointer' : (isActive ? 'default' : 'not-allowed'),
                  opacity: (!isCompleted && !isActive) ? 0.65 : 1,
                }}
                title={isClickable ? `Go to ${tab.label}` : (isActive ? `Current Step` : `Complete previous steps to access`)}
              >
                <div
                  className={`onb-step-icon-wrap state-${state}`}
                  style={{ width: '24px', height: '24px', borderRadius: '6px' }}
                >
                  <IconifyIcon icon={iconName} className="fs-12" />
                </div>
                <span className="onb-step-title fs-12">
                  {tab.label}
                  {isMandatory && <span className="text-danger ms-1">*</span>}
                </span>
              </div>
            );
          })}
        </div>
      </Col>

      {/* Desktop Stepper Sidebar */}
      <Col 
        lg={3} 
        md={4} 
        className="d-none d-md-flex flex-column justify-content-between h-100 onb-sidebar-container position-relative overflow-hidden" 
        style={{ minHeight: 0 }}
      >
        <div className="d-flex flex-column flex-grow-1 position-relative" style={{ minHeight: 0 }}>
          {/* Header */}
          <div className="pt-3 pb-2 px-3 flex-shrink-0">
            <div className="d-flex align-items-center gap-2 mb-1">
              <div 
                className="d-flex align-items-center justify-content-center rounded-2"
                style={{
                  width: 32,
                  height: 32,
                  background: 'rgba(96, 74, 227, 0.12)',
                  color: 'var(--bs-primary, #604ae3)',
                  flexShrink: 0
                }}
              >
                <IconifyIcon icon="solar:clipboard-list-bold-duotone" style={{ fontSize: '18px' }} />
              </div>
              <div>
                <h5 className="m-0 fs-12 fw-bold text-uppercase onb-wizard-heading" style={{ letterSpacing: '0.05em' }}>Onboarding Wizard</h5>
                <p className="fs-11 text-muted mb-0">Complete all steps to add employee</p>
              </div>
            </div>
            <hr className="my-2 text-muted" style={{ opacity: 0.1 }} />
          </div>

          {/* Stepper list */}
          <div 
            className="d-flex flex-column pb-3 px-3 overflow-auto onb-custom-scrollbar flex-grow-1"
            style={{ minHeight: 0, gap: '8px' }}
          >
            {tabs.map((tab) => {
              const { isActive, isMandatory, state, badgeText, badgeStyle, iconName, isCompleted } = getTabState(tab);
              const isClickable = (isCompleted || guideCapture) && !isActive;

              return (
                <div
                  key={tab.key}
                  {...guideAnchor(STEP_ANCHORS[tab.key])}
                  className={`onb-step-item ${isActive ? 'active-step' : ''} ${isClickable ? 'clickable-step' : (isActive ? '' : 'non-clickable-step')}`}
                  onClick={() => {
                    if (isClickable && typeof setActiveTab === 'function') {
                      setActiveTab(tab.key);
                    }
                  }}
                  title={isClickable ? `Go to ${tab.label}` : (isActive ? `Current Step` : `Complete previous steps to access`)}
                >
                  {/* Step Icon Badge */}
                  <div className={`onb-step-icon-wrap state-${state}`}>
                    <IconifyIcon icon={iconName} className="fs-16" />
                  </div>

                  {/* Step Title & Description */}
                  <div className="d-flex flex-column text-start flex-grow-1" style={{ minWidth: 0 }}>
                    <div className="d-flex align-items-center justify-content-between gap-1">
                      <span className="onb-step-title text-truncate">
                        {tab.label}
                        {isMandatory && <span className="text-danger ms-1">*</span>}
                      </span>
                      <span className={`onb-badge ${badgeStyle}`}>
                        {badgeText}
                      </span>
                    </div>
                    <span className="onb-step-desc text-truncate">
                      {tab.description}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Progress Card */}
        <div className="p-3 flex-shrink-0 onb-sidebar-footer">
          <div {...guideAnchor('add-employee.progress')}>
          <OnboardingProgressCard
            tabs={tabs}
            mandatorySteps={mandatorySteps}
            localCompletedTabs={localCompletedTabs}
            tabErrors={tabErrors}
            watchedFields={watchedFields}
          />
          </div>
        </div>
      </Col>
    </>
  );
};

export default OnboardingSidebar;
