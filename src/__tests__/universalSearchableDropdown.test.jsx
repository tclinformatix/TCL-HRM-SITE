import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';

// Mock IconifyIcon
vi.mock('@/components/wrappers/IconifyIcon', () => ({
  default: () => <span data-testid="icon" />,
}));

describe('UniversalSearchableDropdown Menu Sizing & Positioning', () => {
  const dummyOptions = [
    { label: '5', value: 5 },
    { label: '10', value: 10 },
    { label: '20', value: 20 },
    { label: '50', value: 50 },
    { label: '100', value: 100 },
  ];

  it('renders with compact width styles when specified', () => {
    const html = renderToStaticMarkup(
      <UniversalSearchableDropdown
        size="sm"
        style={{ width: '80px', minHeight: '31px' }}
        menuWidth="trigger"
        options={dummyOptions}
        value={20}
        searchable={false}
        textAlign="center"
      />
    );

    // Root wrapper should respect the style width instead of forcing w-100
    expect(html).toContain('width:80px');
    expect(html).toContain('20');
  });

  it('renders standard full-width layout when no explicit width is passed', () => {
    const html = renderToStaticMarkup(
      <UniversalSearchableDropdown
        options={dummyOptions}
        value={10}
        placeholder="Select option..."
      />
    );

    expect(html).toContain('w-100');
    expect(html).toContain('10');
  });
});
