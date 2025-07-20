'use client';

import LogoBox from '@/components/LogoBox';
import React from 'react';
import HoverMenuToggle from './components/HoverMenuToggle';
import SimplebarReactClient from '@/components/wrappers/SimplebarReactClient';
import AppMenu from './components/AppMenu';
import { useMenuPermissionContext } from '@/context/MenuPermissionContext';
import { Spinner } from 'react-bootstrap';

const Page = () => { // Changed from 'page' to 'Page'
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