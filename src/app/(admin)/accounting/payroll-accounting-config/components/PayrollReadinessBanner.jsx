'use client'

import { Alert } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

/**
 * Whether this company's payroll can actually reach the ledger — and if not, what is missing.
 *
 * Payroll posts twice, and the two postings do not share a set of accounts. **Accrual**
 * recognises the salary expense and what is owed, on approval. **Disbursement** settles that
 * liability and credits the bank or cash it was paid from, when the run is marked paid. Being
 * ready for the first says nothing about being ready for the second, so this reports them
 * separately: a company that can accrue but has no account to pay from is a normal state
 * mid-setup, and collapsing both into one "configured" flag hid it entirely.
 *
 * The third question is the one that actually broke a run. An allowance or deduction with no
 * mapping and no catch-all default has nowhere to post, and the accrual fails on it *after*
 * approval, from a background task — "No GL account for deduction 'Late Deduction'". That is
 * a blocker for the accrual just as much as a missing salary_payable, so it is reported at
 * the same weight, in the same place, before anyone approves a run.
 */

const Section = ({ icon, variant, title, children }) => (
    <div className="d-flex align-items-start gap-2">
        <IconifyIcon icon={icon} className={`fs-18 flex-shrink-0 mt-1 text-${variant}`} />
        <div className="flex-grow-1">
            <div className="fw-semibold">{title}</div>
            {children}
        </div>
    </div>
)

const PayrollReadinessBanner = ({ statusInfo, coverage }) => {
    if (!statusInfo) return null

    const missing = statusInfo.missing || []
    const unassigned = statusInfo.unassigned_employee_count || 0
    const disbursementBlockers = statusInfo.disbursement_blockers || []
    const unpostable = coverage?.unpostable || []

    // ERP answers `configured` for the accrual's own accounts and cost centres; the component
    // catalogue is HRM's, so that half is checked here and folded in. A run cannot accrue if
    // either is unhappy.
    const accrualReady = Boolean(statusInfo.configured) && unpostable.length === 0
    // `disbursement_ready` is absent on an older ERP that predates the split. Treating that
    // as "not ready" would raise a false alarm on every company, so an absent answer means
    // unknown and is left alone.
    const disbursementReady = statusInfo.disbursement_ready !== false

    const allReady = accrualReady && disbursementReady

    return (
        <Alert
            variant={allReady ? 'success' : 'warning'}
            className="d-flex flex-column gap-2 fs-13">
            <Section
                icon={accrualReady ? 'bx:check-circle' : 'bx:error-circle'}
                variant={accrualReady ? 'success' : 'warning'}
                title={accrualReady
                    ? 'Payroll can be approved and accrued to the ledger.'
                    : 'Payroll cannot be accrued to the ledger yet.'}>
                {!accrualReady && <div>{statusInfo.detail}</div>}
                {missing.length > 0 && (
                    <div className="mt-1">
                        Missing accounts:{' '}
                        <span className="font-monospace">{missing.join(', ')}</span>
                    </div>
                )}
                {unassigned > 0 && (
                    <div className="mt-1">
                        {unassigned} employee{unassigned === 1 ? '' : 's'} still need a cost
                        centre — assign them from the payroll run screen.
                    </div>
                )}
                {unpostable.length > 0 && (
                    <div className="mt-1">
                        {unpostable.length} component
                        {unpostable.length === 1 ? ' has' : 's have'} no GL account and no
                        catch-all default, so the accrual voucher will fail on{' '}
                        {unpostable.length === 1 ? 'it' : 'them'}:{' '}
                        <span className="fw-semibold">
                            {unpostable.slice(0, 6).map((c) => c.label).join(', ')}
                            {unpostable.length > 6 && ` and ${unpostable.length - 6} more`}
                        </span>
                        . Map {unpostable.length === 1 ? 'it' : 'them'} on the Component
                        Accounts tab, or set the catch-all default on the Accounts tab.
                    </div>
                )}
            </Section>

            <Section
                icon={disbursementReady ? 'bx:check-circle' : 'bx:error-circle'}
                variant={disbursementReady ? 'success' : 'warning'}
                title={disbursementReady
                    ? 'Payroll can be disbursed.'
                    : 'Payroll is not ready for disbursement.'}>
                {disbursementBlockers.map((blocker) => (
                    <div key={blocker} className="mt-1">{blocker}</div>
                ))}
            </Section>
        </Alert>
    )
}

export default PayrollReadinessBanner
