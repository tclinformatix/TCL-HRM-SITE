'use client';

import dynamic from 'next/dynamic';
import React from 'react';
import HoverMenuToggle from './components/HoverMenuToggle';
import SimplebarReactClient from '@/components/wrappers/SimplebarReactClient';
import AppMenu from './components/AppMenu';
import { useMenuPermissionContext } from '@/context/MenuPermissionContext';
import { Spinner } from 'react-bootstrap';

// Import LogoBox dynamically as a client component since it now uses hooks
const LogoBox = dynamic(() => import('@/components/ui/LogoBox'), {
  ssr: false,
  loading: () => (
    <div className="logo-box">
      <div className="d-flex align-items-center justify-content-center" style={{ height: '60px' }}>
        <div className="spinner-border spinner-border-sm" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    </div>
  )
});

const Page = () => {
  const { filteredMenuItems, loading } = useMenuPermissionContext();

  return (
    <div className="main-nav" id='leftside-menu-container'>
      <LogoBox />
      <HoverMenuToggle />
      <SimplebarReactClient className="scrollbar" data-simplebar>
        {loading ? (
          <div className="d-flex justify-content-center align-items-center p-4">
            <Spinner animation="border" size="sm" className="me-2" />
            <span className="text-muted">Loading menu...</span>
          </div>
        ) : (
          <AppMenu menuItems={filteredMenuItems} />
        )}
      </SimplebarReactClient>
    </div>
  );
};

export default Page;