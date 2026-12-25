import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import TopbarPageTitle from '@/components/layout/TopNavigationBar/components/TopbarPageTitle';

// Mock next/navigation usePathname
let mockPathname = '/offboarding/resignation-policy';
vi.mock('next/navigation', () => ({
  usePathname: () => mockPathname,
}));

describe('TopbarPageTitle Component', () => {
  beforeEach(() => {
    mockPathname = '/offboarding/resignation-policy';
  });

  it('renders matching parent category and page title for /offboarding/resignation-policy', () => {
    mockPathname = '/offboarding/resignation-policy';
    const html = renderToStaticMarkup(<TopbarPageTitle />);

    expect(html).toContain('Offboarding');
    expect(html).toContain('Resignation Policy');
  });

  it('renders matching parent category and page title for /offboarding/termination-policy', () => {
    mockPathname = '/offboarding/termination-policy';
    const html = renderToStaticMarkup(<TopbarPageTitle />);

    expect(html).toContain('Offboarding');
    expect(html).toContain('Termination Policy');
  });

  it('gracefully formats unmapped routes like /custom-feature/my-sub-page', () => {
    mockPathname = '/custom-feature/my-sub-page';
    const html = renderToStaticMarkup(<TopbarPageTitle />);

    expect(html).toContain('Custom Feature');
    expect(html).toContain('My Sub Page');
  });
});
