'use client';

import React from 'react';
import ModuleSettingsPage from '@/components/application-templates/ModuleSettingsPage';
import {
  MODULE_CONFIG,
  MODULE_PAYROLL_PAYMENT_COLLECTION,
} from '@/utils/applicationTemplateApi';
import { EARLY_PAYOUT_SETTINGS_CONFIG } from './config/module.config';

/**
 * Early Payout Settings (Payroll Payment Collection Settings) —
 * approval rules and company early payout application templates.
 *
 * Uses the standardized @/core-powered ModuleSettingsPage bound to EARLY_PAYOUT_SETTINGS_CONFIG.
 */
export default function EarlyPayoutSettingsPage() {
  return (
    <ModuleSettingsPage
      config={EARLY_PAYOUT_SETTINGS_CONFIG}
      moduleConfig={MODULE_CONFIG[MODULE_PAYROLL_PAYMENT_COLLECTION]}
      guideId="payroll-payment-collection-settings"
    />
  );
}
