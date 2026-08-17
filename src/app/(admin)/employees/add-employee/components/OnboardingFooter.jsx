'use client';

import React from 'react';
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const OnboardingFooter = ({
  currentStepIndex,
  totalSteps,
  handlePrevStep,
  handleNextStep,
  loading,
  uiPermissions = {},
  handleCancel
}) => {
  const isLastStep = currentStepIndex === totalSteps - 1;

  return (
    <div 
      className="p-4 pt-3 border-top mt-auto flex-shrink-0" 
      style={{ 
        backgroundColor: 'var(--bs-card-bg, #ffffff)',
        boxShadow: '0 -4px 20px -10px rgba(0, 0, 0, 0.05)'
      }}
    >
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
        {/* Step Navigation Group */}
        <div className="d-flex gap-2">
          <AppButton
            variant="soft-secondary"
            className="px-4"
            disabled={currentStepIndex === 0}
            onClick={handlePrevStep}
            type="button"
            icon="solar:arrow-left-broken"
          >
            Back
          </AppButton>

          {currentStepIndex < totalSteps - 1 && (
            <AppButton
              variant="primary"
              className="px-4"
              onClick={handleNextStep}
              type="button"
              icon="solar:arrow-right-broken"
            >
              Next Step
            </AppButton>
          )}
        </div>

        {/* Action Group: Create & Cancel */}
        <div className="d-flex gap-2">
          {uiPermissions.canCreate && (
            <AppButton
              variant={isLastStep ? "success" : "outline-primary"}
              type="submit"
              className="px-4"
              disabled={loading}
              loading={loading}
              icon="solar:user-plus-broken"
            >
              Create Employee
            </AppButton>
          )}

          <AppButton
            variant="soft-danger"
            className="px-4"
            type="button"
            onClick={handleCancel}
            disabled={loading}
            icon="solar:close-circle-broken"
          >
            {uiPermissions.isReadOnly ? 'Back' : 'Cancel'}
          </AppButton>
        </div>
      </div>
    </div>
  );
};

export default OnboardingFooter;
