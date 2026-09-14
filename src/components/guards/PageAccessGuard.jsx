'use client';

import React, { useEffect, useState, useCallback, useRef } from 'react';
import { usePermissions } from '@/hooks/usePermissions';
import { useAppAccess } from '@/context/MenuPermissionContext';
import { authManager } from '@/utils/secureTokenManager';
import AccessDenied from './AccessDenied';

const PageAccessGuard = ({
    children,
    featureName,
    requiredAction = 'view',
    canView = null,
    companyId = null,
    accessDeniedComponent = null,
    showRetry = true
}) => {
    const isSuper = typeof window !== 'undefined' && authManager.isSuperUser();
    const { checkPermission, isSuperUser } = usePermissions();
    const access = useAppAccess();

    // If canView prop is passed directly from useModulePermissions, use it synchronously!
    const isGrantedSynchronously = isSuper || (canView === true) || (featureName && access.isPublicMenuItem(featureName));
    const isDeniedSynchronously = (canView === false);

    const [accessState, setAccessState] = useState(() => {
        if (isGrantedSynchronously) return 'granted';
        if (isDeniedSynchronously) return 'denied';
        return 'checking';
    });

    const checkingRef = useRef(false);

    const checkAccess = useCallback(async () => {
        if (isSuper || isSuperUser() || (featureName && access.isPublicMenuItem(featureName))) {
            setAccessState('granted');
            return;
        }

        if (canView !== null) {
            setAccessState(canView ? 'granted' : 'denied');
            return;
        }

        if (checkingRef.current) return;

        try {
            checkingRef.current = true;
            setAccessState('checking');
            const hasAccess = await checkPermission(featureName, requiredAction, companyId);
            setAccessState(hasAccess ? 'granted' : 'denied');
        } catch {
            setAccessState('error');
        } finally {
            checkingRef.current = false;
        }
    }, [featureName, requiredAction, companyId, canView, checkPermission, isSuperUser, access, isSuper]);

    useEffect(() => {
        if (canView !== null) {
            setAccessState(canView ? 'granted' : 'denied');
        } else if (featureName) {
            checkAccess();
        }
    }, [featureName, requiredAction, companyId, canView, checkAccess]);

    const handleRetry = useCallback(() => {
        if (canView !== null) {
            access.refreshAccess();
        } else {
            checkAccess();
        }
    }, [canView, access, checkAccess]);

    // Access Denied View
    if (accessState === 'denied' || isDeniedSynchronously) {
        if (accessDeniedComponent) return accessDeniedComponent;
        return (
            <AccessDenied
                featureName={featureName || 'this module'}
                requiredAction={requiredAction}
                onRetry={showRetry ? handleRetry : null}
                showRetry={showRetry}
            />
        );
    }

    // Render children directly
    return children;
};

export default PageAccessGuard;