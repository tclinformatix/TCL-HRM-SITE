'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import BackButton from '@/components/ui/BackButton';

/**
 * Shared button shown on standalone accounting modules
 * (Chart of Accounts, Journals) so they feel part of the Accounting Setup flow.
 * Preserves the selected company via the `?company=` query param.
 */
const BackToSetupLink = ({ className = 'mb-3' }) => {
    const router = useRouter();
    const searchParams = useSearchParams();
    const company = searchParams.get('company') || searchParams.get('company_id');
    const href = `/accounting/accounting-configuration${company ? `?company=${company}` : ''}`;

    return (
        <div className={className}>
            <BackButton
                onClick={() => router.push(href)}
                text="Back to Accounting Setup"
            />
        </div>
    );
};

export default BackToSetupLink;
