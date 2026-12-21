'use client';

// components/LogoBox.jsx
import React, { useEffect, useState } from 'react';
import logoDark from '@/assets/images/logo-dark.png';
import logoLight from '@/assets/images/logo-light.png';
import logoSm from '@/assets/images/logo-sm.png';
import Image from 'next/image';
import Link from 'next/link';
import { useBranding } from '@/context/BrandingContext';
import BaseURL from '@/components/utils/BaseURL';

const LogoBox = () => {
  const {
    company,
  } = useBranding();

  const [logoError, setLogoError] = useState(false);
  const [logoSmError, setLogoSmError] = useState(false);

  const hasCompanyData = !!company?.id;
  const companyName = company?.name || company?.short_name || '';

  const companyLargeLogo = company?.big_logo_url || company?.big_logo || company?.logo_url || company?.logo;
  const companySmallLogo = company?.small_logo_url || company?.small_logo || company?.logo_sm || company?.logo_url || company?.logo;

  useEffect(() => {
    setLogoError(false);
  }, [companyLargeLogo]);

  useEffect(() => {
    setLogoSmError(false);
  }, [companySmallLogo]);

  const hasLogo = hasCompanyData ? (Boolean(companyLargeLogo) && !logoError) : true;
  const hasSmallLogo = hasCompanyData ? (Boolean(companySmallLogo) && !logoSmError) : !logoSmError;

  // Function to get the appropriate logo with fallbacks
  const getLogoSrc = (type = 'large', theme = 'dark') => {
    if (!hasCompanyData) {
      switch (type) {
        case 'small':
          return logoSm;
        case 'large':
          return theme === 'light' ? logoLight : logoDark;
      }
    }

    let src;
    switch (type) {
      case 'small':
        src = !logoSmError && companySmallLogo ? companySmallLogo : logoSm;
        break;
      case 'large':
        src = !logoError && companyLargeLogo
          ? companyLargeLogo
          : theme === 'light'
            ? logoLight
            : logoDark;
        break;
    }

    if (typeof src === 'string' && src.trim() && !src.startsWith('http://') && !src.startsWith('https://') && !src.startsWith('data:')) {
      const baseUrlClean = BaseURL.endsWith('/') ? BaseURL.slice(0, -1) : BaseURL;
      const pathClean = src.startsWith('/') ? src : '/' + src;
      return `${baseUrlClean}${pathClean}`;
    }
    return src;
  };

  // Shared Logo Content to avoid duplication
  const renderLogoContent = (theme) => {
    return (
      <Link href="/dashboards/analytics" className={`logo-${theme}`}>
        {hasSmallLogo ? (
          <Image
            width={35}
            height={35}
            src={getLogoSrc('small', theme)}
            className="logo-sm"
            alt={companyName ? `${companyName} logo` : 'Logo'}
            // Presigned R2 URLs: load directly, Next's optimizer rejects the host.
            unoptimized
            onError={() => setLogoSmError(true)}
          />
        ) : (
          <div
            className="logo-sm logo-sm-fallback d-flex align-items-center justify-content-center bg-primary text-white rounded-circle fw-bold"
            style={{ width: '35px', height: '35px', minWidth: '35px', fontSize: '14px' }}
          >
            {(companyName || 'C').charAt(0).toUpperCase()}
          </div>
        )}

        {hasLogo ? (
          <Image
            width={220}
            height={60}
            src={getLogoSrc('large', theme)}
            className="logo-lg"
            alt={companyName ? `${companyName} logo` : 'Logo'}
            // Presigned R2 URLs: load directly, Next's optimizer rejects the host.
            unoptimized
            style={{ objectFit: 'contain' }}
            onError={() => setLogoError(true)}
          />
        ) : companyName ? (
          <div className="logo-lg d-flex align-items-center" style={{ height: '60px' }}>
            <span className="fw-bold fs-18 logo-fallback-text text-truncate">
              {companyName}
            </span>
          </div>
        ) : (
          <Image
            width={220}
            height={60}
            src={theme === 'light' ? logoLight : logoDark}
            className="logo-lg"
            alt="Logo"
            unoptimized
            style={{ objectFit: 'contain' }}
          />
        )}
      </Link>
    );
  };

  return (
    <div className="logo-box">
      <style>{`
        .logo-box .logo-dark .logo-fallback-text {
          color: #1e293b;
        }
        html[data-bs-theme="dark"] .logo-box .logo-dark .logo-fallback-text,
        .logo-box .logo-light .logo-fallback-text {
          color: #ffffff !important;
        }
      `}</style>
      {renderLogoContent('dark')}
      {renderLogoContent('light')}
    </div>
  );
};

export default LogoBox;
