'use client';

import React from 'react';
import { Col } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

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
        .step-hover-item {
          transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .step-hover-item:hover {
          transform: translateX(4px);
          background-color: rgba(147, 51, 234, 0.03) !important;
        }
        .step-hover-item:hover .circle-node.pending {
          border-color: #9333ea !important;
          color: #9333ea !important;
        }
        .hide-scrollbar::-webkit-scrollbar {
          display: none;
        }

        /* Universal Stepper Styling */
        .step-label {
          font-size: 13px;
          font-weight: 500;
          line-height: 1.2;
          transition: all 0.2s ease;
        }
        .step-label.active {
          font-weight: 700;
          color: #9333ea !important;
        }
        .step-label.completed {
          color: #16a34a !important;
        }
        .step-label.required {
          color: #dc2626 !important;
        }
        .step-label.pending {
          color: #475569 !important;
        }

        .step-desc-text {
          font-size: 10px;
          line-height: 1.1;
          color: #64748b !important;
          transition: all 0.2s ease;
        }

        /* Badge colors */
        .step-badge {
          width: fit-content;
          font-size: 9px !important;
          letter-spacing: 0.04em;
        }
        .badge-active { background-color: rgba(147, 51, 234, 0.08) !important; color: #9333ea !important; }
        .badge-completed { background-color: rgba(22, 163, 74, 0.08) !important; color: #16a34a !important; }
        .badge-required { background-color: rgba(220, 38, 38, 0.08) !important; color: #dc2626 !important; }
        .badge-optional { background-color: rgba(71, 85, 105, 0.08) !important; color: #475569 !important; }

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
        [data-bs-theme="dark"] .step-label.active { color: #c084fc !important; }
        [data-bs-theme="dark"] .step-label.completed { color: #34d399 !important; }
        [data-bs-theme="dark"] .step-label.required { color: #f87171 !important; }
        [data-bs-theme="dark"] .step-label.pending { color: #94a3b8 !important; }
        [data-bs-theme="dark"] .step-desc-text { color: rgba(255, 255, 255, 0.5) !important; }

        [data-bs-theme="dark"] .badge-active { background-color: rgba(168, 85, 247, 0.2) !important; color: #e9d5ff !important; }
        [data-bs-theme="dark"] .badge-completed { background-color: rgba(16, 185, 129, 0.2) !important; color: #a7f3d0 !important; }
        [data-bs-theme="dark"] .badge-required { background-color: rgba(239, 68, 68, 0.2) !important; color: #fca5a5 !important; }
        [data-bs-theme="dark"] .badge-optional { background-color: rgba(255, 255, 255, 0.08) !important; color: #cbd5e1 !important; }

        [data-bs-theme="dark"] .circle-node.active { border-color: #c084fc !important; color: #c084fc !important; box-shadow: 0 0 10px rgba(168, 85, 247, 0.35); }
        [data-bs-theme="dark"] .circle-node.completed { border-color: #34d399 !important; color: #34d399 !important; box-shadow: 0 0 8px rgba(16, 185, 129, 0.2); }
        [data-bs-theme="dark"] .circle-node.required { border-color: #f87171 !important; color: #f87171 !important; box-shadow: 0 0 8px rgba(239, 68, 68, 0.2); }
        [data-bs-theme="dark"] .circle-node.pending { border-color: rgba(255, 255, 255, 0.25) !important; color: rgba(255, 255, 255, 0.4) !important; }
        
        [data-bs-theme="dark"] .step-hover-item:hover {
          background-color: rgba(255, 255, 255, 0.02) !important;
        }
        [data-bs-theme="dark"] .step-hover-item:hover .circle-node.pending {
          border-color: #c084fc !important;
          color: #c084fc !important;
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

            return (
              <div 
                key={tab.key}
                className="d-flex align-items-center gap-2 cursor-pointer py-1.5 px-3 rounded-pill flex-shrink-0"
                style={{
                  backgroundColor: isActive ? 'rgba(147, 51, 234, 0.08)' : 'transparent',
                  border: isActive ? '1px solid rgba(147, 51, 234, 0.15)' : '1px solid transparent',
                  transition: 'all 0.25s ease'
                }}
                onClick={() => setActiveTab(tab.key)}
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
        className="d-none d-md-flex flex-column justify-content-between h-100" 
        style={{ 
          backgroundColor: 'var(--bs-tertiary-bg, #f8fafc)', 
          borderRight: '1px solid rgba(120, 120, 120, 0.15)',
          minHeight: 0
        }}
      >
        <div className="d-flex flex-column flex-grow-1" style={{ minHeight: 0 }}>
          <div className="mb-4 mt-3 px-4 flex-shrink-0">
            <h5 className="text-uppercase tracking-wider fs-11 fw-bold mb-1 text-dark" style={{ letterSpacing: '0.08em', opacity: 0.9 }}>Onboarding Wizard</h5>
            <p className="fs-11 mb-0 text-muted" style={{ opacity: 0.8 }}>Complete all steps to add employee</p>
          </div>

          <div 
            className="position-relative d-flex flex-column gap-3 pb-3 px-2 overflow-auto hide-scrollbar flex-grow-1"
            style={{ minHeight: 0 }}
          >
            {/* Vertical Progress Connector Line */}
            <div
              className="position-absolute connector-line"
              style={{
                top: '24px',
                bottom: '24px',
                left: '40px',
                width: '2px',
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

              return (
                <div
                  key={tab.key}
                  className={`d-flex align-items-center gap-3 cursor-pointer py-2.5 rounded position-relative step-hover-item ${isActive ? 'active-step-container' : ''}`}
                  style={{
                    zIndex: 1,
                    backgroundColor: isActive ? 'rgba(147, 51, 234, 0.05)' : 'transparent',
                    borderLeft: isActive ? '3px solid #9333ea' : '3px solid transparent',
                    borderRadius: '0 8px 8px 0',
                    paddingLeft: isActive ? '21px' : '24px',
                    paddingRight: '16px',
                    boxShadow: isActive ? '0 4px 12px rgba(0, 0, 0, 0.04)' : 'none',
                    transition: 'all 0.25s ease'
                  }}
                  onClick={() => setActiveTab(tab.key)}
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
                      </span>
                      <span className={`badge px-2 py-0.5 rounded-pill text-uppercase step-badge ${badgeClass}`}>
                        {isActive ? 'Active' : isMandatory ? (isCompleted ? 'Completed' : 'Required') : (isFilled ? 'Completed' : 'Optional')}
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
          <div className="p-3 rounded-3" style={{ backgroundColor: 'var(--bs-card-bg, #ffffff)', border: '1px solid rgba(120, 120, 120, 0.12)' }}>
            <h6 className="fs-12 fw-bold text-dark mb-2">Onboarding Progress</h6>
            <div className="d-flex flex-column gap-2 fs-11 text-muted">
              <div className="d-flex justify-content-between">
                <span>Required steps:</span>
                <span className="fw-semibold text-danger">
                  {mandatorySteps.filter(key => localCompletedTabs[key] && !tabErrors[key]).length} / {mandatorySteps.length}
                </span>
              </div>
              <div className="d-flex justify-content-between">
                <span>Optional steps:</span>
                <span className="fw-semibold text-success">
                  {tabs.filter(t => !mandatorySteps.includes(t.key)).filter(t => isOptionalTabFilled(t.key, watchedFields)).length} / {tabs.length - mandatorySteps.length}
                </span>
              </div>
              <div className="progress mt-1" style={{ height: '6px' }}>
                <div
                  className="progress-bar bg-primary rounded-pill"
                  role="progressbar"
                  style={{
                    width: `${Math.round((Object.values(localCompletedTabs).filter(Boolean).length / tabs.length) * 100)}%`,
                    transition: 'width 0.4s ease'
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </Col>
    </>
  );
};

export default OnboardingSidebar;
