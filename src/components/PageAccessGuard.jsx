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
    const { checkPermission, loading } = usePermissions();
    const [accessState, setAccessState] = useState('checking');
    const [retryCount, setRetryCount] = useState(0);

    // Use ref to prevent multiple concurrent permission checks
    const checkingRef = useRef(false);

    // ✅ FIXED: Stable checkAccess function
    const checkAccess = useCallback(async () => {
        // Prevent concurrent checks
        if (checkingRef.current) {
            console.log('🔄 Access check already in progress, skipping...');
            return;
        }

        try {
            checkingRef.current = true;
            console.log(`🔍 Checking access for ${featureName} with action ${requiredAction}`);
            setAccessState('checking');

            const hasAccess = await checkPermission(featureName, requiredAction, companyId);
            console.log(`🔐 Access result: ${hasAccess ? 'GRANTED' : 'DENIED'}`);

            setAccessState(hasAccess ? 'granted' : 'denied');
        } catch (error) {
            console.error('❌ Access check failed:', error);
            setAccessState('error');
        } finally {
            checkingRef.current = false;
        }
    }, [featureName, requiredAction, companyId, checkPermission]);

    const handleRetry = useCallback(() => {
        setRetryCount(prev => prev + 1);
        checkAccess();
    }, [checkAccess]);

    // ✅ FIXED: Use stable dependencies and prevent unnecessary re-checks
    useEffect(() => {
        let mounted = true;

        const initializeAccess = async () => {
            if (!mounted) return;

            if (featureName) {
                await checkAccess();
            } else {
                console.warn('⚠️ PageAccessGuard: No featureName provided');
                if (mounted) {
                    setAccessState('denied');
                }
            }
        };

        initializeAccess();

        return () => {
            mounted = false;
            checkingRef.current = false;
        };
    }, [featureName, requiredAction, companyId, retryCount]); // ✅ Only depend on props and retry count

    // Loading state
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
                            <span className="ms-2">Checking permissions...</span>
                        </div>
                    </CardBody>
                </Card>
            </div>
        );
    }

    // Error state
    if (accessState === 'error') {
        return (
            <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
                <Card>
                    <CardBody className="text-center py-5">
                        <IconifyIcon icon="solar:wifi-router-minimalistic-broken" className="fs-48 text-warning mb-3" />
                        <h5 className="text-warning">Connection Error</h5>
                        <p className="text-muted mb-3">
                            Unable to verify permissions. Please check your connection.
                        </p>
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

    // Access denied state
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
                            You don't have permission to {requiredAction} {featureName.replace(/-/g, ' ')}.
                        </p>
                        <p className="text-muted fs-13">
                            Contact your administrator to request access.
                        </p>
                        {showRetry && (
                            <Button variant="outline-secondary" size="sm" onClick={handleRetry}>
                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                Refresh Permissions
                            </Button>
                        )}
                    </CardBody>
                </Card>
            </div>
        );
    }

    // Access granted - render children
    return children;
};

export default PageAccessGuard;