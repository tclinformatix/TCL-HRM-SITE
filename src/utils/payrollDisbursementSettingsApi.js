import BaseURL from '@/components/utils/BaseURL'
import { secureTokenManager } from '@/utils/secureTokenManager'

/**
 * How a company pays its people, by default.
 *
 * The defaults the disbursement modal opens on — payment method, the ERP bank
 * and cash accounts behind it, whether a disburser may override any of that, and
 * the bank advice reference pattern. Every one of them is changeable at payment
 * time; this is only what the form starts on.
 *
 * The read always resolves: an unconfigured company gets the model defaults back
 * with `configured: false`, so no caller has to distinguish "never set up" from
 * "set up to match the defaults".
 */

const BASE_PATH = '/api/service_payroll/payroll/disbursement-settings'

const authHeaders = () => ({
  Authorization: `Bearer ${secureTokenManager.getToken('access_token')}`,
  'Content-Type': 'application/json',
})

const handle = async (response) => {
  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    const error = new Error(body.error || body.detail || 'Request failed.')
    error.status = response.status
    throw error
  }
  if (response.status === 204) return null
  return response.json()
}

const request = (path, options = {}) =>
  fetch(`${BaseURL}${path}`, { headers: authHeaders(), ...options }).then(handle)

export const payrollDisbursementSettingsApi = {
  getCompanies: () =>
    request(`${BASE_PATH}/utils/`).then((data) => data?.companies || []),

  get: (companyId) => request(`${BASE_PATH}/?company_id=${companyId}`),

  /**
   * Create or update, whichever this company needs.
   *
   * The read hands back an unsaved default row without an `id`, so "has this
   * company been configured" is exactly "did the row we are holding come with a
   * primary key" — which is why the caller passes the settings object rather
   * than a boolean it would have to derive the same way.
   */
  save: (settings, payload) =>
    settings?.id
      ? request(`${BASE_PATH}/${settings.id}/update/`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        })
      : request(`${BASE_PATH}/create/`, {
          method: 'POST',
          body: JSON.stringify(payload),
        }),
}

export default payrollDisbursementSettingsApi
