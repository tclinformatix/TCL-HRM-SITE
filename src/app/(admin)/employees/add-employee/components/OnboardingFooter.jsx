'use client';

import React from 'react';
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { guideAnchor } from '@/guidance/anchor';

const OnboardingFooter = ({
  currentStepIndex,
  totalSteps,
  handlePrevStep,
  handleNextStep,
  handleSkipStep,
  isOptionalStep = false,
  loading,
  uiPermissions = {},
  handleCancel,
  isCreateDisabled = false,
  isNextDisabled = false
}) => {
  const isLastStep = currentStepIndex === totalSteps - 1;

  return (
    <div 
      className="p-4 pt-3 border-top mt-auto flex-shrink-0 glassy-footer"
    >
      <div className="d-flex flex-column flex-sm-row justify-content-between align-items-stretch align-items-sm-center gap-3">
        {/* Step Navigation Group */}
        <div className="d-flex gap-2 flex-grow-1 flex-sm-grow-0">
          <AppButton
            variant="soft-secondary"
            className="flex-grow-1 px-3 px-sm-4"
            disabled={currentStepIndex === 0}
            onClick={handlePrevStep}
            {...guideAnchor('add-employee.footer.back')}
            type="button"
            icon="solar:arrow-left-broken"
          >
            Back
          </AppButton>

          {isOptionalStep && !isLastStep && (
            <AppButton
              variant="soft-warning"
              className="flex-grow-1 px-3 px-sm-4"
              onClick={handleSkipStep}
              {...guideAnchor('add-employee.footer.skip')}
              type="button"
              disabled={loading}
              icon="solar:forward-2-broken"
            >
              Skip
            </AppButton>
          )}

          {currentStepIndex < totalSteps - 1 && (
            <AppButton
              variant="primary"
              className="flex-grow-1 px-3 px-sm-4"
              onClick={handleNextStep}
              {...guideAnchor('add-employee.footer.next')}
              type="button"
              disabled={isNextDisabled}
              icon="solar:arrow-right-broken"
            >
              Next Step
            </AppButton>
          )}
        </div>

        {/* Action Group: Create & Cancel */}
        <div className="d-flex gap-2 flex-grow-1 flex-sm-grow-0">
          {uiPermissions.canCreate && (
            <AppButton
              variant={isLastStep ? "success" : "outline-primary"}
              type="submit"
              {...guideAnchor('add-employee.footer.create')}
              className="flex-grow-1 px-3 px-sm-4"
              disabled={loading || isCreateDisabled}
              loading={loading}
              icon="solar:user-plus-broken"
            >
              Create Employee
            </AppButton>
          )}

          <AppButton
            variant="soft-danger"
            className="flex-grow-1 px-3 px-sm-4"
            type="button"
            onClick={handleCancel}
            {...guideAnchor('add-employee.footer.cancel')}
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
