'use client'

import useUtilsOptions from '@/hooks/useUtilsOptions'
import { procurementAccountingConfigApi } from '../utils/procurementAccountingConfigApi'

/**
 * Account + journal pickers for the procurement accounting config form, paginated
 * and server-searchable (procurement-accounting-config/utils `accounts` / `journal`).
 */
export default function useProcurementConfigOptions(companyId) {
  const accountField = useUtilsOptions(procurementAccountingConfigApi.getUtils, 'accounts', {
    params: { company_id: companyId },
    enabled: !!companyId,
    labelKey: (a) => `${a.code} - ${a.name}`,
  })
  const journalField = useUtilsOptions(procurementAccountingConfigApi.getUtils, 'journal', {
    params: { company_id: companyId },
    enabled: !!companyId,
    labelKey: (j) => `${j.code} - ${j.name}`,
  })
  return {
    accountOptions: accountField.options,
    accountDropdown: accountField.dropdownProps,
    journalOptions: journalField.options,
    journalDropdown: journalField.dropdownProps,
    loading: (accountField.loading && !accountField.options.length) || (journalField.loading && !journalField.options.length),
  }
}
