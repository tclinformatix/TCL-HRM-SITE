'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Alert } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { emergencyAdvancePayoutApi } from '@/app/(admin)/salary/emergency-advance-payouts/utils/emergencyAdvancePayoutApi';

const RECORD_PATH = '/salary/emergency-advance-payouts';

/**
 * The company's emergency records still waiting for money, for the pages people pay from
 * (salary advances, payroll disbursement). The run page has its own, run-scoped banner;
 * this one is company-wide: what to pay, what to disburse, with a link to each list.
 *
 * Says nothing without the emergency permission or when nothing is open.
 */
const EmergencyOpenRecordsBanner = ({ companyId, focus = 'all', className = 'mb-3' }) => {
    const [summary, setSummary] = useState(null);

    useEffect(() => {
        if (!companyId) { setSummary(null); return undefined; }
        let alive = true;
        emergencyAdvancePayoutApi.getSummary({ company_id: companyId })
            .then((res) => alive && setSummary(res))
            .catch(() => alive && setSummary(null));
        return () => { alive = false; };
    }, [companyId]);

    if (!summary) return null;
    const payable = Number(summary.payable_now || 0);
    const toDisburse = Number(summary.to_disburse || 0);
    const needsAdvance = Number(summary.needs_advance || 0);
    const items = [
        focus !== 'advance' && payable > 0 && { key: 'PAY_FROM_PAYROLL', count: payable, text: 'to pay from payroll' },
        focus !== 'payroll' && toDisburse > 0 && { key: 'DISBURSE_ADVANCE', count: toDisburse, text: 'advance(s) to disburse' },
        focus !== 'payroll' && needsAdvance > 0 && { key: 'START_ADVANCE', count: needsAdvance, text: 'waiting for an advance to be raised' },
    ].filter(Boolean);
    if (!items.length) return null;
    const total = items.reduce((sum, item) => sum + item.count, 0);

    return (
        <Alert variant="warning" className={`${className} d-flex flex-column flex-md-row align-items-md-center gap-2`}
            data-testid="emergency-open-banner">
            <IconifyIcon icon="solar:siren-rounded-broken" className="fs-20 flex-shrink-0" />
            <div className="flex-grow-1">
                <div className="fw-semibold">
                    {total} emergency request{total === 1 ? '' : 's'} waiting for money
                </div>
                <div className="d-flex flex-wrap gap-2 mt-1 fs-13">
                    {items.map((item) => (
                        <Link
                            key={item.key}
                            href={`${RECORD_PATH}?company_id=${companyId}&next_action=${item.key}`}
                            className="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle text-decoration-none fw-medium"
                        >
                            {item.count} {item.text}
                        </Link>
                    ))}
                </div>
            </div>
            <Link href={`${RECORD_PATH}?company_id=${companyId}`} className="btn btn-sm btn-soft-warning text-nowrap">
                Open emergency records
            </Link>
        </Alert>
    );
};

export default EmergencyOpenRecordsBanner;
