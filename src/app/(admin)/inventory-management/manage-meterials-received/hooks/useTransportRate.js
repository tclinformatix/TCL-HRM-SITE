import { useEffect, useState } from 'react'
import { grnApi } from '../utils/grnApi'

/**
 * Read-only GRN transport exchange rate for (currency, receive date). The server derives
 * it from Accounting → FX Rates and saves its own value; this only shows it, and surfaces
 * a missing rate before the user submits.
 */
const useTransportRate = (companyId, currencyId, receiveDate) => {
  const [state, setState] = useState({ rate: null, asOf: null, error: '', loading: false })

  useEffect(() => {
    if (!companyId || !currencyId) {
      setState({ rate: null, asOf: null, error: '', loading: false })
      return undefined
    }
    let cancelled = false
    setState((prev) => ({ ...prev, error: '', loading: true }))
    grnApi
      .getTransportRate(companyId, currencyId, receiveDate)
      .then((data) => {
        if (!cancelled) setState({ rate: data?.rate ?? null, asOf: data?.as_of ?? null, error: '', loading: false })
      })
      .catch((err) => {
        if (!cancelled) setState({ rate: null, asOf: null, error: err.message || 'Exchange rate unavailable.', loading: false })
      })
    return () => {
      cancelled = true
    }
  }, [companyId, currencyId, receiveDate])

  return state
}

export default useTransportRate
