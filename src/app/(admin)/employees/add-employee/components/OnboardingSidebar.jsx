'use client';

import React from 'react';
import { Col } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import OnboardingProgressCard from './OnboardingProgressCard';

const OnboardingSidebar = ({
  activeTab,
  setActiveTab,
  tabs = [],
  localCompletedTabs = {},
  tabErrors = {},
  mandatorySteps = [],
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

  React.useEffect(() => {
    const activeItem = document.querySelector('.step-hover-item.active-step-container');
    if (activeItem) {
      activeItem.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    const activeMobileItem = document.querySelector('.mobile-step-item.active-mobile-step');
    if (activeMobileItem) {
      activeMobileItem.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  }, [activeTab]);

  return (
    <>
      <style>{`
        @keyframes pulse-purple {
          0% { box-shadow: 0 0 0 0 rgba(147, 51, 234, 0.45); }
          70% { box-shadow: 0 0 0 8px rgba(147, 51, 234, 0); }
          100% { box-shadow: 0 0 0 0 rgba(147, 51, 234, 0); }
        }
        .active-pulse {
          animation: pulse-purple 2.2s infinite;
        }
        
        /* Glassy Sidebar Overlay Backgrounds */
        .glassy-sidebar {
          background: linear-gradient(135deg, #f5f3ff 0%, #f1f5f9 100%) !important;
          border-right: 1px solid rgba(120, 120, 120, 0.12) !important;
        }
        [data-bs-theme="dark"] .glassy-sidebar {
          background: linear-gradient(135deg, #0c0a1c 0%, #0f172a 100%) !important;
          border-right: 1px solid rgba(255, 255, 255, 0.05) !important;
        }

        /* Glassmorphic Options & Transitions */
        .step-hover-item {
          transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
          border: 1px solid rgba(255, 255, 255, 0.45) !important;
          border-radius: 12px !important;
          background-color: rgba(255, 255, 255, 0.22) !important;
          backdrop-filter: blur(6px);
          -webkit-backdrop-filter: blur(6px);
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.015);
        }
        .step-hover-item:hover {
          transform: translateY(-1px) translateX(2px);
          background-color: rgba(255, 255, 255, 0.5) !important;
          border-color: rgba(147, 51, 234, 0.12) !important;
          box-shadow: 0 4px 15px rgba(147, 51, 234, 0.04) !important;
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
        }
        .step-hover-item:hover .circle-node.pending {
          border-color: #9333ea !important;
          color: #9333ea !important;
        }
        
        .active-step-container {
          background-color: rgba(255, 255, 255, 0.75) !important;
          border-color: rgba(147, 51, 234, 0.25) !important;
          box-shadow: 0 8px 24px rgba(147, 51, 234, 0.1), inset 0 1px 1px rgba(255, 255, 255, 0.6) !important;
          backdrop-filter: blur(14px) !important;
          -webkit-backdrop-filter: blur(14px) !important;
        }

        .hide-scrollbar::-webkit-scrollbar {
          display: none;
        }

        /* Universal Stepper Styling */
        .step-label {
          font-size: 14px;
          font-weight: 600;
          line-height: 1.3;
          color: var(--bs-heading-color, #0f172a) !important;
          transition: all 0.2s ease;
        }
        .step-label.active {
          font-weight: 700;
          color: #9333ea !important;
        }

        .step-desc-text {
          font-size: 11px;
          line-height: 1.3;
          color: #475569 !important; /* Darker slate for better legibility */
          font-weight: 450;
          transition: all 0.2s ease;
        }

        /* Badge colors */
        .step-badge {
          width: fit-content;
          font-size: 10px !important;
          font-weight: 700 !important;
          letter-spacing: 0.05em;
          text-transform: uppercase;
        }
        .badge-active { background-color: rgba(147, 51, 234, 0.09) !important; color: #7e22ce !important; }
        .badge-completed { background-color: rgba(22, 163, 74, 0.09) !important; color: #15803d !important; }
        .badge-required { background-color: rgba(220, 38, 38, 0.09) !important; color: #b91c1c !important; }
        .badge-optional { background-color: rgba(71, 85, 105, 0.09) !important; color: #334155 !important; }

        /* Circle Node Colors */
        .circle-node {
          transition: all 0.2s ease;
          flex-shrink: 0;
          position: relative;
          z-index: 2;
        }
        .circle-node.active { border-color: #9333ea !important; color: #9333ea !important; box-shadow: 0 0 8px rgba(147, 51, 234, 0.2); }
        .circle-node.completed { border-color: #16a34a !important; color: #16a34a !important; box-shadow: 0 0 6px rgba(22, 163, 74, 0.15); }
        .circle-node.required { border-color: #dc2626 !important; color: #dc2626 !important; box-shadow: 0 0 6px rgba(220, 38, 38, 0.15); }
        .circle-node.pending { border-color: rgba(120, 120, 120, 0.25) !important; color: rgba(120, 120, 120, 0.6) !important; }

        /* --- Dark Mode Accessibility Overrides --- */
        [data-bs-theme="dark"] .step-label {
          color: var(--bs-body-color, #f8fafc) !important;
        }
        [data-bs-theme="dark"] .step-label.active {
          color: #c084fc !important;
        }
        [data-bs-theme="dark"] .step-desc-text { color: rgba(255, 255, 255, 0.5) !important; }

        [data-bs-theme="dark"] .badge-active { background-color: rgba(168, 85, 247, 0.2) !important; color: #e9d5ff !important; }
        [data-bs-theme="dark"] .badge-completed { background-color: rgba(16, 185, 129, 0.2) !important; color: #a7f3d0 !important; }
        [data-bs-theme="dark"] .badge-required { background-color: rgba(239, 68, 68, 0.2) !important; color: #fca5a5 !important; }
        [data-bs-theme="dark"] .badge-optional { background-color: rgba(255, 255, 255, 0.08) !important; color: #cbd5e1 !important; }

        [data-bs-theme="dark"] .circle-node.active { border-color: #c084fc !important; color: #c084fc !important; box-shadow: 0 0 10px rgba(168, 85, 247, 0.35); }
        [data-bs-theme="dark"] .circle-node.completed { border-color: #34d399 !important; color: #34d399 !important; box-shadow: 0 0 8px rgba(16, 185, 129, 0.2); }
        [data-bs-theme="dark"] .circle-node.required { border-color: #f87171 !important; color: #f87171 !important; box-shadow: 0 0 8px rgba(239, 68, 68, 0.2); }
        [data-bs-theme="dark"] .circle-node.pending { border-color: rgba(255, 255, 255, 0.25) !important; color: rgba(255, 255, 255, 0.4) !important; }
        
        [data-bs-theme="dark"] .step-hover-item {
          border: 1px solid rgba(255, 255, 255, 0.04) !important;
          background-color: rgba(255, 255, 255, 0.02) !important;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
        }
        [data-bs-theme="dark"] .step-hover-item:hover {
          background-color: rgba(255, 255, 255, 0.04) !important;
          border-color: rgba(192, 132, 252, 0.15) !important;
          box-shadow: 0 4px 15px rgba(0, 0, 0, 0.25) !important;
        }
        [data-bs-theme="dark"] .step-hover-item:hover .circle-node.pending {
          border-color: #c084fc !important;
          color: #c084fc !important;
        }
        [data-bs-theme="dark"] .active-step-container {
          background-color: rgba(255, 255, 255, 0.07) !important;
          border-color: rgba(192, 132, 252, 0.28) !important;
          box-shadow: 0 8px 24px rgba(168, 85, 247, 0.12), inset 0 1px 1px rgba(255, 255, 255, 0.05) !important;
        }
      `}</style>

      {/* Mobile Horizontal Stepper: Visible on mobile, hidden on desktop */}
      <Col xs={12} className="d-md-none p-0">
        <div 
          className="d-flex flex-row overflow-auto flex-nowrap align-items-center gap-3 py-3 px-3 border-bottom hide-scrollbar" 
          style={{ 
            backgroundColor: 'var(--bs-tertiary-bg, #f8fafc)',
            scrollbarWidth: 'none',
            msOverflowStyle: 'none'
          }}
        >
          {tabs.map((tab, idx) => {
            const isActive = activeTab === tab.key;
            const isCompleted = localCompletedTabs[tab.key] && !tabErrors[tab.key];
            const isMandatory = mandatorySteps.includes(tab.key);
            const isFilled = !isMandatory && isOptionalTabFilled(tab.key, watchedFields);

            let circleBg = 'var(--bs-tertiary-bg, #f8fafc)';
            let borderStyle = 'dashed';
            let renderIcon = <IconifyIcon icon={tab.icon} className="fs-14" />;

            let stateClass = 'pending';
            let badgeClass = 'badge-optional';

            if (isActive) {
              stateClass = 'active';
              badgeClass = 'badge-active';
              borderStyle = 'solid';
            } else if (isMandatory) {
              if (isCompleted) {
                stateClass = 'completed';
                badgeClass = 'badge-completed';
                borderStyle = 'solid';
                renderIcon = <IconifyIcon icon="solar:check-circle-broken" className="fs-14" />;
              } else {
                stateClass = 'required';
                badgeClass = 'badge-required';
                borderStyle = 'solid';
                renderIcon = <IconifyIcon icon="solar:danger-circle-broken" className="fs-14" />;
              }
            } else {
              if (isFilled) {
                stateClass = 'completed';
                badgeClass = 'badge-completed';
                borderStyle = 'solid';
                renderIcon = <IconifyIcon icon="solar:check-circle-broken" className="fs-14" />;
              } else {
                stateClass = 'pending';
                badgeClass = 'badge-optional';
                borderStyle = 'dashed';
              }
            }

            const isBasicTabIncomplete = !localCompletedTabs?.basic;
            const isDisabled = isBasicTabIncomplete && tab.key !== 'basic';

            return (
              <div 
                key={tab.key}
                className={`d-flex align-items-center gap-2 cursor-pointer py-1.5 px-3 rounded-pill flex-shrink-0 mobile-step-item ${isActive ? 'active-mobile-step' : ''}`}
                style={{
                  backgroundColor: isActive ? 'rgba(147, 51, 234, 0.08)' : 'transparent',
                  border: isActive ? '1px solid rgba(147, 51, 234, 0.15)' : '1px solid transparent',
                  transition: 'all 0.25s ease',
                  opacity: isDisabled ? 0.5 : 1,
                  cursor: isDisabled ? 'not-allowed' : 'pointer'
                }}
                onClick={() => {
                  if (!isDisabled) {
                    setActiveTab(tab.key);
                  }
                }}
              >
                <div
                  className={`rounded-circle d-flex align-items-center justify-content-center circle-node ${stateClass} ${isActive ? 'active-pulse' : ''}`}
                  style={{
                    width: '26px',
                    height: '26px',
                    backgroundColor: circleBg,
                    borderStyle: borderStyle,
                    borderWidth: '1px'
                  }}
                >
                  {renderIcon}
                </div>
                <span className={`step-label ${stateClass} fs-12`}>
                  {tab.label}
                  {isMandatory && <span className="text-danger ms-1" title="Required section">*</span>}
                </span>
              </div>
            );
          })}
        </div>
      </Col>

      {/* Desktop Stepper Sidebar: Visible on desktop, hidden on mobile */}
      <Col 
        lg={3} 
        md={4} 
        className="d-none d-md-flex flex-column justify-content-between h-100 glassy-sidebar position-relative overflow-hidden" 
        style={{ 
          minHeight: 0
        }}
      >
        {/* Decorative Glassmorphic Background Blur Spheres */}
        <div 
          className="position-absolute w-100 h-100 pointer-events-none" 
          style={{ 
            top: 0, 
            left: 0, 
            zIndex: 0, 
            opacity: 0.65
          }}
        >
          <div 
            className="position-absolute rounded-circle"
            style={{
              top: '5%',
              left: '-20%',
              width: '180px',
              height: '180px',
              background: 'radial-gradient(circle, rgba(168, 85, 247, 0.15) 0%, rgba(168, 85, 247, 0) 70%)',
              filter: 'blur(25px)'
            }}
          />
          <div 
            className="position-absolute rounded-circle"
            style={{
              top: '40%',
              right: '-15%',
              width: '200px',
              height: '200px',
              background: 'radial-gradient(circle, rgba(59, 130, 246, 0.15) 0%, rgba(59, 130, 246, 0) 70%)',
              filter: 'blur(30px)'
            }}
          />
          <div 
            className="position-absolute rounded-circle"
            style={{
              bottom: '10%',
              left: '10%',
              width: '160px',
              height: '160px',
              background: 'radial-gradient(circle, rgba(236, 72, 153, 0.1) 0%, rgba(236, 72, 153, 0) 70%)',
              filter: 'blur(25px)'
            }}
          />
        </div>

        <div className="d-flex flex-column flex-grow-1 position-relative" style={{ minHeight: 0, zIndex: 1 }}>
          <div className="mb-4 mt-3 px-4 flex-shrink-0">
            <h5 className="text-uppercase tracking-wider fs-11 fw-bold mb-1 text-dark" style={{ letterSpacing: '0.08em', opacity: 0.9 }}>Onboarding Wizard</h5>
            <p className="fs-11 mb-0 text-muted" style={{ opacity: 0.8 }}>Complete all steps to add employee</p>
          </div>

          <div 
            className="position-relative d-flex flex-column pb-3 px-2 overflow-auto hide-scrollbar flex-grow-1"
            style={{ minHeight: 0, gap: '18px' }}
          >
            {/* Vertical Progress Connector Line */}
            <div
              className="position-absolute connector-line d-none d-md-block"
              style={{
                top: '24px',
                bottom: '24px',
                left: '44px', // 12px margin + 16px padding + 16px (half of 32px circle) = 44px!
                width: '0',
                borderLeft: '2px dashed rgba(147, 51, 234, 0.18)',
                zIndex: 0
              }}
            />

            {tabs.map((tab, idx) => {
              const isActive = activeTab === tab.key;
              const isCompleted = localCompletedTabs[tab.key] && !tabErrors[tab.key];
              const hasError = tabErrors[tab.key];
              const isMandatory = mandatorySteps.includes(tab.key);
              const isFilled = !isMandatory && isOptionalTabFilled(tab.key, watchedFields);

              let circleBg = 'var(--bs-tertiary-bg, #f8fafc)';
              let borderStyle = 'dashed';
              let renderIcon = <IconifyIcon icon={tab.icon} className="fs-16" />;

              let stateClass = 'pending';
              let badgeClass = 'badge-optional';

              if (isActive) {
                stateClass = 'active';
                badgeClass = 'badge-active';
                borderStyle = 'solid';
              } else if (isMandatory) {
                if (isCompleted) {
                  stateClass = 'completed';
                  badgeClass = 'badge-completed';
                  borderStyle = 'solid';
                  renderIcon = <IconifyIcon icon="solar:check-circle-broken" className="fs-16" />;
                } else {
                  stateClass = 'required';
                  badgeClass = 'badge-required';
                  borderStyle = 'solid';
                  renderIcon = <IconifyIcon icon="solar:danger-circle-broken" className="fs-16" />;
                }
              } else {
                if (isFilled) {
                  stateClass = 'completed';
                  badgeClass = 'badge-completed';
                  borderStyle = 'solid';
                  renderIcon = <IconifyIcon icon="solar:check-circle-broken" className="fs-16" />;
                } else {
                  stateClass = 'pending';
                  badgeClass = 'badge-optional';
                  borderStyle = 'dashed';
                }
              }

              const isBasicTabIncomplete = !localCompletedTabs?.basic;
              const isDisabled = isBasicTabIncomplete && tab.key !== 'basic';

              return (
                <div
                  key={tab.key}
                  className={`d-flex align-items-center gap-3 cursor-pointer py-3 position-relative step-hover-item ${isActive ? 'active-step-container' : ''}`}
                  style={{
                    zIndex: 1,
                    margin: '0 12px',
                    paddingLeft: '16px',
                    paddingRight: '16px',
                    opacity: isDisabled ? 0.5 : 1,
                    cursor: isDisabled ? 'not-allowed' : 'pointer'
                  }}
                  onClick={() => {
                    if (!isDisabled) {
                      setActiveTab(tab.key);
                    }
                  }}
                >
                  {/* Custom Circular Node */}
                  <div
                    className={`rounded-circle d-flex align-items-center justify-content-center circle-node ${stateClass} ${isActive ? 'active-pulse' : ''}`}
                    style={{
                      width: '32px',
                      height: '32px',
                      backgroundColor: circleBg,
                      borderStyle: borderStyle,
                      borderWidth: '2px'
                    }}
                  >
                    {renderIcon}
                  </div>

                  {/* Step Details Label & Description */}
                  <div className="d-flex flex-column text-start gap-1 flex-grow-1">
                    <div className="d-flex align-items-center justify-content-between gap-2">
                      <span className={`step-label ${stateClass}`}>
                        {tab.label}
                        {isMandatory && <span className="text-danger ms-1" title="Required section">*</span>}
                      </span>
                      <span className={`badge px-2 py-0.5 rounded-pill text-uppercase step-badge ${badgeClass}`}>
                        {isActive 
                          ? (isMandatory ? 'Active • Required' : 'Active • Optional') 
                          : isMandatory 
                            ? (isCompleted ? 'Completed' : 'Required') 
                            : (isFilled ? 'Completed' : 'Optional')}
                      </span>
                    </div>
                    <span className="step-desc-text">
                      {tab.description}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Summary Panel (Sticky Footer inside Sidebar) */}
        <div className="p-4 border-top flex-shrink-0" style={{ backgroundColor: 'var(--bs-tertiary-bg, #f8fafc)' }}>
          <OnboardingProgressCard
            tabs={tabs}
            mandatorySteps={mandatorySteps}
            localCompletedTabs={localCompletedTabs}
            tabErrors={tabErrors}
            watchedFields={watchedFields}
          />
        </div>
      </Col>
    </>
  );
};

export default OnboardingSidebar;
