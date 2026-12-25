'use client';

import React from 'react';
import ModuleSettingsPage from '@/components/application-templates/ModuleSettingsPage';
import { MODULE_ADVANCE, MODULE_CONFIG } from '@/utils/applicationTemplateApi';
import { SALARY_ADVANCE_SETTINGS_CONFIG } from './config/module.config';

/**
 * Salary Advance Settings — company document rules and advance application templates.
 *
 * Uses the standardized @/core-powered ModuleSettingsPage bound to SALARY_ADVANCE_SETTINGS_CONFIG.
 */
export default function SalaryAdvanceSettingsPage() {
  return (
    <ModuleSettingsPage
      config={SALARY_ADVANCE_SETTINGS_CONFIG}
      moduleConfig={MODULE_CONFIG[MODULE_ADVANCE]}
      guideId="salary-advance-settings"
    />
  );
}
