'use client'

import ModuleSettingsPage from '@/components/application-templates/ModuleSettingsPage'
import { MODULE_ADVANCE, MODULE_CONFIG } from '@/utils/applicationTemplateApi'

/**
 * Salary Advance Settings — approval rules and the company's advance
 * application templates. Shares its page with Loan Settings.
 */
const AdvanceSettingsPage = () => <ModuleSettingsPage moduleConfig={MODULE_CONFIG[MODULE_ADVANCE]} />

export default AdvanceSettingsPage
