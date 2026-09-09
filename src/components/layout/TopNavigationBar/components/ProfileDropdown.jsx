// components/ProfileDropdown.jsx
'use client';

import { useEffect, useState, useMemo } from 'react';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import Image from 'next/image';
import Link from 'next/link';
import { Dropdown, DropdownItem, DropdownMenu, DropdownToggle, Spinner } from 'react-bootstrap';
import { authUtils } from '@/utils/api';
import { useBranding } from '@/context/BrandingContext';
import { useProfileDetails } from '@/hooks/useProfileDetails';

const ProfileDropdown = () => {
  const [loggingOut, setLoggingOut] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [menuImgError, setMenuImgError] = useState(false);

  const { profile, loading: profileLoading } = useProfileDetails();
  const { user: brandingUser, loading: brandingLoading } = useBranding();

  const user = profile || brandingUser;
  const loading = profileLoading && !profile;

  const photoUrl = user?.picture || user?.profile_photo_url || user?.employee_photo || '';
  const displayName = user?.full_name || user?.employee_full_name || user?.name || user?.username || '';
  const designation = typeof user?.designation === 'object' ? user?.designation?.title : (user?.designation || '');
  const employeeId = user?.employee_id || '';

  const initial = useMemo(() => {
    if (!displayName) return 'U';
    return displayName.trim().charAt(0).toUpperCase();
  }, [displayName]);

  // Reset image error states if user profile photo URL changes
  useEffect(() => {
    setImgError(false);
    setMenuImgError(false);
  }, [photoUrl]);

  const handleLogout = async () => {
    setLoggingOut(true);

    try {
      await authUtils.logout();
    } catch (error) {
      console.error('Logout error:', error);
      authUtils.clearAuthData();
      await new Promise(resolve => setTimeout(resolve, 100));
      window.location.href = '/auth/sign-in';
    }
  };

  const getUserDisplayName = () => {
    if (loading && !displayName) return 'Loading...';
    return displayName || 'User';
  };

  const hasPhoto = user?.profile_photo_url && !imageError;

  return (
    <Dropdown className="topbar-item" drop="down">
      <DropdownToggle
        as={'a'}
        type="button"
        className="topbar-button content-none"
        id="page-header-user-dropdown"
        data-bs-toggle="dropdown"
        aria-haspopup="true"
        aria-expanded="false"
      >
        <span className="d-flex align-items-center">
          {photoUrl && !imgError ? (
            <Image
              className="rounded-circle"
              width={32}
              height={32}
              src={photoUrl}
              alt="avatar"
              style={{ objectFit: 'cover' }}
              onError={() => setImgError(true)}
              unoptimized
            />
          ) : (
            <div
              className="rounded-circle bg-primary-subtle text-primary d-flex align-items-center justify-content-center fw-bold fs-13"
              style={{ width: '32px', height: '32px' }}
            >
              {displayName ? initial : <IconifyIcon icon="solar:user-bold" style={{ fontSize: '16px' }} />}
            </div>
          )}
        </span>
      </DropdownToggle>

      <DropdownMenu className="dropdown-menu-end profile-dropdown-menu">
        {/* User Header Card */}
        <div className="profile-header-card">
          <div className="profile-avatar-wrap">
            {photoUrl && !menuImgError ? (
              <Image
                className="rounded-circle"
                width={40}
                height={40}
                src={photoUrl}
                alt="avatar"
                style={{ objectFit: 'cover' }}
                onError={() => setMenuImgError(true)}
                unoptimized
              />
            ) : (
              <div
                className="rounded-circle bg-primary-subtle text-primary d-flex align-items-center justify-content-center fw-bold fs-14"
                style={{ width: '40px', height: '40px', minWidth: '40px' }}
              >
                {initial}
              </div>
            )}
            <span className="profile-online-dot" />
          </div>

          <div className="profile-user-info">
            <span className="profile-user-name text-truncate">
              {getUserDisplayName()}
            </span>
            {designation && (
              <span className="profile-user-role text-truncate">
                {designation}
              </span>
            )}
            {employeeId && (
              <span className="profile-user-id">
                ID: {employeeId}
              </span>
            )}
          </div>
        </div>

        {/* Menu Items */}
        <DropdownItem as={Link} href="/profile" className="profile-menu-item">
          <span className="profile-item-icon">
            <IconifyIcon icon="solar:user-circle-bold-duotone" />
          </span>
          <span>My Profile</span>
          <IconifyIcon icon="solar:alt-arrow-right-linear" className="profile-item-arrow" />
        </DropdownItem>

        <DropdownItem as={Link} href="/settings" className="profile-menu-item">
          <span className="profile-item-icon">
            <IconifyIcon icon="solar:settings-bold-duotone" />
          </span>
          <span>Settings</span>
          <IconifyIcon icon="solar:alt-arrow-right-linear" className="profile-item-arrow" />
        </DropdownItem>

        <DropdownItem as={Link} href="/auth/change-password" className="profile-menu-item">
          <span className="profile-item-icon">
            <IconifyIcon icon="solar:lock-keyhole-bold-duotone" />
          </span>
          <span>Change Password</span>
          <IconifyIcon icon="solar:alt-arrow-right-linear" className="profile-item-arrow" />
        </DropdownItem>

        <div className="profile-menu-divider" />

        {/* Logout Item */}
        <button
          type="button"
          className="profile-logout-item"
          onClick={handleLogout}
          disabled={loggingOut}
        >
          <span className="profile-logout-icon">
            {loggingOut ? (
              <Spinner animation="border" size="sm" />
            ) : (
              <IconifyIcon icon="solar:logout-3-bold-duotone" />
            )}
          </span>
          <span>{loggingOut ? 'Logging out...' : 'Logout'}</span>
        </button>
      </DropdownMenu>
    </Dropdown>
  );
};

export default ProfileDropdown;