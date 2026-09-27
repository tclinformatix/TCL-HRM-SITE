/**
 * Shared number formatting for the planning cockpit and the project workspace.
 *
 * These lived inside PortfolioCard; the workspace header needs to print the same
 * SPI/CPI/EAC in the same shape, and two copies would drift the first time a
 * threshold moves.
 */

/** SPI/CPI read as "1.00 = on plan"; below 1 is behind schedule / over cost. */
export const indexTone = (v) => {
  const n = Number(v)
  if (!Number.isFinite(n)) return 'secondary'
  if (n >= 0.98) return 'success'
  if (n >= 0.9) return 'warning'
  return 'danger'
}

export const fmtIndex = (v) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Number(v).toFixed(2) : '—')

/** Lakh/crore shorthand — the amounts here are BDT and routinely eight figures. */
export const fmtMoney = (v) => {
  const n = Number(v)
  if (!Number.isFinite(n) || v === null || v === '') return '—'
  const abs = Math.abs(n)
  if (abs >= 1e7) return `${(n / 1e7).toFixed(2)} Cr`
  if (abs >= 1e5) return `${(n / 1e5).toFixed(2)} L`
  if (abs >= 1e3) return `${(n / 1e3).toFixed(1)}k`
  // Below a thousand the decimals ARE the number. Rounding to whole units here
  // printed EVM's "PV 1 · EV 1" beside an SPI of 0.70 -- the two figures that
  // explain the index contradicted it, because 1.43 and 1.00 both became "1".
  // Trim a trailing ".00" so ordinary round amounts still read cleanly.
  return n.toFixed(2).replace(/\.00$/, '')
}
