import React, { act } from 'react';
import { describe, it, expect, afterEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createRoot } from 'react-dom/client';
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

  describe('outside click & modal interaction', () => {
    let container;
    let root;

    afterEach(() => {
      if (root) {
        act(() => {
          root.unmount();
        });
        root = null;
      }
      if (container) {
        container.remove();
        container = null;
      }
      document.body.className = '';
      document.body.innerHTML = '';
    });

    it('keeps the drawer open when interacting with modals or clicking outside, and closes only when toggled manually', () => {
      globalThis.IS_REACT_ACT_ENVIRONMENT = true;
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 1280,
      });

      container = document.createElement('div');
      document.body.appendChild(container);
      root = createRoot(container);

      act(() => {
        root.render(
          <div>
            <div data-testid="outside-area">Outside</div>
            <SlideActionDrawer
              actions={
                <>
                  <button type="button">Bulk Create Departments</button>
                  <button type="button">Assign Employee</button>
                </>
              }
            />
            <div className="modal show" role="dialog" aria-modal="true">
              <div className="modal-dialog">
                <div className="modal-content">
                  <button type="button" data-testid="modal-cancel">Cancel</button>
                </div>
              </div>
            </div>
            <div className="modal-backdrop show" />
          </div>
        );
      });

      const trigger = container.querySelector('.slide-dock-trigger');
      expect(trigger).not.toBeNull();
      expect(trigger.getAttribute('aria-expanded')).toBe('false');

      // Open drawer manually
      act(() => {
        trigger.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      });
      expect(trigger.getAttribute('aria-expanded')).toBe('true');

      // Clicking Cancel inside a modal does NOT close the drawer
      document.body.classList.add('modal-open');
      const modalCancel = container.querySelector('[data-testid="modal-cancel"]');
      act(() => {
        modalCancel.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
      });
      expect(trigger.getAttribute('aria-expanded')).toBe('true');

      // Clicking modal backdrop does NOT close the drawer
      const backdrop = container.querySelector('.modal-backdrop');
      act(() => {
        backdrop.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
      });
      expect(trigger.getAttribute('aria-expanded')).toBe('true');

      // Clicking outside after modal closes ALSO keeps the drawer open
      document.body.classList.remove('modal-open');
      const outside = container.querySelector('[data-testid="outside-area"]');
      act(() => {
        outside.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
      });
      expect(trigger.getAttribute('aria-expanded')).toBe('true');

      // Clicking the Close trigger manually closes the drawer
      act(() => {
        trigger.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      });
      expect(trigger.getAttribute('aria-expanded')).toBe('false');
    });
  });
});
