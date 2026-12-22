// @vitest-environment jsdom
import React, { act } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createRoot } from 'react-dom/client';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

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

  it('refreshes open localOptions when parent replaces options prop without search term', async () => {
    const fetchOptions = vi.fn().mockResolvedValue({ results: [], next: null });
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);

    const renderDropdown = (opts) => {
      act(() => {
        root.render(
          <UniversalSearchableDropdown
            options={opts}
            fetchOptions={fetchOptions}
            placeholder="Pick one"
          />
        );
      });
    };

    renderDropdown([{ label: 'Option Alpha', value: 'A' }]);

    // Open dropdown
    const trigger = container.querySelector('[role="combobox"], .cursor-pointer');
    act(() => {
      trigger?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(document.body.textContent).toContain('Option Alpha');

    // Producer replaces options with [B] while dropdown remains open
    renderDropdown([{ label: 'Option Beta', value: 'B' }]);
    expect(document.body.textContent).toContain('Option Beta');
    expect(document.body.textContent).not.toContain('Option Alpha');

    act(() => {
      root.unmount();
    });
    container.remove();
  });
});
