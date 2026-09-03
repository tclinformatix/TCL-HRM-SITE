'use client'

import { useCallback, useEffect, useState } from 'react'
import { hrmComponentCatalogueApi, payrollComponentMapApi } from '../utils/payrollMapApi'

/**
 * Which allowances and deductions have nowhere to post.
 *
 * ERP resolves a component's GL account as: an explicit Payroll Component Account Map row,
 * else the kind's catch-all default on the config. When neither exists the accrual voucher
 * does not post at all — it fails with "No GL account for deduction 'Late Deduction'", after
 * approval, from a background task, with nobody watching. The run then sits approved with no
 * ledger entry behind it.
 *
 * Nothing on the config screen used to predict that. The readiness banner is answered by ERP,
 * and ERP cannot enumerate this: the catalogue of allowances and deductions lives in HRM,
 * while the mappings and the defaults live in ERP. This hook is the only place both halves
 * are in hand at once, so it is where the question gets asked.
 *
 * It mirrors `resolve_component_account` in ERP's config_resolver deliberately — if that
 * resolution rule changes, this has to change with it, or the screen will promise a posting
 * ERP then refuses.
 *
 * A component is reported when it has no active mapping **and** its kind has no default. An
 * unmapped component with a default set is a perfectly normal configuration, not a warning.
 */

const KINDS = [
  {
    kind: 'ALLOWANCE',
    label: 'allowance',
    nameKey: 'allowance_name',
    fallbackField: 'allowance_expense_default',
    fallbackLabel: 'Allowance expense default',
    fetch: hrmComponentCatalogueApi.getAllowanceTypes,
  },
  {
    kind: 'DEDUCTION',
    label: 'deduction',
    nameKey: 'deduction_name',
    fallbackField: 'other_deductions_payable_default',
    fallbackLabel: 'Other deductions payable default',
    fetch: hrmComponentCatalogueApi.getDeductionTypes,
  },
]

const asList = (payload) => (Array.isArray(payload) ? payload : payload?.results || [])

const usePayrollComponentCoverage = (companyId, hrmCompanyId, config) => {
  const [state, setState] = useState({ loading: false, checked: false, unpostable: [] })

  const check = useCallback(async () => {
    // Without both ids only half the question can be asked, and half an answer here would be
    // a false all-clear. Report "not checked" instead, so the banner can stay quiet.
    if (!companyId || !hrmCompanyId || !config) {
      setState({ loading: false, checked: false, unpostable: [] })
      return
    }

    setState((previous) => ({ ...previous, loading: true }))
    try {
      const results = await Promise.all(
        KINDS.map(async (kindConfig) => {
          // A kind with a catch-all cannot fail to resolve, so its catalogue is not worth
          // fetching — this keeps the common, fully-configured company down to no requests.
          if (config[kindConfig.fallbackField]) return []

          const [catalogue, mappings] = await Promise.all([
            kindConfig.fetch(hrmCompanyId).catch(() => null),
            payrollComponentMapApi.getMappings(companyId, kindConfig.kind).catch(() => null),
          ])
          // A failed fetch is unknown, not empty. Treating it as empty would report every
          // component in the company as unpostable on a transient network error.
          if (catalogue === null || mappings === null) return []

          const mapped = new Set(
            asList(mappings)
              .filter((row) => row.is_active)
              .map((row) => String(row.component_ref_id)),
          )
          return asList(catalogue)
            .filter((item) => !mapped.has(String(item.id)))
            .map((item) => ({
              kind: kindConfig.kind,
              kindLabel: kindConfig.label,
              fallbackLabel: kindConfig.fallbackLabel,
              label: item[kindConfig.nameKey] || item.name || `Component ${item.id}`,
            }))
        }),
      )
      setState({ loading: false, checked: true, unpostable: results.flat() })
    } catch {
      // Never fails the page. An unanswered question is reported as unanswered.
      setState({ loading: false, checked: false, unpostable: [] })
    }
  }, [companyId, hrmCompanyId, config])

  useEffect(() => { check() }, [check])

  return state
}

export default usePayrollComponentCoverage
