'use client'
 
import ModuleSettingsPage from '@/components/application-templates/ModuleSettingsPage'
import {
  MODULE_CONFIG,
  MODULE_PAYROLL_PAYMENT_COLLECTION,
} from '@/utils/applicationTemplateApi'

/**
 * Early Payout Settings (Payroll Payment Collection Settings)
 * Approval rules and the company's early payout application templates.
 */
const EarlyPayoutSettingsPage = () => (
  <ModuleSettingsPage moduleConfig={MODULE_CONFIG[MODULE_PAYROLL_PAYMENT_COLLECTION]} />
)

export default EarlyPayoutSettingsPage
