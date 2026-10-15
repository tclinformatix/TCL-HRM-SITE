import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import SlideActionDrawer from '@/components/ui/SlideActionDrawer';

describe('SlideActionDrawer Component', () => {
  it('renders nothing when no actions are provided', () => {
    const html = renderToStaticMarkup(<SlideActionDrawer actions={null} />);
    expect(html).toBe('');
  });

  it('renders nothing when action list is empty', () => {
    const html = renderToStaticMarkup(<SlideActionDrawer actions={<></>} />);
    expect(html).toBe('');
  });

  it('promotes and renders a single action directly without the "More Actions" drawer', () => {
    const html = renderToStaticMarkup(
      <SlideActionDrawer
        actions={<button id="single-btn">Single Action</button>}
      />
    );

    // Should NOT contain the drawer dock trigger or "More Actions" text
    expect(html).not.toContain('More Actions');
    expect(html).not.toContain('slide-dock-trigger');

    // Should directly contain the single action
    expect(html).toContain('single-btn');
    expect(html).toContain('Single Action');
  });

  it('renders the drawer when multiple valid actions are provided', () => {
    const html = renderToStaticMarkup(
      <SlideActionDrawer
        actions={
          <>
            <button id="btn-1">Action 1</button>
            <button id="btn-2">Action 2</button>
          </>
        }
      />
    );

    // Should render the drawer trigger with count badge 2
    expect(html).toContain('More Actions');
    expect(html).toContain('slide-dock-trigger');
    expect(html).toContain('2');
  });

  it('ignores hidden components or unpermitted ExportDropdown and promotes remaining single action', () => {
    // Mock an unpermitted ExportDropdown component element
    const MockExportDropdown = (props) => null;
    MockExportDropdown.displayName = 'ExportDropdown';

    const html = renderToStaticMarkup(
      <SlideActionDrawer
        actions={
          <>
            <button id="history-btn">Feature Audit History</button>
            <MockExportDropdown can={{ export: false, excel_export: false }} onExport={() => {}} />
          </>
        }
      />
    );

    // Since ExportDropdown has no export permissions, count should be 1
    // and the single action should be promoted directly without the drawer!
    expect(html).not.toContain('More Actions');
    expect(html).toContain('Feature Audit History');
  });
});
