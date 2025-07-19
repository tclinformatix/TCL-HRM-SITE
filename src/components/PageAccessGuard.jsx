'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { usePermissions } from '@/hooks/usePermissions';
import { Card, CardBody, Button } from 'react-bootstrap';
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

    // ✅ UPDATED: Stable checkAccess function with immediate superuser detection
    const checkAccess = useCallback(async () => {
        // Prevent concurrent checks
        if (checkingRef.current) {
            // console.log('🔄 Access check already in progress, skipping...');
            return;
        }

        // Skip if already initialized with same feature
        if (initialized && accessState !== 'checking') {
            // console.log('🔄 Access already checked for this feature, skipping...');
            return;
        }

        try {
            checkingRef.current = true;
            // console.log(`🔍 Checking page access for ${featureName} with action ${requiredAction}`);
            setAccessState('checking');

            // ✅ IMMEDIATE SUPERUSER CHECK - No API call needed
            const isSuper = isSuperUser();
            // console.log(`👤 User type: ${isSuper ? 'SUPERUSER' : 'REGULAR'}`);

            if (isSuper) {
                // console.log(`👑 SUPERUSER: Auto-granting page access to ${featureName}:${requiredAction} (NO API CALL)`);
                setAccessState('granted');
                setInitialized(true);
                return;
            }

            // ✅ REGULAR USER - Check permission via API
            // console.log(`📡 REGULAR USER: Checking API permission for ${featureName}:${requiredAction}`);
            const hasAccess = await checkPermission(featureName, requiredAction, companyId);
            // console.log(`🔐 Page access result: ${hasAccess ? 'GRANTED' : 'DENIED'} for ${featureName}:${requiredAction}`);

            setAccessState(hasAccess ? 'granted' : 'denied');
            setInitialized(true);
        } catch (error) {
            // console.error('❌ Page access check failed:', error);
            setAccessState('error');
            setInitialized(true);
        } finally {
            checkingRef.current = false;
        }
    }, [featureName, requiredAction, companyId, checkPermission, isSuperUser, initialized, accessState]);

    const handleRetry = useCallback(() => {
        // console.log('🔄 Retrying page access check...');
        setRetryCount(prev => prev + 1);
        setAccessState('checking');
        setInitialized(false);
        checkAccess();
    }, [checkAccess]);

    // ✅ OPTIMIZED: Only run access check once on mount or when key props change
    useEffect(() => {
        let mounted = true;

        const initializeAccess = async () => {
            if (!mounted) return;

            if (featureName) {
                await checkAccess();
            } else {
                // console.warn('⚠️ PageAccessGuard: No featureName provided');
                if (mounted) {
                    setAccessState('denied');
                    setInitialized(true);
                }
            }
        };

        // Only initialize if not already done for this feature
        if (!initialized) {
            initializeAccess();
        }

        return () => {
            mounted = false;
            checkingRef.current = false;
        };
    }, [featureName, requiredAction, companyId, retryCount]); // ✅ Only depend on props and retry count

    // Reset when feature changes
    useEffect(() => {
        if (initialized) {
            setInitialized(false);
            setAccessState('checking');
        }
    }, [featureName, requiredAction]);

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
                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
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
                            You don't have permission to {requiredAction} <strong>{featureName.replace(/-/g, ' ')}</strong>.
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
                                    <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                    Refresh Permissions
                                </Button>
                            )}

                            <Button
                                variant="outline-primary"
                                size="sm"
                                onClick={() => window.history.back()}
                            >
                                <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                                Go Back
                            </Button>
                        </div>
                    </CardBody>
                </Card>
            </div>
        );
    }

    // ✅ ACCESS GRANTED: Render children
    // console.log(`✅ Rendering page content for ${featureName} (${requiredAction} permission granted)`);
    return children;
};

// ✅ ENHANCED: HOC version for class components or advanced usage
export const withPageAccess = (WrappedComponent, featureName, requiredAction = 'view', options = {}) => {
    const PageAccessWrapper = (props) => {
        return (
            <PageAccessGuard
                featureName={featureName}
                requiredAction={requiredAction}
                {...options}
            >
                <WrappedComponent {...props} />
            </PageAccessGuard>
        );
    };

    PageAccessWrapper.displayName = `withPageAccess(${WrappedComponent.displayName || WrappedComponent.name})`;
    return PageAccessWrapper;
};

// ✅ UTILITY: Hook for checking if user can access a page
export const usePageAccess = (featureName, requiredAction = 'view', companyId = null) => {
    const { checkPermission, isSuperUser } = usePermissions();
    const [hasAccess, setHasAccess] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        let mounted = true;

        const checkAccess = async () => {
            if (!featureName) {
                if (mounted) {
                    setHasAccess(false);
                    setLoading(false);
                }
                return;
            }

            try {
                setLoading(true);
                setError(null);

                // Superuser auto-grant
                if (isSuperUser()) {
                    if (mounted) {
                        setHasAccess(true);
                        setLoading(false);
                    }
                    return;
                }

                const result = await checkPermission(featureName, requiredAction, companyId);

                if (mounted) {
                    setHasAccess(result);
                    setLoading(false);
                }
            } catch (err) {
                if (mounted) {
                    setError(err.message);
                    setHasAccess(false);
                    setLoading(false);
                }
            }
        };

        checkAccess();

        return () => {
            mounted = false;
        };
    }, [featureName, requiredAction, companyId, checkPermission, isSuperUser]);

    return { hasAccess, loading, error };
};

// ✅ BULK ACCESS CHECK: For checking multiple pages at once
export const useBulkPageAccess = (pageChecks = []) => {
    const { checkPermission, isSuperUser } = usePermissions();
    const [accessResults, setAccessResults] = useState({});
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let mounted = true;

        const checkAllAccess = async () => {
            if (pageChecks.length === 0) {
                if (mounted) {
                    setLoading(false);
                }
                return;
            }

            try {
                setLoading(true);
                const results = {};

                // Superuser gets all access
                if (isSuperUser()) {
                    pageChecks.forEach(check => {
                        const key = `${check.featureName}_${check.requiredAction || 'view'}`;
                        results[key] = true;
                    });

                    if (mounted) {
                        setAccessResults(results);
                        setLoading(false);
                    }
                    return;
                }

                // Check each page access
                for (const check of pageChecks) {
                    const key = `${check.featureName}_${check.requiredAction || 'view'}`;
                    try {
                        const hasAccess = await checkPermission(
                            check.featureName,
                            check.requiredAction || 'view',
                            check.companyId
                        );
                        results[key] = hasAccess;
                    } catch (error) {
                        // console.error(`Failed to check access for ${key}:`, error);
                        results[key] = false;
                    }
                }

                if (mounted) {
                    setAccessResults(results);
                    setLoading(false);
                }
            } catch (error) {
                // console.error('Bulk access check failed:', error);
                if (mounted) {
                    setAccessResults({});
                    setLoading(false);
                }
            }
        };

        checkAllAccess();

        return () => {
            mounted = false;
        };
    }, [pageChecks, checkPermission, isSuperUser]);

    const hasPageAccess = useCallback((featureName, requiredAction = 'view') => {
        const key = `${featureName}_${requiredAction}`;
        return accessResults[key] || false;
    }, [accessResults]);

    return {
        accessResults,
        loading,
        hasPageAccess
    };
};

export default PageAccessGuard;