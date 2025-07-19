'use client';

import { useState } from 'react';
import { Button, Spinner } from 'react-bootstrap';
import { authUtils } from '@/utils/api';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const LogoutButton = ({
    className = '',
    variant = 'outline-danger',
    size = 'sm',
    showText = true,
    showIcon = true,
    onLogoutStart = () => { },
    onLogoutComplete = () => { }
}) => {
    const [loading, setLoading] = useState(false);

    const handleLogout = async () => {
        setLoading(true);
        onLogoutStart();

        try {
            await authUtils.logout();
        } catch (error) {
            // console.error('Logout error:', error);
            // Even if logout API fails, clear local data and redirect
            authUtils.clearAuthData();
            window.location.href = '/auth/sign-in';
        } finally {
            setLoading(false);
            onLogoutComplete();
        }
    };

    return (
        <Button
            variant={variant}
            size={size}
            onClick={handleLogout}
            disabled={loading}
            className={className}
        >
            {loading ? (
                <>
                    <Spinner animation="border" size="sm" className="me-1" />
                    {showText && 'Logging out...'}
                </>
            ) : (
                <>
                    {showIcon && <IconifyIcon icon="solar:logout-2-outline" className={showText ? 'me-1' : ''} />}
                    {showText && 'Logout'}
                </>
            )}
        </Button>
    );
};

// Alternative dropdown item version
export const LogoutDropdownItem = ({
    className = '',
    onLogoutStart = () => { },
    onLogoutComplete = () => { }
}) => {
    const [loading, setLoading] = useState(false);

    const handleLogout = async () => {
        setLoading(true);
        onLogoutStart();

        try {
            await authUtils.logout();
        } catch (error) {
            // console.error('Logout error:', error);
            authUtils.clearAuthData();
            window.location.href = '/auth/sign-in';
        } finally {
            setLoading(false);
            onLogoutComplete();
        }
    };

    return (
        <div
            className={`dropdown-item d-flex align-items-center ${loading ? 'disabled' : ''} ${className}`}
            onClick={handleLogout}
            style={{ cursor: loading ? 'not-allowed' : 'pointer' }}
        >
            {loading ? (
                <>
                    <Spinner animation="border" size="sm" className="me-2" />
                    Logging out...
                </>
            ) : (
                <>
                    <IconifyIcon icon="solar:logout-2-outline" className="me-2" />
                    Logout
                </>
            )}
        </div>
    );
};

export default LogoutButton;