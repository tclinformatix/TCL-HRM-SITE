// components/LogoBox.jsx
import React, { useState } from 'react';
import logoDark from '@/assets/images/logo-dark.png';
import logoSm from '@/assets/images/logo-sm.png';
import Image from 'next/image';
import Link from 'next/link';
import { useBranding } from '@/context/BrandingContext';
import BaseURL from '@/components/utils/BaseURL';

const LogoBox = () => {
  const {
    loading,
    company,
  } = useBranding();

  const [logoError, setLogoError] = useState(false);
  const [logoSmError, setLogoSmError] = useState(false);

  const hasCompanyData = !!company?.id;

  // Function to get the appropriate logo with fallbacks
  const getLogoSrc = (type = 'large') => {
    if (!hasCompanyData) {
      switch (type) {
        case 'small':
          return logoSm;
        case 'large':
          return logoDark;
      }
    }

    // Use company logos from new API format
    let src;
    switch (type) {
      case 'small':
        src = company.small_logo || company.logo || logoSm;
        break;
      case 'large':
        src = company.big_logo || company.logo || logoDark;
        break;
    }

    if (typeof src === 'string' && !src.startsWith('http://') && !src.startsWith('https://') && !src.startsWith('data:')) {
      const baseUrlClean = BaseURL.endsWith('/') ? BaseURL.slice(0, -1) : BaseURL;
      const pathClean = src.startsWith('/') ? src : '/' + src;
      return `${baseUrlClean}${pathClean}`;
    }
    return src;
  };

  const getCompanyName = () => {
    return company?.short_name || company?.name || 'NEXORA';
  };

  // Shared Logo Content to avoid duplication
  const renderLogoContent = (theme) => {
    const isDark = theme === 'dark';
    const textClass = isDark ? 'text-dark' : 'text-white';
    
    return (
      <Link href="/dashboards/analytics" className={`logo-${theme}`}>
        {!logoSmError ? (
          <Image
            width={35}
            height={35}
            src={getLogoSrc('small')}
            className="logo-sm"
            alt="company logo small"
            // Presigned R2 URLs: load directly, Next's optimizer rejects the host.
            unoptimized
            onError={() => setLogoSmError(true)}
          />
        ) : (
          <div className="logo-sm logo-sm-fallback d-flex align-items-center justify-content-center bg-primary text-white rounded-circle fw-bold" style={{ width: '35px', height: '35px', minWidth: '35px', fontSize: '14px' }}>
            {getCompanyName().charAt(0).toUpperCase()}
          </div>
        )}
        {company?.logo && !logoError ? (
          <Image
            width={220}
            height={60}
            src={getLogoSrc('large')}
            className="logo-lg"
            alt="company logo"
            unoptimized
            style={{ objectFit: 'contain' }}
            onError={() => setLogoError(true)}
          />
        ) : (
          <div className="logo-lg d-flex align-items-center">
            <span className={`fw-bold ${textClass} fs-18`}>{getCompanyName()}</span>
          </div>
        )}
      </Link>
    );
  };

  return (
    <div className="logo-box">
      {renderLogoContent('dark')}
      {renderLogoContent('light')}
    </div>
  );
};

export default LogoBox;