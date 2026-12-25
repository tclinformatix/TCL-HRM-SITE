'use client';

import React from 'react';
import ModuleSettingsPage from '@/components/application-templates/ModuleSettingsPage';
import { MODULE_CONFIG, MODULE_LOAN } from '@/utils/applicationTemplateApi';
import { LOAN_SETTINGS_CONFIG } from './config/module.config';

/**
 * Loan Settings — company document rules, interest toggle, and loan application templates.
 *
 * Uses the standardized @/core-powered ModuleSettingsPage bound to LOAN_SETTINGS_CONFIG.
 */
export default function LoanSettingsPage() {
  return (
    <ModuleSettingsPage
      config={LOAN_SETTINGS_CONFIG}
      moduleConfig={MODULE_CONFIG[MODULE_LOAN]}
      guideId="loan-settings"
    />
  );
}
