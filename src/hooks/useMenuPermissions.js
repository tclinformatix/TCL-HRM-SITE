'use client';

import { useAppAccess } from '@/context/MenuPermissionContext';

/**
 * Legacy adapter for useMenuPermissions hook.
 * Uses unified AppAccessProvider under the hood.
 */
export const useMenuPermissions = () => {
    const access = useAppAccess();

    return {
        loading: access.loading,
        error: access.error,
        menuPermissions: access.menuPermissions,
        filteredMenuItems: access.filteredMenuItems,
        hasMenuPermission: access.hasMenuPermission,
        refreshMenuPermissions: access.refreshAccess,
        isPublicMenuItem: access.isPublicMenuItem,
        initialized: access.initialized,
    };
};

export default useMenuPermissions;