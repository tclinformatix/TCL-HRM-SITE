'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

/**
 * Small breadcrumb-style link shown on standalone accounting modules
 * (Chart of Accounts, Journals) so they feel part of the Accounting Setup flow.
 * Preserves the selected company via the `?company=` query param.
 */
const BackToSetupLink = ({ className = 'mb-3' }) => {
    const searchParams = useSearchParams();
    const company = searchParams.get('company') || searchParams.get('company_id');
    const href = `/accounting/accounting-configuration${company ? `?company=${company}` : ''}`;

    return (
        <div className={className}>
            <Link href={href} className="text-decoration-none d-inline-flex align-items-center gap-1 text-muted">
                <IconifyIcon icon="solar:arrow-left-broken" />
                <span>Back to Accounting Setup</span>
            </Link>
        </div>
    );
};

export default BackToSetupLink;
