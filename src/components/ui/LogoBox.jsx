// components/LogoBox.jsx
import logoDark from '@/assets/images/logo-dark.png';
import logoSm from '@/assets/images/logo-sm.png';
import Image from 'next/image';
import Link from 'next/link';
import { useBranding } from '@/context/BrandingContext';

const LogoBox = () => {
  const {
    loading,
    company,
  } = useBranding();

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
    switch (type) {
      case 'small':
        return company.small_logo || company.logo || logoSm;
      case 'large':
        return company.big_logo || company.logo || logoDark;
    }
  };

  const getCompanyName = () => {
    return company?.short_name || company?.name || 'NEXORA';
  };

  // Shared Logo Content to avoid duplication
  const renderLogoContent = (theme) => {
    const isDark = theme === 'dark';
    const textClass = isDark ? 'text-dark' : 'text-light';
    
    return (
      <Link href="/dashboards/analytics" className={`logo-${theme}`}>
        <Image
          width={35}
          height={35}
          src={getLogoSrc('small')}
          className="logo-sm"
          alt="company logo small"
        />
        {company?.logo ? (
          <Image
            width={220}
            height={60}
            src={getLogoSrc('large')}
            className="logo-lg"
            alt="company logo"
            style={{ objectFit: 'contain' }}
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