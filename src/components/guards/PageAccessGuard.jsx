// components/guards/PageAccessGuard.jsx
'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import Button from '@/components/ui/AppButton';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { usePermissions } from '@/hooks/usePermissions';
import { authManager } from '@/utils/secureTokenManager';
import { subscribePermissionChanges } from '@/utils/permissionSession';
import { Card, CardBody } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const PageAccessGuard = ({
    children,
    featureName,
    requiredAction = 'view',
    companyId = null,
    loadingComponent = null,
    loadingMessage = 'Loading...',
    accessDeniedComponent = null,
    showRetry = true
}) => {
    const isSuper = typeof window !== 'undefined' && authManager.isSuperUser();
    const searchParams = useSearchParams();
    const effectiveCompanyId = companyId || searchParams?.get('company_id') || searchParams?.get('company') || null;

    const { checkPermission, loading, isSuperUser, clearCache } = usePermissions();
    const [accessState, setAccessState] = useState(() => (isSuper ? 'granted' : 'checking'));
    const [retryCount, setRetryCount] = useState(0);
    const [initialized, setInitialized] = useState(isSuper);

    // Use ref to prevent multiple concurrent permission checks
    const checkingRef = useRef(false);
    const currentFeature = useRef('');

    // ✅ UPDATED: Stable checkAccess function with immediate superuser detection
    const checkAccess = useCallback(async () => {
        // Prevent concurrent checks
        if (checkingRef.current) {
            return;
        }

        try {
            checkingRef.current = true;

            // ✅ IMMEDIATE SUPERUSER CHECK - No API call needed
            if (isSuper || isSuperUser()) {
                setAccessState('granted');
                setInitialized(true);
                return;
            }

            setAccessState('checking');

            // Verify session validity before checking permissions
            const validSession = await authManager.ensureValidSession();
            if (!validSession) {
                authManager.handleSessionExpired(true);
                return;
            }

            // ✅ REGULAR USER - Check permission via API. `featureName` may be a list: access
            // is granted when any one of them allows the action — for a page two features
            // open (Payroll Disbursement is reachable on its own grant or on run management).
            const features = Array.isArray(featureName) ? featureName : [featureName];
            let hasAccess = false;
            for (const feature of features) {
                // eslint-disable-next-line no-await-in-loop
                if (await checkPermission(feature, requiredAction, effectiveCompanyId)) {
                    hasAccess = true;
                    break;
                }
            }

            if (!hasAccess) {
                // Double-check if the denial was due to an invalid/expired session
                const validSession = await authManager.ensureValidSession();
                if (!validSession) {
                    authManager.handleSessionExpired(true);
                    return;
                }
            }

            setAccessState(hasAccess ? 'granted' : 'denied');
            setInitialized(true);
        } catch (error) {
            setAccessState('error');
            setInitialized(true);
        } finally {
            checkingRef.current = false;
        }
    }, [featureName, requiredAction, effectiveCompanyId, checkPermission, isSuperUser, isSuper]);

    const handleRetry = useCallback(async () => {
        if (clearCache) {
            clearCache();
        }
        setRetryCount(prev => prev + 1);
        setAccessState('checking');
        setInitialized(false);
        try {
            await authManager.ensureValidSession();
        } catch (e) {
            // continue to checkAccess to update state
        }
        checkAccess();
    }, [clearCache, checkAccess]);

    // A grant or revocation in HRM re-checks this page without a reload: an
    // open page the user just lost access to closes, one they gained opens.
    useEffect(() => subscribePermissionChanges(() => {
        if (!featureName || isSuper) return;
        checkAccess();
    }), [featureName, isSuper, checkAccess]);

    // ✅ OPTIMIZED: Only run access check when feature actually changes
    useEffect(() => {
        let mounted = true;

        const initializeAccess = async () => {
            if (!mounted) return;

            if (featureName) {
                // Only check if feature actually changed
                if (currentFeature.current !== `${featureName}-${requiredAction}-${companyId}`) {
                    currentFeature.current = `${featureName}-${requiredAction}-${companyId}`;
                    setInitialized(false);
                    await checkAccess();
                }
            } else {
                if (mounted) {
                    setAccessState('denied');
                    setInitialized(true);
                }
            }
        };

        initializeAccess();

        return () => {
            mounted = false;
            checkingRef.current = false;
        };
    }, [featureName, requiredAction, companyId, retryCount, checkAccess]);

    // ✅ ACCESS DENIED STATE: User doesn't have required permission
    if (accessState === 'denied') {
        if (accessDeniedComponent) {
            return accessDeniedComponent;
        }

        return (
            <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
                <Card>
                    <CardBody className="text-center py-5">
                        <IconifyIcon icon="solar:shield-warning-broken" className="fs-48 text-danger mb-3" />
                        <h5 className="text-danger">Access Denied</h5>
                        <p className="text-muted mb-3">
                            You don&apos;t have permission to perform &quot;{requiredAction}&quot; on {Array.isArray(featureName) ? featureName.join(' or ') : featureName}.
                        </p>
                        <div className="text-muted mb-3">
                            <small>Required action: {requiredAction}</small>
                        </div>
                        {showRetry && (
                            <Button variant="outline-primary" onClick={handleRetry}>
                                <IconifyIcon icon="solar:refresh-broken" className="" />
                                Check Again
                            </Button>
                        )}
                    </CardBody>
                </Card>
            </div>
        );
    }

    // ✅ ERROR STATE: Connection/API issues
    if (accessState === 'error') {
        return (
            <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
                <Card>
                    <CardBody className="text-center py-5">
                        <IconifyIcon icon="solar:wifi-router-minimalistic-broken" className="fs-48 text-warning mb-3" />
                        <h5 className="text-warning">Connection Error</h5>
                        <p className="text-muted mb-3">
                            Unable to verify permissions for {featureName}. Please check your connection.
                        </p>
                        <div className="text-muted mb-3">
                            <small>Required action: {requiredAction}</small>
                        </div>
                        {showRetry && (
                            <Button variant="outline-warning" onClick={handleRetry}>
                                <IconifyIcon icon="solar:refresh-broken" className="" />
                                Try Again
                            </Button>
                        )}
                    </CardBody>
                </Card>
            </div>
        );
    }

    // ✅ Render children directly so child guards (ModuleStateGuard) maintain a single continuous loading state
    return children;
};

export default PageAccessGuard;