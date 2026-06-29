'use client';

import { createContext, useContext } from 'react';
import { useMenuPermissions } from '@/hooks/useMenuPermissions';
import MenuAPIInitializer from '@/components/guards/MenuAPIInitializer';

const MenuPermissionContext = createContext();

export const MenuPermissionProvider = ({ children }) => {
    const menuPermissions = useMenuPermissions();

    const handleMenuAPIError = (error) => {
        // console.warn('Menu API Error:', error.message);
        // You can add additional error handling here if needed
    };

    return (
        <MenuAPIInitializer onError={handleMenuAPIError}>
            <MenuPermissionContext.Provider value={menuPermissions}>
                {children}
            </MenuPermissionContext.Provider>
        </MenuAPIInitializer>
    );
};

export const useMenuPermissionContext = () => {
    const context = useContext(MenuPermissionContext);
    if (!context) {
        throw new Error('useMenuPermissionContext must be used within a MenuPermissionProvider');
    }
    return context;
};