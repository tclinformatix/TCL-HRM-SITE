// components/LogoBox.jsx (Updated)
import logoDark from '@/assets/images/logo-dark.png';
import logoLight from '@/assets/images/logo-light.png';
import unifiedUserAPI from '@/utils/unifiedUserApi';
import logoSm from '@/assets/images/logo-sm.png';
import Image from 'next/image';
import Link from 'next/link';
import { useUnifiedUserSimple } from '@/hooks/useUnifiedUserSimple';

const LogoBox = () => {
  const {
    loading,
    computed,
    hasCompany,
    companyName,
    logoUrl
  } = useUnifiedUserSimple({
    updateBranding: false // Don't update branding here as it's handled globally
  });

  // Function to get the appropriate logo with fallbacks
  const getLogoSrc = (type = 'large') => {
    if (!hasCompany || !computed) {
      // Use default logos if no company data
      switch (type) {
        case 'small':
          return logoSm;
        case 'large':
          return logoDark;
      }
    }

    // Use company logos with proper fallbacks
    switch (type) {
      case 'small':
        return computed.small_logo_url || computed.logo_url;
      case 'large':
        return computed.big_logo_url || computed.logo_url;
    }
  };

  const getCompanyName = () => {
    return computed?.company_short_name || computed?.company_name || companyName || 'HRM System';
  };

  if (loading) {
    // During loading, show the fetched data (same as main return but with loading indicator if needed)
    return (
      <div className="logo-box">
        <Link href="/dashboards/analytics" className="logo-dark">
          <Image
            width={35}
            height={35}
            src={getLogoSrc('small')}
            className="logo-sm"
            alt="company logo small"
          />
          {(hasCompany && computed?.logo_url) ? (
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
              <span className="fw-bold text-dark fs-18">{getCompanyName()}</span>
            </div>
          )}
        </Link>

        <Link href="/dashboards/analytics" className="logo-light">
          <Image
            width={35}
            height={35}
            src={getLogoSrc('small')}
            className="logo-sm"
            alt="company logo small"
          />
          {(hasCompany && computed?.logo_url) ? (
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
              <span className="fw-bold text-light fs-18">{getCompanyName()}</span>
            </div>
          )}
        </Link>
      </div>
    );
  }

  return (
    <div className="logo-box">
      <Link href="/dashboards/analytics" className="logo-dark">
        <Image
          width={35}
          height={35}
          src={getLogoSrc('small')}
          className="logo-sm"
          alt="company logo small"
        />
        {(hasCompany && computed?.logo_url) ? (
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
            <span className="fw-bold text-dark fs-18">{getCompanyName()}</span>
          </div>
        )}
      </Link>

      <Link href="/dashboards/analytics" className="logo-light">
        <Image
          width={35}
          height={35}
          src={getLogoSrc('small')}
          className="logo-sm"
          alt="company logo small"
        />
        {(hasCompany && computed?.logo_url) ? (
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
            <span className="fw-bold text-light fs-18">{getCompanyName()}</span>
          </div>
        )}
      </Link>
    </div>
  );
};

export default LogoBox;