// components/guards/PageAccessGuard.jsx
'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import Button from '@/components/ui/AppButton';
import { usePermissions } from '@/hooks/usePermissions';
import { Card, CardBody } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const PageAccessGuard = ({
    children,
    featureName,
    requiredAction = 'view',
    companyId = null,
    loadingComponent = null,
    accessDeniedComponent = null,
    showRetry = true
}) => {
    const { checkPermission, loading, isSuperUser } = usePermissions();
    const [accessState, setAccessState] = useState('checking');
    const [retryCount, setRetryCount] = useState(0);
    const [initialized, setInitialized] = useState(false);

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
            setAccessState('checking');

            // ✅ IMMEDIATE SUPERUSER CHECK - No API call needed
            const isSuper = isSuperUser();

            if (isSuper) {
                setAccessState('granted');
                setInitialized(true);
                return;
            }

            // ✅ REGULAR USER - Check permission via API
            const hasAccess = await checkPermission(featureName, requiredAction, companyId);

            setAccessState(hasAccess ? 'granted' : 'denied');
            setInitialized(true);
        } catch (error) {
            setAccessState('error');
            setInitialized(true);
        } finally {
            checkingRef.current = false;
        }
    }, [featureName, requiredAction, companyId, checkPermission, isSuperUser]);

    const handleRetry = useCallback(() => {
        setRetryCount(prev => prev + 1);
        setAccessState('checking');
        setInitialized(false);
        checkAccess();
    }, [checkAccess]);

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

    // ✅ LOADING STATE: Show loading while checking permissions
    if (accessState === 'checking' || loading) {
        if (loadingComponent) {
            return loadingComponent;
        }

        return (
            <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
                <Card>
                    <CardBody className="text-center py-5">
                        <div className="d-flex justify-content-center align-items-center">
                            <div className="spinner-border text-primary" role="status">
                                <span className="visually-hidden">Loading...</span>
                            </div>
                            <span className="ms-2">
                                {isSuperUser() ? 'Verifying superuser access...' : 'Checking permissions...'}
                            </span>
                        </div>
                        <div className="mt-2">
                            <small className="text-muted">
                                Feature: {featureName} | Action: {requiredAction}
                            </small>
                        </div>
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

    // ✅ ACCESS DENIED STATE: User doesn't have required permission
    if (accessState === 'denied') {
        if (accessDeniedComponent) {
            return accessDeniedComponent;
        }

        return (
            <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
                <Card>
                    <CardBody className="text-center py-5">
                        <IconifyIcon icon="solar:lock-keyhole-minimalistic-broken" className="fs-48 text-danger mb-3" />
                        <h5 className="text-danger">Access Denied</h5>
                        <p className="text-muted mb-3">
                            You don&apos;t have permission to {requiredAction} <strong>{featureName.replace(/-/g, ' ')}</strong>.
                        </p>
                        <div className="bg-light p-3 rounded mb-3">
                            <div className="row text-start">
                                <div className="col-sm-6">
                                    <small className="text-muted">
                                        <strong>Feature:</strong> {featureName}
                                    </small>
                                </div>
                                <div className="col-sm-6">
                                    <small className="text-muted">
                                        <strong>Required Action:</strong> {requiredAction}
                                    </small>
                                </div>
                            </div>
                        </div>
                        <p className="text-muted fs-13 mb-3">
                            Contact your administrator to request access to this feature.
                        </p>

                        <div className="d-flex gap-2 justify-content-center">
                            {showRetry && (
                                <Button variant="outline-secondary" size="sm" onClick={handleRetry}>
                                    <IconifyIcon icon="solar:refresh-broken" className="" />
                                    Refresh Permissions
                                </Button>
                            )}

                            <Button
                                variant="outline-primary"
                                size="sm"
                                onClick={() => window.history.back()}
                            >
                                <IconifyIcon icon="solar:arrow-left-broken" className="" />
                                Go Back
                            </Button>
                        </div>
                    </CardBody>
                </Card>
            </div>
        );
    }

    // ✅ ACCESS GRANTED: Render children
    return children;
};

export default PageAccessGuard;