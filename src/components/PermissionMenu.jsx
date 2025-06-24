'use client';

import { useMenuPermissions } from '@/hooks/useMenuPermissions';
import { Spinner } from 'react-bootstrap';

const PermissionMenu = ({ children, fallback = null }) => {
    const { loading, filteredMenuItems } = useMenuPermissions();

    if (loading) {
        return fallback || (
            <div className="d-flex justify-content-center align-items-center p-3">
                <Spinner animation="border" size="sm" className="me-2" />
                <span className="text-muted">Loading menu...</span>
            </div>
        );
    }

    // Pass filtered menu items to children
    return typeof children === 'function'
        ? children(filteredMenuItems)
        : children;
};

export default PermissionMenu;