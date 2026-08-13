'use client'

import ModuleSettingsPage from '@/components/application-templates/ModuleSettingsPage'
import { MODULE_CONFIG, MODULE_LOAN } from '@/utils/applicationTemplateApi'

/**
 * Loan Settings — approval rules and the company's loan application templates.
 *
 * The page itself is shared with Salary Advance settings; the two modules
 * differ only in which module string they bind.
 */
const LoanSettingsPage = () => <ModuleSettingsPage moduleConfig={MODULE_CONFIG[MODULE_LOAN]} />

export default LoanSettingsPage
