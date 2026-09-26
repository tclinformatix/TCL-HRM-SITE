'use client';

import { createContext, useContext } from 'react';
import { useMenuPermissions } from '@/hooks/useMenuPermissions';

const MenuPermissionContext = createContext();

export const MenuPermissionProvider = ({ children }) => {
    const menuPermissions = useMenuPermissions();

    return (
        <MenuPermissionContext.Provider value={menuPermissions}>
            {children}
        </MenuPermissionContext.Provider>
    );
};

export const useMenuPermissionContext = () => {
    const context = useContext(MenuPermissionContext);
    if (!context) {
        throw new Error('useMenuPermissionContext must be used within a MenuPermissionProvider');
    }
    return context;
};
