'use client';

import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

export default function CompanyTerminationPolicySettingsRedirect() {
    const router = useRouter();
    const searchParams = useSearchParams();

    useEffect(() => {
        const query = searchParams.toString();
        router.replace(`/offboarding/termination-policy${query ? `?${query}` : ''}`);
    }, [router, searchParams]);

    return null;
}
